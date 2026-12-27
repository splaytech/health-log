import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Card, Button } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData } from '../context/HealthDataContext';
import { useHealthSync } from '../context/HealthSyncContext';
import { LogDialog } from '../components/LogDialog';
import { SyncBanner } from '../components/SyncBanner';
import type { ActivityField } from '../health/activity';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { ActivityRings } from '../components/ui/ProgressRing';
import { WeekCalendar } from '../components/ui/WeekCalendar';
import { format } from 'date-fns';
import { fromDateKey, toDateKey } from '../utils/dates';

export default function Activity() {
  const { colors } = useTheme();
  const { deleteActivity, getActivity, todayKey } = useHealthData();
  const { preferences } = useUserPreferences();
  const { enabled: syncing } = useHealthSync();

  const [entryField, setEntryField] = useState<ActivityField | null>(null);

  const [pickedKey, setPickedKey] = useState<string | null>(null); // null follows today
  const selectedKey = pickedKey ?? todayKey;
  const isToday = selectedKey === todayKey;
  const dayLabel = isToday ? 'today' : format(fromDateKey(selectedKey), 'EEEE, MMMM d');
  const dayActivity = getActivity(selectedKey);
  const goals = preferences.activityGoals;

  // Calculate progress percentages
  const stepsProgress = ((dayActivity?.steps || 0) / goals.dailySteps) * 100;
  const activeProgress = ((dayActivity?.activeMinutes || 0) / goals.dailyActiveMinutes) * 100;
  const caloriesProgress = ((dayActivity?.caloriesBurned || 0) / goals.dailyCalories) * 100;

  // Activity rings data
  const rings = [
    {
      progress: stepsProgress,
      color: themeColors.accent.steps,
      label: 'Steps',
      value: dayActivity?.steps || 0,
      goal: goals.dailySteps,
    },
    {
      progress: activeProgress,
      color: themeColors.accent.activity,
      label: 'Active',
      value: dayActivity?.activeMinutes || 0,
      goal: goals.dailyActiveMinutes,
    },
    {
      progress: caloriesProgress,
      color: themeColors.accent.calories,
      label: 'Calories',
      value: dayActivity?.caloriesBurned || 0,
      goal: goals.dailyCalories,
    },
  ];

  // Generate hourly data for bar chart
  const hourlyData = useMemo(() => {
    const hours = dayActivity?.hourlySteps || Array(24).fill(0);
    const maxSteps = Math.max(...hours, 1);
    return hours.map((steps, hour) => ({
      hour,
      steps,
      height: (steps / maxSteps) * 100,
    }));
  }, [dayActivity]);

  // While syncing is on, copied activity would only come back
  const canDelete = !!dayActivity && (dayActivity.hasManual || !syncing);
  const confirmDeleteDay = () => {
    const message =
      syncing && dayActivity?.hasSynced
        ? `Activity you typed in for ${dayLabel} will be permanently deleted. Activity from Health Connect stays.`
        : `All activity for ${dayLabel} will be permanently deleted.`;
    Alert.alert('Delete activity?', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deleteActivity(selectedKey, !syncing).catch((error) => {
            console.error('Error deleting activity:', error);
            Alert.alert('Could not delete', 'Please try again.');
          }),
      },
    ]);
  };

  const metricCards: { id: ActivityField; [key: string]: any }[] = [
    {
      id: 'steps',
      icon: 'shoe-print',
      title: 'Steps',
      value: dayActivity?.steps || 0,
      goal: goals.dailySteps,
      unit: 'steps',
      color: themeColors.accent.steps,
      progress: stepsProgress,
    },
    {
      id: 'activeMinutes',
      icon: 'timer-outline',
      title: 'Active Time',
      value: dayActivity?.activeMinutes || 0,
      goal: goals.dailyActiveMinutes,
      unit: 'min',
      color: themeColors.accent.activity,
      progress: activeProgress,
    },
    {
      id: 'caloriesBurned',
      icon: 'fire',
      title: 'Calories',
      value: dayActivity?.caloriesBurned || 0,
      goal: goals.dailyCalories,
      unit: 'kcal',
      color: themeColors.accent.calories,
      progress: caloriesProgress,
    },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text variant="headlineMedium" style={[styles.title, { color: colors.text }]}>
        Activity
      </Text>

      <SyncBanner />

      {/* Week calendar */}
      <WeekCalendar
        style={styles.calendar}
        selectedDate={fromDateKey(selectedKey)}
        onDateSelect={(date) => {
          const key = toDateKey(date);
          setPickedKey(key === todayKey ? null : key);
        }}
      />

      {/* Activity rings */}
      <Card style={[styles.ringsCard, { backgroundColor: colors.card }]}>
        <Card.Content style={styles.ringsContent}>
          <View style={styles.ringsContainer}>
            <ActivityRings
              rings={rings}
              size={180}
              strokeWidth={14}
              gap={8}
            />
          </View>

          <View style={styles.ringsLegend}>
            {rings.map((ring) => (
              <View key={ring.label} style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: ring.color }]}
                />
                <View style={styles.legendText}>
                  <Text variant="labelSmall" style={{ color: colors.textSecondary }}>
                    {ring.label}
                  </Text>
                  <Text variant="bodyLarge" style={[styles.legendValue, { color: colors.text }]}>
                    {ring.value.toLocaleString()}
                    <Text variant="bodySmall" style={{ color: colors.textMuted }}>
                      /{ring.goal.toLocaleString()}
                    </Text>
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* Metric cards */}
      <View style={styles.metricsGrid}>
        {metricCards.map((metric) => (
          <Card
            key={metric.id}
            style={[styles.metricCard, { backgroundColor: colors.card }]}
            onPress={() => setEntryField(metric.id)}
          >
            <Card.Content style={styles.metricContent}>
              <View style={styles.metricHeader}>
                <View
                  style={[
                    styles.metricIcon,
                    { backgroundColor: `${metric.color}20` },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={metric.icon}
                    size={20}
                    color={metric.color}
                  />
                </View>
                <MaterialCommunityIcons
                  name="plus-circle-outline"
                  size={20}
                  color={colors.textMuted}
                />
              </View>

              <Text variant="titleMedium" style={[styles.metricValue, { color: colors.text }]}>
                {metric.value.toLocaleString()}
                <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                  {' '}{metric.unit}
                </Text>
              </Text>

              <View style={[styles.progressBar, { backgroundColor: colors.divider }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, metric.progress)}%`,
                      backgroundColor: metric.color,
                    },
                  ]}
                />
              </View>

              <Text variant="labelSmall" style={{ color: colors.textMuted }}>
                Goal: {metric.goal.toLocaleString()} {metric.unit}
              </Text>
            </Card.Content>
          </Card>
        ))}
      </View>

      {/* Hourly steps chart */}
      <Text
        variant="titleMedium"
        style={[styles.sectionTitle, { color: colors.text }]}
      >
        Hourly Steps
      </Text>

      <Card style={[styles.chartCard, { backgroundColor: colors.card }]}>
        <Card.Content>
          <View style={styles.barChart}>
            {hourlyData.map((item) => (
              <View key={item.hour} style={styles.barColumn}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${Math.max(4, item.height)}%`,
                      backgroundColor:
                        item.steps > 0 ? themeColors.accent.steps : colors.divider,
                    },
                  ]}
                />
              </View>
            ))}
          </View>

          <View style={styles.hourLabels}>
            {['12a', '6a', '12p', '6p'].map((label) => (
              <Text key={label} variant="labelSmall" style={[styles.barLabel, { color: colors.textMuted }]}>
                {label}
              </Text>
            ))}
          </View>
        </Card.Content>
      </Card>

      {canDelete && (
        <Button mode="text" icon="trash-can-outline" onPress={confirmDeleteDay} textColor={themeColors.status.error}>
          {syncing && dayActivity?.hasSynced ? 'Delete typed activity' : "Delete this day's activity"}
        </Button>
      )}

      <LogDialog
        kind={entryField && 'activity'}
        activityField={entryField ?? undefined}
        dateKey={selectedKey}
        onClose={() => setEntryField(null)}
      />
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
  calendar: {
    marginBottom: 16,
  },
  ringsCard: {
    borderRadius: 20,
    marginBottom: 20,
  },
  ringsContent: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  ringsContainer: {
    marginBottom: 24,
  },
  ringsLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  legendText: {
    alignItems: 'flex-start',
  },
  legendValue: {
    fontWeight: '600',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  metricCard: {
    width: '48%',
    borderRadius: 16,
  },
  metricContent: {
    paddingVertical: 4,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricValue: {
    fontWeight: '600',
    marginBottom: 8,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    marginBottom: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 12,
  },
  chartCard: {
    borderRadius: 16,
    marginBottom: 20,
  },
  barChart: {
    flexDirection: 'row',
    height: 120,
    alignItems: 'flex-end',
    position: 'relative',
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: 6,
    borderRadius: 3,
    marginBottom: 4,
  },
  hourLabels: {
    flexDirection: 'row',
    marginTop: 4,
  },
  barLabel: {
    flex: 1,
  },
});
