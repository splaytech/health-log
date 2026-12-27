import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Button, Card, Text, ActivityIndicator } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData } from '../context/HealthDataContext';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { MetricCard } from '../components/ui/MetricCard';
import { ActivityRings } from '../components/ui/ProgressRing';
import { MoodWeekView } from '../components/ui/WeekCalendar';
import { format } from 'date-fns';

export default function Dashboard() {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const { preferences } = useUserPreferences();
  const {
    latestBloodPressure: latestBP,
    heartRateReadings,
    bloodOxygenReadings,
    stressReadings,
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
  const latestStress = stressReadings[0];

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
                {todayActivity?.caloriesBurned || 0} kcal
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Quick logging */}
      <View style={styles.metricsRow}>
        <Button
          mode="contained-tonal"
          icon="food-apple"
          style={styles.logButton}
          onPress={() => navigation.navigate('Food')}
        >
          Log food
        </Button>
        <Button
          mode="contained-tonal"
          icon="water"
          style={styles.logButton}
          onPress={() => navigation.navigate('Water')}
        >
          Log water
        </Button>
      </View>

      {/* Quick metrics */}
      <View style={styles.metricsRow}>
        <MetricCard
          title="Blood Pressure"
          value={latestBP ? `${latestBP.systolic}/${latestBP.diastolic}` : '--/--'}
          unit="mmHg"
          icon="heart-pulse"
          iconColor={themeColors.accent.heart}
          lastUpdated={latestBP?.timestamp}
          onPress={() => navigation.navigate('History', { metric: 'bloodPressure' })}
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
          compact
        />
      </View>

      <View style={styles.metricsRow}>
        <MetricCard
          title="Water"
          value={todayWater}
          unit="ml"
          icon="water"
          iconColor={themeColors.accent.water}
          subtitle={`${(todayWater / 1000).toFixed(1)}L`}
          progress={(todayWater / goals.dailyWaterMl) * 100}
          progressColor={themeColors.accent.water}
          onPress={() => navigation.navigate('Water')}
          showProgressBar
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

      {/* Food summary */}
      <Card
        style={[styles.summaryCard, { backgroundColor: colors.card }]}
        onPress={() => navigation.navigate('Food')}
      >
        <Card.Content style={styles.summaryContent}>
          <View style={styles.summaryItem}>
            <MaterialCommunityIcons
              name="food-apple"
              size={28}
              color={themeColors.accent.glucose}
            />
            <View style={styles.summaryText}>
              <Text variant="titleMedium" style={[styles.summaryValue, { color: colors.text }]}>
                {todayFood}
              </Text>
              <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                meals logged
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          <View style={styles.summaryItem}>
            <MaterialCommunityIcons
              name="fire"
              size={28}
              color={themeColors.accent.calories}
            />
            <View style={styles.summaryText}>
              <Text variant="titleMedium" style={[styles.summaryValue, { color: colors.text }]}>
                {todayCalories}
              </Text>
              <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                kcal consumed
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          <View style={styles.summaryItem}>
            <MaterialCommunityIcons
              name="head-snowflake-outline"
              size={28}
              color={latestStress ? themeColors.stressScale[latestStress.level - 1] : colors.textMuted}
            />
            <View style={styles.summaryText}>
              <Text variant="titleMedium" style={[styles.summaryValue, { color: colors.text }]}>
                {latestStress ? `${latestStress.level}/5` : '--'}
              </Text>
              <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                stress level
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>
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
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  logButton: {
    flex: 1,
  },
  moodCard: {
    marginBottom: 16,
  },
  summaryCard: {
    borderRadius: 16,
  },
  summaryContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryText: {
    alignItems: 'center',
    marginTop: 8,
  },
  summaryValue: {
    fontWeight: '600',
  },
  divider: {
    width: 1,
    height: 50,
  },
});
