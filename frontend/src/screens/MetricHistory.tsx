import React, { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { RouteProp, useRoute } from '@react-navigation/native';
import { format } from 'date-fns';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData } from '../context/HealthDataContext';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { DeleteButton } from '../components/ui/DeleteButton';
import { LineChart } from '../components/ui/LineChart';
import { fromDateKey } from '../utils/dates';
import { fromMgDl } from '../utils/glucose';
import type { HistoryMetric, RootStackParamList } from '../navigation/types';

const CHART_POINTS = 20;

interface HistoryItem {
  id: string;
  timestamp: number;
  values: number[]; // One per chart line
  text: string;
  detail?: string;
}

interface History {
  table?: string; // Set when single entries can be deleted
  lines: { label: string; color: string }[];
  dateFormat: string;
  items: HistoryItem[];
}

const TIME_FORMAT = 'EEE, MMM d yyyy, h:mm a';

export default function MetricHistory() {
  const { metric } = useRoute<RouteProp<RootStackParamList, 'History'>>().params;
  const { colors } = useTheme();
  const { preferences } = useUserPreferences();
  const data = useHealthData();
  const unit = preferences.glucoseUnit;

  const history = useMemo((): History => {
    const builders: Record<HistoryMetric, () => History> = {
      bloodPressure: () => ({
        table: 'blood_pressure',
        dateFormat: TIME_FORMAT,
        lines: [
          { label: 'Systolic', color: themeColors.accent.heart },
          { label: 'Diastolic', color: themeColors.accent.oxygen },
        ],
        items: data.bloodPressureReadings.map((r) => ({
          ...r,
          values: [r.systolic, r.diastolic],
          text: `${r.systolic}/${r.diastolic} mmHg`,
          detail: [r.pulse && `Pulse ${r.pulse} bpm`, r.note].filter(Boolean).join(' • '),
        })),
      }),
      heartRate: () => ({
        table: 'heart_rate',
        dateFormat: TIME_FORMAT,
        lines: [{ label: 'Heart rate', color: themeColors.accent.heart }],
        items: data.heartRateReadings.map((r) => ({
          ...r,
          values: [r.bpm],
          text: `${r.bpm} bpm`,
          detail: r.context,
        })),
      }),
      bloodOxygen: () => ({
        table: 'blood_oxygen',
        dateFormat: TIME_FORMAT,
        lines: [{ label: 'Blood oxygen', color: themeColors.accent.oxygen }],
        items: data.bloodOxygenReadings.map((r) => ({
          ...r,
          values: [r.spo2],
          text: `${r.spo2}%`,
        })),
      }),
      bloodGlucose: () => ({
        table: 'blood_glucose',
        dateFormat: TIME_FORMAT,
        lines: [{ label: 'Blood glucose', color: themeColors.accent.glucose }],
        items: data.bloodGlucoseReadings.map((r) => ({
          ...r,
          values: [fromMgDl(r.value, unit)],
          text: `${fromMgDl(r.value, unit)} ${unit}`,
          detail: r.mealContext.replace('_', ' '),
        })),
      }),
      stress: () => ({
        table: 'stress',
        dateFormat: TIME_FORMAT,
        lines: [{ label: 'Stress', color: themeColors.accent.stress }],
        items: data.stressReadings.map((r) => ({
          ...r,
          values: [r.level],
          text: `Level ${r.level}/5`,
        })),
      }),
      steps: () => ({
        dateFormat: 'EEE, MMM d yyyy',
        lines: [{ label: 'Steps', color: themeColors.accent.steps }],
        items: data.activityData.map((day) => ({
          id: day.date,
          timestamp: fromDateKey(day.date).getTime(),
          values: [day.steps],
          text: `${day.steps.toLocaleString()} steps`,
          detail: `${day.activeMinutes} min active • ${day.caloriesBurned.toLocaleString()} kcal`,
        })),
      }),
    };
    return builders[metric]();
  }, [metric, data, unit]);

  const { items, lines, table, dateFormat } = history;
  const recent = items.slice(0, CHART_POINTS).reverse();

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={
        <Text style={[styles.empty, { color: colors.textSecondary }]}>Nothing logged yet</Text>
      }
      ListHeaderComponent={
        recent.length > 0 ? (
          <Card style={[styles.chart, { backgroundColor: colors.card }]}>
            <Card.Content>
              <Text variant="titleMedium" style={[styles.chartTitle, { color: colors.text }]}>
                {recent.length === 1 ? 'Latest' : `Latest ${recent.length}`}
              </Text>
              <LineChart
                series={lines.map((line, i) => ({
                  ...line,
                  values: recent.map((item) => item.values[i]),
                }))}
                startLabel={format(recent[0].timestamp, 'MMM d')}
                endLabel={format(recent[recent.length - 1].timestamp, 'MMM d')}
              />
            </Card.Content>
          </Card>
        ) : null
      }
      renderItem={({ item }) => (
        <View style={[styles.item, { backgroundColor: colors.card }]}>
          <View style={styles.itemText}>
            <Text variant="titleMedium" style={{ color: colors.text }}>
              {item.text}
            </Text>
            {!!item.detail && (
              <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                {item.detail}
              </Text>
            )}
            <Text variant="bodySmall" style={{ color: colors.textMuted }}>
              {format(item.timestamp, dateFormat)}
            </Text>
          </View>
          {table && <DeleteButton table={table} id={item.id} label={item.text} />}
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
  chart: {
    borderRadius: 16,
    marginBottom: 16,
  },
  chartTitle: {
    fontWeight: '600',
    marginBottom: 12,
  },
  empty: {
    textAlign: 'center',
    marginTop: 48,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 10,
    marginBottom: 8,
  },
  itemText: {
    flex: 1,
  },
});
