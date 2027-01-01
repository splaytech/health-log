import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, Text, TextInput } from 'react-native-paper';
import { database } from '../database';
import Food from '../database/models/Food';
import Water from '../database/models/Water';
import { FormModal } from './ui/FormModal';
import { MoodSelector, StressLevelSelector, type MoodType } from './ui/MoodSelector';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData } from '../context/HealthDataContext';
import { useUserPreferences } from '../context/UserPreferencesContext';
import type { ActivityField } from '../health/activity';
import { GLUCOSE_LIMITS, toMgDl, type GlucoseUnit } from '../utils/glucose';
import { LIMITS, parseNumber } from '../utils/validation';

const TITLES = {
  activity: 'Add Activity',
  bloodPressure: 'Log Blood Pressure',
  heartRate: 'Log Heart Rate',
  bloodGlucose: 'Log Blood Glucose',
  bloodOxygen: 'Log Blood Oxygen',
  stress: 'Log Stress Level',
  mood: 'How are you feeling?',
  water: 'Log Water',
  food: 'Log Food',
};

export type LogKind = keyof typeof TITLES;

const ACTIVITY_FIELDS: Record<ActivityField, { label: string; input: string; rule: typeof LIMITS.steps }> = {
  steps: { label: 'Steps', input: 'Number of steps', rule: LIMITS.steps },
  activeMinutes: { label: 'Minutes', input: 'Active minutes', rule: LIMITS.activeMinutes },
  caloriesBurned: { label: 'Calories', input: 'Calories burned (kcal)', rule: LIMITS.calories },
};

const WATER_AMOUNTS = [150, 250, 500, 1000];

interface LogDialogProps {
  kind: LogKind | null; // null closes the dialog
  onClose: () => void;
  dateKey?: string; // Day to add activity to. Today if not given.
  activityField?: ActivityField;
}

type HeartRateContext = 'resting' | 'active' | 'exercise';
type MealContext = 'fasting' | 'before_meal' | 'after_meal';

