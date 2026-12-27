import React from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';
import { format } from 'date-fns';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { HealthType } from '../../modules/health-connect';
import { useHealthSync } from '../context/HealthSyncContext';
import { useTheme, colors as themeColors } from '../context/ThemeContext';

const TYPES: [HealthType, string][] = [
  ['steps', 'Steps'],
  ['exercise', 'Active minutes, from workouts'],
  ['calories', 'Calories burned'],
  ['heartRate', 'Heart rate, as hourly averages'],
  ['bloodPressure', 'Blood pressure'],
  ['bloodGlucose', 'Blood glucose'],
  ['bloodOxygen', 'Blood oxygen'],
  ['water', 'Water'],
  ['food', 'Food and calories eaten'],
];

export default function HealthSync() {
  const { colors } = useTheme();
  const { status, countsSteps, enabled, granted, lastSync, failed, busy, connect, disconnect, sync, openSettings } =
    useHealthSync();

  const confirmDisconnect = () =>
    Alert.alert(
      'Stop syncing?',
      'Health Log will no longer read Health Connect. Entries already copied stay in the app.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Stop syncing', style: 'destructive', onPress: disconnect },
      ]
    );

  const text = (content: string) => (
    <Text variant="bodyMedium" style={[styles.text, { color: colors.textSecondary }]}>
      {content}
    </Text>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Card style={[styles.card, { backgroundColor: colors.card }]}>
        <Card.Content>
          <Text variant="titleMedium" style={[styles.title, { color: colors.text }]}>
            {enabled ? 'Health Connect is connected' : 'Fill in your log automatically'}
          </Text>
          {status === 'unavailable' ? (
            text('This phone does not support Health Connect. You can still log everything by hand.')
          ) : enabled ? (
            <>
              {text(
                failed
                  ? 'The last sync did not work. Health Log will try again.'
                  : lastSync
                    ? `Last synced at ${format(lastSync, 'h:mm a')}. It syncs by itself while the app is open.`
                    : 'Syncing…'
              )}
              <Button mode="contained" icon="sync" onPress={() => sync(true)} style={styles.button}>
                Sync now
              </Button>
              <Button mode="text" onPress={openSettings}>
                Choose what to share
              </Button>
              <Button mode="text" onPress={confirmDisconnect} textColor={themeColors.status.error}>
                Stop syncing
              </Button>
            </>
          ) : (
            <>
              {text(
                'Health Connect is Android\'s store of health data on your phone. Health Log can copy your steps and readings from it. It only reads, and everything stays on this phone.'
              )}
              {text(
                countsSteps
                  ? 'Your phone counts your steps by itself once you connect. No watch is needed.'
                  : 'This phone does not count steps by itself. Steps appear if a watch or another app, such as Samsung Health or Fitbit, shares them with Health Connect.'
              )}
              <Button mode="contained" onPress={connect} loading={busy} disabled={busy} style={styles.button}>
                {status === 'needsInstall' ? 'Get Health Connect' : 'Connect'}
              </Button>
            </>
          )}
        </Card.Content>
      </Card>

      {status !== 'unavailable' && (
        <Card style={[styles.card, { backgroundColor: colors.card }]}>
          <Card.Content>
            <Text variant="titleMedium" style={[styles.title, { color: colors.text }]}>
              What it reads
            </Text>
            {TYPES.map(([type, label]) => {
              const on = enabled && granted.includes(type);
              return (
                <View key={type} style={styles.type}>
                  <MaterialCommunityIcons
                    name={!enabled ? 'circle-small' : on ? 'check' : 'close'}
                    size={20}
                    color={on ? themeColors.accent.steps : colors.textMuted}
                  />
                  <Text variant="bodyMedium" style={[styles.typeText, { color: colors.text }]}>
                    {label}
                    {enabled && !on ? ' (not allowed)' : ''}
                  </Text>
                </View>
              );
            })}
            {text(
              'If you also type in activity for a day, the larger number is shown. The two are never added together.'
            )}
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  card: {
    borderRadius: 16,
    marginBottom: 16,
  },
  title: {
    fontWeight: '600',
    marginBottom: 8,
  },
  text: {
    marginBottom: 12,
  },
  button: {
    marginBottom: 8,
  },
  type: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  typeText: {
    flex: 1,
    marginLeft: 10,
  },
});
