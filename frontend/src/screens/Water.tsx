import React, { useEffect, useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';
import { Q } from '@nozbe/watermelondb';
import { format } from 'date-fns';
import { database } from '../database';
import Water from '../database/models/Water';
import { DeleteButton } from '../components/ui/DeleteButton';
import { PillButton } from '../components/ui/PillButton';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData } from '../context/HealthDataContext';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { groupByDay } from '../utils/dates';
import { LIMITS, parseNumber } from '../utils/validation';

const DRINK_TYPES = ['water', 'tea', 'coffee', 'juice', 'other'];
const QUICK_AMOUNTS = [150, 250, 500, 1000];

export default function WaterScreen() {
  const { colors } = useTheme();
  const { todayWaterIntake } = useHealthData();
  const { preferences } = useUserPreferences();
  const [entries, setEntries] = useState<Water[]>([]);
  const [drinkType, setDrinkType] = useState('water');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const subscription = database
      .get<Water>('water')
      .query(Q.sortBy('timestamp', Q.desc))
      .observe()
      .subscribe(setEntries);
    return () => subscription.unsubscribe();
  }, []);

  const sections = useMemo(() => groupByDay(entries), [entries]);

  const addWater = async (amountMl: number) => {
    setLoading(true);
    setError(undefined);
    try {
      await database.write(async () => {
        await database.get<Water>('water').create((record) => {
          record.timestamp = Date.now();
          record.amountMl = amountMl;
          record.type = drinkType;
          record.source = 'manual';
        });
      });
      setAmount('');
    } catch (e) {
      console.error('Error adding water entry:', e);
      setError('Could not save. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addCustomAmount = () => {
    const parsed = parseNumber(amount, LIMITS.waterMl);
    if (parsed.error !== undefined) {
      setError(parsed.error);
    } else {
      addWater(parsed.value);
    }
  };

  return (
    <SectionList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      sections={sections}
      keyExtractor={(entry) => entry.id}
      ListHeaderComponent={
        <Card style={[styles.card, { backgroundColor: colors.card }]}>
          <Card.Content>
            <Text variant="labelMedium" style={{ color: colors.textSecondary }}>
              Today
            </Text>
            <Text variant="displaySmall" style={{ color: themeColors.accent.water }}>
              {todayWaterIntake.toLocaleString()} ml
            </Text>
            <Text variant="bodySmall" style={[styles.goal, { color: colors.textSecondary }]}>
              Goal: {preferences.activityGoals.dailyWaterMl.toLocaleString()} ml
            </Text>

            <View style={styles.types}>
              {DRINK_TYPES.map((type) => (
                <PillButton
                  key={type}
                  label={type.charAt(0).toUpperCase() + type.slice(1)}
                  size="small"
                  selected={drinkType === type}
                  onPress={() => setDrinkType(type)}
                />
              ))}
            </View>

            <View style={styles.buttonGrid}>
              {QUICK_AMOUNTS.map((ml) => (
                <Button
                  key={ml}
                  mode="outlined"
                  onPress={() => addWater(ml)}
                  disabled={loading}
                  textColor={colors.text}
                  style={styles.quickButton}
                >
                  {ml === 1000 ? '1 L' : `${ml} ml`}
                </Button>
              ))}
            </View>

            <View style={styles.customRow}>
              <TextInput
                label="Other amount (ml)"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                mode="outlined"
                dense
                style={styles.customInput}
                outlineColor={colors.border}
                activeOutlineColor={themeColors.primary.main}
                textColor={colors.text}
              />
              <Button mode="contained" onPress={addCustomAmount} disabled={!amount || loading}>
                Add
              </Button>
            </View>
            {!!error && <HelperText type="error">{error}</HelperText>}
          </Card.Content>
        </Card>
      }
      ListEmptyComponent={
        <Text style={[styles.empty, { color: colors.textSecondary }]}>Nothing logged yet</Text>
      }
      renderSectionHeader={({ section }) => (
        <Text variant="titleSmall" style={[styles.dateHeader, { color: colors.text }]}>
          {format(section.date, 'EEEE, MMMM d')} -{' '}
          {section.data.reduce((sum, e) => sum + e.amountMl, 0).toLocaleString()} ml
        </Text>
      )}
      renderItem={({ item }) => (
        <View style={[styles.item, { backgroundColor: colors.card }]}>
          <View style={styles.itemText}>
            <Text variant="bodyLarge" style={{ color: colors.text }}>
              {item.amountMl} ml
            </Text>
            <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
              {item.type.charAt(0).toUpperCase() + item.type.slice(1)} •{' '}
              {format(item.timestamp, 'h:mm a')}
            </Text>
          </View>
          <DeleteButton table="water" id={item.id} label={`${item.amountMl} ml ${item.type}`} />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  card: {
    borderRadius: 16,
    marginBottom: 8,
  },
  goal: {
    marginBottom: 16,
  },
  types: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  quickButton: {
    flexGrow: 1,
    minWidth: '45%',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  customInput: {
    flex: 1,
  },
  empty: {
    textAlign: 'center',
    marginTop: 32,
  },
  dateHeader: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 8,
    marginBottom: 8,
  },
  itemText: {
    flex: 1,
  },
});