// The one form for logging anything, shared by every screen.
export function LogDialog({ kind, onClose, dateKey, activityField = 'steps' }: LogDialogProps) {
  const { colors } = useTheme();
  const data = useHealthData();
  const { preferences, updatePreferences } = useUserPreferences();
  const unit = preferences.glucoseUnit;

  const [shown, setShown] = useState<LogKind>('activity'); // Stays set while closing
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [third, setThird] = useState('');
  const [field, setField] = useState<ActivityField>(activityField);
  const [heartRateContext, setHeartRateContext] = useState<HeartRateContext>('resting');
  const [mealContext, setMealContext] = useState<MealContext>('fasting');
  const [stress, setStress] = useState<number>();
  const [mood, setMood] = useState<MoodType>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!kind) return;
    setShown(kind);
    setFirst('');
    setSecond('');
    setThird('');
    setField(activityField);
    setStress(undefined);
    setMood(undefined);
    setError(undefined);
  }, [kind, activityField]);

  // Checks the form. Returns either an error message or how to save it.
  const readForm = (): { error: string } | { save: () => Promise<unknown> } => {
    const timestamp = Date.now();
    switch (shown) {
      case 'activity': {
        const { label, rule } = ACTIVITY_FIELDS[field];
        const amount = parseNumber(first, rule);
        if (amount.error !== undefined) return { error: amount.error };
        const day = dateKey ?? data.todayKey;
        if ((data.getActivity(day)?.[field] ?? 0) + amount.value > rule.max) {
          return { error: `${label} for one day cannot be more than ${rule.max.toLocaleString()}` };
        }
        return { save: () => data.addActivity(day, field, amount.value) };
      }
      case 'bloodPressure': {
        const systolic = parseNumber(first, LIMITS.systolic);
        if (systolic.error !== undefined) return { error: systolic.error };
        const diastolic = parseNumber(second, LIMITS.diastolic);
        if (diastolic.error !== undefined) return { error: diastolic.error };
        if (systolic.value <= diastolic.value) {
          return { error: 'Systolic must be higher than diastolic' };
        }
        const pulse = third.trim() ? parseNumber(third, LIMITS.pulse) : undefined;
        if (pulse?.error !== undefined) return { error: pulse.error };
        return {
          save: () =>
            data.addBloodPressure({
              timestamp,
              systolic: systolic.value,
              diastolic: diastolic.value,
              pulse: pulse?.value,
            }),
        };
      }
      case 'heartRate': {
        const bpm = parseNumber(first, LIMITS.heartRate);
        if (bpm.error !== undefined) return { error: bpm.error };
        return {
          save: () => data.addHeartRate({ timestamp, bpm: bpm.value, context: heartRateContext }),
        };
      }
      case 'bloodGlucose': {
        const glucose = parseNumber(first, GLUCOSE_LIMITS[unit]);
        if (glucose.error !== undefined) return { error: `${glucose.error} ${unit}` };
        return {
          save: () =>
            data.addBloodGlucose({ timestamp, value: toMgDl(glucose.value, unit), mealContext }),
        };
      }
      case 'bloodOxygen': {
        const spo2 = parseNumber(first, LIMITS.spo2);
        if (spo2.error !== undefined) return { error: spo2.error };
        return { save: () => data.addBloodOxygen({ timestamp, spo2: spo2.value }) };
      }
      case 'stress':
        if (!stress) return { error: 'Choose a level' };
        return { save: () => data.addStress({ timestamp, level: stress }) };
      case 'mood':
        if (!mood) return { error: 'Choose a mood' };
        return { save: () => data.addMood({ timestamp, mood, note: first.trim() || undefined }) };
      case 'water': {
        const amount = parseNumber(first, LIMITS.waterMl);
        if (amount.error !== undefined) return { error: amount.error };
        return { save: () => saveWater(amount.value) };
      }
      case 'food': {
        const description = first.trim();
        if (!description) return { error: 'Enter what you ate' };
        const calories = second.trim() ? parseNumber(second, LIMITS.calories) : undefined;
        if (calories?.error !== undefined) return { error: calories.error };
        return {
          save: () =>
            database.write(() =>
              database.get<Food>('food').create((record) => {
                record.timestamp = timestamp;
                record.description = description;
                record.calories = calories?.value;
                record.source = 'manual';
              })
            ),
        };
      }
    }
  };

  const saveWater = (amountMl: number) =>
    database.write(() =>
      database.get<Water>('water').create((record) => {
        record.timestamp = Date.now();
        record.amountMl = amountMl;
        record.type = 'water';
        record.source = 'manual';
      })
    );

  const run = async (save: () => Promise<unknown>) => {
    setError(undefined);
    setSaving(true);
    try {
      await save();
      onClose();
    } catch (e) {
      console.error('Error saving entry:', e);
      setError('Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const submit = () => {
    const form = readForm();
    if ('error' in form) setError(form.error);
    else run(form.save);
  };

  const input = (label: string, value: string, onChangeText: (text: string) => void, text = false) => (
    <TextInput
      mode="outlined"
      label={label}
      value={value}
      onChangeText={onChangeText}
      keyboardType={text ? 'default' : 'numeric'}
      style={styles.input}
      outlineColor={colors.border}
      activeOutlineColor={themeColors.primary.main}
      textColor={colors.text}
    />
  );

  const choices = <T extends string>(
    value: T,
    onChange: (value: T) => void,
    options: [T, string][]
  ) => (
    <SegmentedButtons
      value={value}
      onValueChange={(next) => onChange(next as T)}
      buttons={options.map(([option, label]) => ({ value: option, label }))}
      style={styles.input}
    />
  );

  const renderFields = () => {
    switch (shown) {
      case 'activity':
        return (
          <>
            {choices(
              field,
              (next) => {
                setField(next);
                setError(undefined);
              },
              (Object.keys(ACTIVITY_FIELDS) as ActivityField[]).map((key) => [
                key,
                ACTIVITY_FIELDS[key].label,
              ])
            )}
            {input(ACTIVITY_FIELDS[field].input, first, setFirst)}
          </>
        );
      case 'bloodPressure':
        return (
          <>
            <View style={styles.row}>
              <View style={styles.half}>{input('Systolic', first, setFirst)}</View>
              <View style={styles.half}>{input('Diastolic', second, setSecond)}</View>
            </View>
            {input('Pulse (optional)', third, setThird)}
          </>
        );
      case 'heartRate':
        return (
          <>
            {input('Heart Rate (bpm)', first, setFirst)}
            {choices(heartRateContext, setHeartRateContext, [
              ['resting', 'Resting'],
              ['active', 'Active'],
              ['exercise', 'Exercise'],
            ])}
          </>
        );
      case 'bloodGlucose':
        return (
          <>
            {choices(unit, (glucoseUnit: GlucoseUnit) => updatePreferences({ glucoseUnit }), [
              ['mg/dL', 'mg/dL'],
              ['mmol/L', 'mmol/L'],
            ])}
            {input(`Blood Glucose (${unit})`, first, setFirst)}
            {choices(mealContext, setMealContext, [
              ['fasting', 'Fasting'],
              ['before_meal', 'Before'],
              ['after_meal', 'After'],
            ])}
          </>
        );
      case 'bloodOxygen':
        return input('Blood Oxygen (SpO2 %)', first, setFirst);
      case 'stress':
        return (
          <StressLevelSelector selectedLevel={stress} onLevelSelect={setStress} style={styles.input} />
        );
      case 'mood':
        return (
          <>
            <MoodSelector selectedMood={mood} onMoodSelect={setMood} size="small" style={styles.input} />
            {input('Add a note (optional)', first, setFirst, true)}
          </>
        );
      case 'water':
        return (
          <>
            <Text variant="bodySmall" style={[styles.hint, { color: colors.textSecondary }]}>
              Tap an amount to save it
            </Text>
            <View style={styles.amounts}>
              {WATER_AMOUNTS.map((ml) => (
                <Button
                  key={ml}
                  mode="contained-tonal"
                  disabled={saving}
                  onPress={() => run(() => saveWater(ml))}
                  style={styles.amount}
                >
                  {ml === 1000 ? '1 L' : `${ml} ml`}
                </Button>
              ))}
            </View>
            {input('Other amount (ml)', first, setFirst)}
          </>
        );
      case 'food':
        return (
          <>
            {input('What did you eat?', first, setFirst, true)}
            {input('Calories (optional)', second, setSecond)}
          </>
        );
    }
  };

  const ready =
    shown === 'stress'
      ? !!stress
      : shown === 'mood'
        ? !!mood
        : !!first.trim() && (shown !== 'bloodPressure' || !!second.trim());

  return (
    <FormModal visible={!!kind} onDismiss={onClose} title={TITLES[shown]}>
      {renderFields()}
      {!!error && <HelperText type="error">{error}</HelperText>}
      <View style={styles.buttons}>
        <Button mode="text" onPress={onClose} textColor={colors.textSecondary} disabled={saving}>
          Cancel
        </Button>
        <Button
          mode="contained"
          onPress={submit}
          loading={saving}
          disabled={saving || !ready}
          buttonColor={themeColors.primary.main}
        >
          Save
        </Button>
      </View>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  input: {
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  hint: {
    textAlign: 'center',
    marginBottom: 12,
  },
  amounts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  amount: {
    flexGrow: 1,
    flexBasis: '45%',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
});
