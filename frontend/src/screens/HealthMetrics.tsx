import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Card, Button, HelperText, TextInput, SegmentedButtons } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData, METRIC_RANGES } from '../context/HealthDataContext';
import { MetricCard, MetricStatus } from '../components/ui/MetricCard';
import { StressLevelSelector } from '../components/ui/MoodSelector';
import { FormModal } from '../components/ui/FormModal';
import { useNavigation } from '@react-navigation/native';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { HISTORY_TITLES, type HistoryMetric } from '../navigation/types';
import { fromMgDl, GLUCOSE_LIMITS, toMgDl, type GlucoseUnit } from '../utils/glucose';
import { LIMITS, parseNumber } from '../utils/validation';
import { format } from 'date-fns';

type MetricType = 'bloodPressure' | 'bloodGlucose' | 'heartRate' | 'stress' | 'bloodOxygen';

const HISTORY_METRICS = Object.keys(HISTORY_TITLES) as HistoryMetric[];

export default function HealthMetrics() {
  const navigation = useNavigation<any>();
  const { preferences, updatePreferences } = useUserPreferences();
  const glucoseUnit = preferences.glucoseUnit;
  const { colors } = useTheme();
  const {
    latestBloodPressure,
    bloodGlucoseReadings,
    heartRateReadings,
    stressReadings,
    bloodOxygenReadings,
    addBloodPressure,
    addBloodGlucose,
    addHeartRate,
    addStress,
    addBloodOxygen,
  } = useHealthData();

  const [showModal, setShowModal] = useState(false);
  const [activeMetric, setActiveMetric] = useState<MetricType>('heartRate');

  // Form states
  const [heartRateValue, setHeartRateValue] = useState('');
  const [heartRateContext, setHeartRateContext] = useState<'resting' | 'active' | 'exercise' | 'sleep'>('resting');
  const [glucoseValue, setGlucoseValue] = useState('');
  const [glucoseContext, setGlucoseContext] = useState<'fasting' | 'before_meal' | 'after_meal' | 'bedtime'>('fasting');
  const [oxygenValue, setOxygenValue] = useState('');
  const [stressLevel, setStressLevel] = useState<number | undefined>();

  // Blood pressure form states
  const [systolicValue, setSystolicValue] = useState('');
  const [diastolicValue, setDiastolicValue] = useState('');
  const [pulseValue, setPulseValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string>();

  // Get latest readings
  const latestGlucose = bloodGlucoseReadings[0];
  const latestHeartRate = heartRateReadings[0];
  const latestStress = stressReadings[0];
  const latestOxygen = bloodOxygenReadings[0];

  // Determine status colors based on ranges
  const getHeartRateStatus = (bpm: number): MetricStatus => {
    const { normal, elevated } = METRIC_RANGES.heartRate;
    if (bpm < normal[0]) return 'low';
    if (bpm >= normal[0] && bpm <= normal[1]) return 'normal';
    if (bpm > normal[1] && bpm <= elevated[1]) return 'elevated';
    return 'critical';
  };

  const getOxygenStatus = (spo2: number): MetricStatus => {
    const { normal, low, critical } = METRIC_RANGES.bloodOxygen;
    if (spo2 >= normal[0]) return 'normal';
    if (spo2 >= low[0]) return 'warning';
    return 'critical';
  };

  const getBPStatus = (): MetricStatus | undefined => {
    if (!latestBloodPressure) return undefined;
    const { systolic, diastolic } = latestBloodPressure;
    if (systolic >= 140 || diastolic >= 90) return 'critical';
    if (systolic >= 130 || diastolic >= 85) return 'elevated';
    if (systolic < 90 || diastolic < 60) return 'low';
    return 'normal';
  };

  const openEntryModal = (metric: MetricType) => {
    setActiveMetric(metric);
    setShowModal(true);
    // Reset form values
    setFormError(undefined);
    setHeartRateValue('');
    setGlucoseValue('');
    setOxygenValue('');
    setStressLevel(undefined);
    setSystolicValue('');
    setDiastolicValue('');
    setPulseValue('');
  };

  // Checks the open form. Returns either an error message or how to save it.
  const readForm = (): { error: string } | { save: () => Promise<void> } => {
    const timestamp = Date.now();
    switch (activeMetric) {
      case 'bloodPressure': {
        const systolic = parseNumber(systolicValue, LIMITS.systolic);
        if (systolic.error !== undefined) return { error: systolic.error };
        const diastolic = parseNumber(diastolicValue, LIMITS.diastolic);
        if (diastolic.error !== undefined) return { error: diastolic.error };
        if (systolic.value <= diastolic.value) {
          return { error: 'Systolic must be higher than diastolic' };
        }
        const pulse = pulseValue.trim() ? parseNumber(pulseValue, LIMITS.pulse) : undefined;
        if (pulse?.error !== undefined) return { error: pulse.error };
        return {
          save: () =>
            addBloodPressure({
              timestamp,
              systolic: systolic.value,
              diastolic: diastolic.value,
              pulse: pulse?.value,
            }),
        };
      }
      case 'heartRate': {
        const bpm = parseNumber(heartRateValue, LIMITS.heartRate);
        if (bpm.error !== undefined) return { error: bpm.error };
        return { save: () => addHeartRate({ timestamp, bpm: bpm.value, context: heartRateContext }) };
      }
      case 'bloodGlucose': {
        const glucose = parseNumber(glucoseValue, GLUCOSE_LIMITS[glucoseUnit]);
        if (glucose.error !== undefined) return { error: `${glucose.error} ${glucoseUnit}` };
        return {
          save: () =>
            addBloodGlucose({
              timestamp,
              value: toMgDl(glucose.value, glucoseUnit),
              mealContext: glucoseContext,
            }),
        };
      }
      case 'bloodOxygen': {
        const spo2 = parseNumber(oxygenValue, LIMITS.spo2);
        if (spo2.error !== undefined) return { error: spo2.error };
        return { save: () => addBloodOxygen({ timestamp, spo2: spo2.value }) };
      }
      case 'stress': {
        if (!stressLevel) return { error: 'Choose a level' };
        return { save: () => addStress({ timestamp, level: stressLevel }) };
      }
    }
  };

  const handleSave = async () => {
    const form = readForm();
    if ('error' in form) {
      setFormError(form.error);
      return;
    }
    setFormError(undefined);
    setSaving(true);
    try {
      await form.save();
      setShowModal(false);
    } catch (error) {
      console.error('Error saving reading:', error);
      setFormError('Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderModalContent = () => {
    switch (activeMetric) {
      case 'bloodPressure':
        return (
          <>
            <View style={styles.bpRow}>
              <TextInput
                mode="outlined"
                label="Systolic"
                value={systolicValue}
                onChangeText={setSystolicValue}
                keyboardType="numeric"
                style={styles.bpInput}
                outlineColor={colors.border}
                activeOutlineColor={themeColors.primary.main}
                textColor={colors.text}
                placeholder="120"
              />
              <Text style={[styles.bpSlash, { color: colors.textMuted }]}>/</Text>
              <TextInput
                mode="outlined"
                label="Diastolic"
                value={diastolicValue}
                onChangeText={setDiastolicValue}
                keyboardType="numeric"
                style={styles.bpInput}
                outlineColor={colors.border}
                activeOutlineColor={themeColors.primary.main}
                textColor={colors.text}
                placeholder="80"
              />
            </View>
            <TextInput
              mode="outlined"
              label="Pulse (optional)"
              value={pulseValue}
              onChangeText={setPulseValue}
              keyboardType="numeric"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={themeColors.primary.main}
              textColor={colors.text}
              placeholder="72"
            />
          </>
        );
      case 'heartRate':
        return (
          <>
            <TextInput
              mode="outlined"
              label="Heart Rate (bpm)"
              value={heartRateValue}
              onChangeText={setHeartRateValue}
              keyboardType="numeric"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={themeColors.primary.main}
              textColor={colors.text}
            />
            <Text variant="labelMedium" style={[styles.contextLabel, { color: colors.textSecondary }]}>
              Context
            </Text>
            <SegmentedButtons
              value={heartRateContext}
              onValueChange={(value) => setHeartRateContext(value as any)}
              buttons={[
                { value: 'resting', label: 'Resting' },
                { value: 'active', label: 'Active' },
                { value: 'exercise', label: 'Exercise' },
              ]}
              style={styles.segmentedButtons}
            />
          </>
        );
      case 'bloodGlucose':
        return (
          <>
            <SegmentedButtons
              value={glucoseUnit}
              onValueChange={(value) => updatePreferences({ glucoseUnit: value as GlucoseUnit })}
              buttons={[
                { value: 'mg/dL', label: 'mg/dL' },
                { value: 'mmol/L', label: 'mmol/L' },
              ]}
              style={styles.segmentedButtons}
            />
            <TextInput
              mode="outlined"
              label={`Blood Glucose (${glucoseUnit})`}
              value={glucoseValue}
              onChangeText={setGlucoseValue}
              keyboardType="numeric"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={themeColors.primary.main}
              textColor={colors.text}
            />
            <Text variant="labelMedium" style={[styles.contextLabel, { color: colors.textSecondary }]}>
              Meal Context
            </Text>
            <SegmentedButtons
              value={glucoseContext}
              onValueChange={(value) => setGlucoseContext(value as any)}
              buttons={[
                { value: 'fasting', label: 'Fasting' },
                { value: 'before_meal', label: 'Before' },
                { value: 'after_meal', label: 'After' },
              ]}
              style={styles.segmentedButtons}
            />
          </>
        );
      case 'bloodOxygen':
        return (
          <TextInput
            mode="outlined"
            label="Blood Oxygen (SpO2 %)"
            value={oxygenValue}
            onChangeText={setOxygenValue}
            keyboardType="numeric"
            style={styles.input}
            outlineColor={colors.border}
            activeOutlineColor={themeColors.primary.main}
            textColor={colors.text}
          />
        );
      case 'stress':
        return (
          <View style={styles.stressContainer}>
            <Text variant="bodyMedium" style={[styles.stressPrompt, { color: colors.text }]}>
              How stressed are you feeling?
            </Text>
            <StressLevelSelector
              selectedLevel={stressLevel}
              onLevelSelect={setStressLevel}
              style={styles.stressSelector}
            />
          </View>
        );
      default:
        return null;
    }
  };

  const getModalTitle = () => {
    switch (activeMetric) {
      case 'bloodPressure': return 'Log Blood Pressure';
      case 'heartRate': return 'Log Heart Rate';
      case 'bloodGlucose': return 'Log Blood Glucose';
      case 'bloodOxygen': return 'Log Blood Oxygen';
      case 'stress': return 'Log Stress Level';
      default: return 'Log Metric';
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text variant="headlineMedium" style={[styles.title, { color: colors.text }]}>
        Health Metrics
      </Text>

      {/* Primary metrics grid */}
      <View style={styles.metricsGrid}>
        {/* Row 1 */}
        <View style={styles.metricsRow}>
          {/* Blood Pressure */}
          <MetricCard
            title="Blood Pressure"
            value={latestBloodPressure ? `${latestBloodPressure.systolic}/${latestBloodPressure.diastolic}` : '--/--'}
            unit="mmHg"
            icon="heart-pulse"
            iconColor={themeColors.accent.heart}
            status={getBPStatus()}
            subtitle={latestBloodPressure?.pulse ? `Pulse: ${latestBloodPressure.pulse}` : undefined}
            lastUpdated={latestBloodPressure?.timestamp}
            onPress={() => openEntryModal('bloodPressure')}
          />

          {/* Heart Rate */}
          <MetricCard
            title="Heart Rate"
            value={latestHeartRate?.bpm || '--'}
            unit="bpm"
            icon="heart"
            iconColor={themeColors.accent.heartLight}
            status={latestHeartRate ? getHeartRateStatus(latestHeartRate.bpm) : undefined}
            progress={latestHeartRate ? ((latestHeartRate.bpm - 40) / 120) * 100 : 0}
            progressColor={themeColors.accent.heart}
            showProgressBar={true}
            subtitle="60-100 normal"
            lastUpdated={latestHeartRate?.timestamp}
            onPress={() => openEntryModal('heartRate')}
          />
        </View>

        {/* Row 2 */}
        <View style={styles.metricsRow}>
          {/* Blood Oxygen */}
          <MetricCard
            title="Blood Oxygen"
            value={latestOxygen?.spo2 || '--'}
            unit="%"
            icon="lungs"
            iconColor={themeColors.accent.oxygen}
            status={latestOxygen ? getOxygenStatus(latestOxygen.spo2) : undefined}
            progress={latestOxygen?.spo2 || 0}
            progressColor={themeColors.accent.oxygen}
            showProgressBar={true}
            subtitle="95-100% normal"
            lastUpdated={latestOxygen?.timestamp}
            onPress={() => openEntryModal('bloodOxygen')}
          />

          {/* Blood Glucose */}
          <MetricCard
            title="Blood Glucose"
            value={latestGlucose ? fromMgDl(latestGlucose.value, glucoseUnit) : '--'}
            unit={glucoseUnit}
            icon="water"
            iconColor={themeColors.accent.glucose}
            subtitle={latestGlucose ? latestGlucose.mealContext.replace('_', ' ') : 'No readings'}
            lastUpdated={latestGlucose?.timestamp}
            onPress={() => openEntryModal('bloodGlucose')}
          />
        </View>
      </View>

      {/* Stress tracking */}
      <Text
        variant="titleMedium"
        style={[styles.sectionTitle, { color: colors.text }]}
      >
        Stress Level
      </Text>

      <Card
        style={[styles.stressCard, { backgroundColor: colors.card }]}
        onPress={() => openEntryModal('stress')}
      >
        <Card.Content>
          <View style={styles.stressHeader}>
            <View style={styles.stressInfo}>
              <View
                style={[
                  styles.stressIcon,
                  { backgroundColor: `${themeColors.accent.stress}20` },
                ]}
              >
                <MaterialCommunityIcons
                  name="head-snowflake-outline"
                  size={24}
                  color={themeColors.accent.stress}
                />
              </View>
              <View>
                <Text variant="titleMedium" style={{ color: colors.text }}>
                  {latestStress ? `Level ${latestStress.level}/5` : 'Not tracked'}
                </Text>
                <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                  {latestStress
                    ? format(latestStress.timestamp, 'MMM d, h:mm a')
                    : 'Tap to log your stress level'}
                </Text>
              </View>
            </View>
            <MaterialCommunityIcons
              name="plus-circle-outline"
              size={24}
              color={colors.textMuted}
            />
          </View>

          {/* Stress scale visualization */}
          <View style={styles.stressScale}>
            {themeColors.stressScale.map((color, index) => (
              <View
                key={index}
                style={[
                  styles.stressSegment,
                  {
                    backgroundColor: color,
                    opacity: latestStress?.level === index + 1 ? 1 : 0.3,
                  },
                ]}
              />
            ))}
          </View>
          <View style={styles.stressLabels}>
            <Text variant="labelSmall" style={{ color: colors.textMuted }}>
              Low
            </Text>
            <Text variant="labelSmall" style={{ color: colors.textMuted }}>
              High
            </Text>
          </View>
        </Card.Content>
      </Card>

      <Text
        variant="titleMedium"
        style={[styles.sectionTitle, { color: colors.text }]}
      >
        History & Trends
      </Text>

      <Card style={[styles.stressCard, { backgroundColor: colors.card }]}>
        {HISTORY_METRICS.map((metric) => (
          <TouchableOpacity
            key={metric}
            onPress={() => navigation.navigate('History', { metric })}
            style={styles.historyRow}
          >
            <Text variant="bodyLarge" style={{ color: colors.text }}>
              {HISTORY_TITLES[metric]}
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </Card>

      {/* Entry modal */}
      <FormModal visible={showModal} onDismiss={() => setShowModal(false)} title={getModalTitle()}>
          {renderModalContent()}
          {!!formError && <HelperText type="error">{formError}</HelperText>}

          <View style={styles.modalButtons}>
            <Button
              mode="text"
              onPress={() => setShowModal(false)}
              textColor={colors.textSecondary}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={handleSave}
              buttonColor={themeColors.primary.main}
              loading={saving}
              disabled={
                saving ||
                (activeMetric === 'bloodPressure' && (!systolicValue || !diastolicValue)) ||
                (activeMetric === 'heartRate' && !heartRateValue) ||
                (activeMetric === 'bloodGlucose' && !glucoseValue) ||
                (activeMetric === 'bloodOxygen' && !oxygenValue) ||
                (activeMetric === 'stress' && !stressLevel)
              }
            >
              Save
            </Button>
          </View>
      </FormModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  title: {
    fontWeight: '600',
    marginBottom: 20,
  },
  metricsGrid: {
    marginBottom: 24,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
  },
  stressCard: {
    borderRadius: 16,
    marginBottom: 24,
  },
  stressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  stressInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stressIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stressScale: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    gap: 2,
  },
  stressSegment: {
    flex: 1,
    borderRadius: 3,
  },
  stressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  input: {
    marginBottom: 16,
  },
  bpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  bpInput: {
    flex: 1,
  },
  bpSlash: {
    fontSize: 24,
    marginHorizontal: 12,
    fontWeight: '300',
  },
  contextLabel: {
    marginBottom: 8,
  },
  segmentedButtons: {
    marginBottom: 20,
  },
  stressContainer: {
    marginBottom: 20,
  },
  stressPrompt: {
    textAlign: 'center',
    marginBottom: 20,
  },
  stressSelector: {
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
});
