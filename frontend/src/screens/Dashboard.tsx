import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Text, ActivityIndicator } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData } from '../context/HealthDataContext';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { MetricCard } from '../components/ui/MetricCard';
import { ActivityRings } from '../components/ui/ProgressRing';
import { MoodWeekView } from '../components/ui/WeekCalendar';
import { AddButton } from '../components/ui/AddButton';
import { LogDialog, type LogKind } from '../components/LogDialog';
import { SyncBanner } from '../components/SyncBanner';
import { fromMgDl } from '../utils/glucose';
import { format } from 'date-fns';

export default function Dashboard() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const [logging, setLogging] = useState<LogKind | null>(null);
  const { preferences } = useUserPreferences();
  const {
    latestBloodPressure: latestBP,
    heartRateReadings,
    bloodOxygenReadings,
    bloodGlucoseReadings,
    stressReadings,
    moodEntries,
    getActivity,
    getWeekMoods,
    todayWaterIntake: todayWater,
    todayFoodEntries: todayFood,
    todayCalories,
    todayKey,
    isLoading: healthLoading,
  } = useHealthData();

  const todayActivity = getActivity(todayKey);
  const weekMoods = getWeekMoods();
  const goals = preferences.activityGoals;

  // Calculate activity progress
  const stepsProgress = ((todayActivity?.steps || 0) / goals.dailySteps) * 100;
  const activeProgress = ((todayActivity?.activeMinutes || 0) / goals.dailyActiveMinutes) * 100;
  const caloriesProgress = ((todayActivity?.caloriesBurned || 0) / goals.dailyCalories) * 100;

  const activityRings = useMemo(() => [
    {
      progress: stepsProgress,
      color: themeColors.accent.steps,
      label: 'Steps',
      value: todayActivity?.steps || 0,
      goal: goals.dailySteps,
    },
    {
      progress: activeProgress,
      color: themeColors.accent.activity,
      label: 'Active',
      value: todayActivity?.activeMinutes || 0,
      goal: goals.dailyActiveMinutes,
    },
    {
      progress: caloriesProgress,
      color: themeColors.accent.calories,
      label: 'Calories',
      value: todayActivity?.caloriesBurned || 0,
      goal: goals.dailyCalories,
    },
  ], [todayActivity, goals, stepsProgress, activeProgress, caloriesProgress]);

  const latestHeartRate = heartRateReadings[0];
  const latestOxygen = bloodOxygenReadings[0];
  const latestGlucose = bloodGlucoseReadings[0];
  const latestStress = stressReadings[0];
  const latestMood = moodEntries[0];

  if (healthLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={themeColors.primary.main} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Greeting */}
      <View style={styles.greeting}>
        <Text variant="headlineSmall" style={[styles.greetingText, { color: colors.text }]}>
          {getGreeting()}
        </Text>
        <Text variant="bodyMedium" style={{ color: colors.textSecondary }}>
          {format(new Date(), 'EEEE, MMMM d')}
        </Text>
      </View>

      {/* Activity rings summary */}
      <Card
        style={[styles.activityCard, { backgroundColor: colors.card }]}
        onPress={() => navigation.navigate('Activity')}
      >
        <Card.Content style={styles.activityContent}>
          <View style={styles.ringsSection}>
            <ActivityRings
              rings={activityRings}
              size={120}
              strokeWidth={10}
              gap={5}
            />
          </View>
          <View style={styles.activityStats}>
            <View style={styles.statRow}>
              <View style={[styles.statDot, { backgroundColor: themeColors.accent.steps }]} />
              <Text variant="bodyMedium" style={{ color: colors.text }}>
                {(todayActivity?.steps || 0).toLocaleString()} steps
              </Text>
            </View>
            <View style={styles.statRow}>
              <View style={[styles.statDot, { backgroundColor: themeColors.accent.activity }]} />
              <Text variant="bodyMedium" style={{ color: colors.text }}>
                {todayActivity?.activeMinutes || 0} min active
              </Text>
            </View>
            <View style={styles.statRow}>
              <View style={[styles.statDot, { backgroundColor: themeColors.accent.calories }]} />
              <Text variant="bodyMedium" style={{ color: colors.text }}>
                {(todayActivity?.caloriesBurned || 0).toLocaleString()} kcal
              </Text>
            </View>
          </View>
          <View style={styles.activityAdd}>
            <AddButton label="Log Activity" onPress={() => setLogging('activity')} />
          </View>
        </Card.Content>
      </Card>

      <SyncBanner />

      {/* Each card opens its history. The + logs a new entry. */}
      <View style={styles.metricsRow}>
        <MetricCard
          title="Water"
          value={todayWater.toLocaleString()}
          unit="ml"
          icon="water"
          iconColor={themeColors.accent.water}
          subtitle={`Goal ${goals.dailyWaterMl.toLocaleString()} ml`}
          progress={(todayWater / goals.dailyWaterMl) * 100}
          progressColor={themeColors.accent.water}
          onPress={() => navigation.navigate('Water')}
          onAdd={() => setLogging('water')}
          showProgressBar
          compact
        />
        <MetricCard
          title="Food"
          value={todayCalories.toLocaleString()}
          unit="kcal"
          icon="food-apple"
          iconColor={themeColors.accent.calories}
          subtitle={`${todayFood} ${todayFood === 1 ? 'entry' : 'entries'} today`}
          onPress={() => navigation.navigate('Food')}
          onAdd={() => setLogging('food')}
          compact
        />
      </View>

      <View style={styles.metricsRow}>
        <MetricCard
          title="Blood Pressure"
          value={latestBP ? `${latestBP.systolic}/${latestBP.diastolic}` : '--/--'}
          unit="mmHg"
          icon="heart-pulse"
          iconColor={themeColors.accent.heart}
          lastUpdated={latestBP?.timestamp}
          onPress={() => navigation.navigate('History', { metric: 'bloodPressure' })}
          onAdd={() => setLogging('bloodPressure')}
          compact
        />
        <MetricCard
          title="Heart Rate"
          value={latestHeartRate?.bpm || '--'}
          unit="bpm"
          icon="heart"
          iconColor={themeColors.accent.heartLight}
          lastUpdated={latestHeartRate?.timestamp}
          onPress={() => navigation.navigate('History', { metric: 'heartRate' })}
          onAdd={() => setLogging('heartRate')}
          compact
        />
      </View>

      <View style={styles.metricsRow}>
        <MetricCard
          title="Blood Glucose"
          value={latestGlucose ? fromMgDl(latestGlucose.value, preferences.glucoseUnit) : '--'}
          unit={preferences.glucoseUnit}
          icon="diabetes"
          iconColor={themeColors.accent.glucose}
          lastUpdated={latestGlucose?.timestamp}
          onPress={() => navigation.navigate('History', { metric: 'bloodGlucose' })}
          onAdd={() => setLogging('bloodGlucose')}
          compact
        />
        <MetricCard
          title="Blood Oxygen"
          value={latestOxygen?.spo2 || '--'}
          unit="%"
          icon="lungs"
          iconColor={themeColors.accent.oxygen}
          lastUpdated={latestOxygen?.timestamp}
          status={latestOxygen && (latestOxygen.spo2 < 95 ? 'warning' : 'normal')}
          onPress={() => navigation.navigate('History', { metric: 'bloodOxygen' })}
          onAdd={() => setLogging('bloodOxygen')}
          compact
        />
      </View>

      <View style={styles.metricsRow}>
        <MetricCard
          title="Stress"
          value={latestStress ? `${latestStress.level}/5` : '--'}
          icon="head-snowflake-outline"
          iconColor={themeColors.accent.stress}
          lastUpdated={latestStress?.timestamp}
          onPress={() => navigation.navigate('History', { metric: 'stress' })}
          onAdd={() => setLogging('stress')}
          compact
        />
        <MetricCard
          title="Mood"
          value={latestMood ? latestMood.mood.charAt(0).toUpperCase() + latestMood.mood.slice(1) : '--'}
          icon="emoticon-outline"
          iconColor={themeColors.mood.happy}
          lastUpdated={latestMood?.timestamp}
          onPress={() => navigation.navigate('Mindfulness')}
          onAdd={() => setLogging('mood')}
          compact
        />
      </View>

      {/* Mood week overview */}
      <TouchableOpacity
        onPress={() => navigation.navigate('Mindfulness')}
        activeOpacity={0.7}
      >
        <MoodWeekView weekMoods={weekMoods} style={styles.moodCard} />
      </TouchableOpacity>

      <LogDialog kind={logging} onClose={() => setLogging(null)} />
    </ScrollView>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  greeting: {
    marginBottom: 20,
  },
  greetingText: {
    fontWeight: '600',
    marginBottom: 4,
  },
  activityCard: {
    borderRadius: 20,
    marginBottom: 16,
  },
  activityContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  ringsSection: {
    marginRight: 24,
  },
  activityStats: {
    flex: 1,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  activityAdd: {
    alignSelf: 'flex-start',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  moodCard: {
    marginBottom: 16,
  },
});
