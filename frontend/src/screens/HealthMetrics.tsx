import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Card } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useHealthData, METRIC_RANGES } from '../context/HealthDataContext';
import { MetricCard, MetricStatus } from '../components/ui/MetricCard';
import { LogDialog, type LogKind } from '../components/LogDialog';
import { useNavigation } from '@react-navigation/native';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { HISTORY_TITLES, type HistoryMetric } from '../navigation/types';
import { fromMgDl } from '../utils/glucose';
import { format } from 'date-fns';

const HISTORY_METRICS = Object.keys(HISTORY_TITLES) as HistoryMetric[];

export default function HealthMetrics() {
  const navigation = useNavigation<any>();
  const { preferences } = useUserPreferences();
  const glucoseUnit = preferences.glucoseUnit;
  const { colors } = useTheme();
  const {
    latestBloodPressure,
    bloodGlucoseReadings,
    heartRateReadings,
    stressReadings,
    bloodOxygenReadings,
  } = useHealthData();

  const [logging, setLogging] = useState<LogKind | null>(null);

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
            onPress={() => setLogging('bloodPressure')}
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
            onPress={() => setLogging('heartRate')}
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
            onPress={() => setLogging('bloodOxygen')}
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
            onPress={() => setLogging('bloodGlucose')}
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
        onPress={() => setLogging('stress')}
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

      <LogDialog kind={logging} onClose={() => setLogging(null)} />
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
});
