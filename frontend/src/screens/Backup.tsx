import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import type { DriveFile } from '../backup/drive';
import { useBackup } from '../context/BackupContext';
import { useTheme, colors as themeColors } from '../context/ThemeContext';

const formatTime = (time: number | string) => format(new Date(time), 'MMM d yyyy, h:mm a');

export default function Backup() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { state, busy, connect, disconnect, backUpNow, listBackups, restore } = useBackup();
  const [backups, setBackups] = useState<DriveFile[]>();

  const linked = !!state?.linked;

  useEffect(() => {
    if (!linked) {
      setBackups(undefined);
      return;
    }
    // The status text above already covers a failure here
    listBackups().then(setBackups, () => {});
  }, [linked, state?.lastBackupAt]);

  const attempt = async (title: string, action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      Alert.alert(title, (error as Error).message);
    }
  };

  const confirmRestore = (file: DriveFile) =>
    Alert.alert(
      'Restore this backup?',
      `Entries from ${formatTime(file.modifiedTime)} that are missing on this phone will be added, including any you have deleted since. Nothing on this phone is removed. Your goals will be replaced.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () =>
            attempt('Could not restore', async () => {
              const count = await restore(file.id);
              Alert.alert(
                'Backup restored',
                count === 0
                  ? 'This phone already had every entry.'
                  : `${count.toLocaleString()} ${count === 1 ? 'entry' : 'entries'} added or updated.`
              );
            }),
        },
      ]
    );

  const handleConnect = () =>
    attempt('Could not connect', async () => {
      const [newest] = await connect();
      if (newest) confirmRestore(newest);
    });

  const confirmDisconnect = () =>
    Alert.alert(
      'Stop backing up?',
      'Your backups stay in Google Drive. To also remove the app’s permission, open your Google Account and find Health Log under third-party connections.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop',
          style: 'destructive',
          onPress: () => attempt('Could not disconnect', disconnect),
        },
      ]
    );

  if (!state) return null;

  const status = state.lastBackupAt
    ? `Last backup: ${formatTime(state.lastBackupAt)}`
    : 'Nothing backed up yet';

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      <Card style={{ backgroundColor: colors.card }}>
        <Card.Content style={styles.card}>
          <Text variant="titleMedium" style={{ color: colors.text }}>
            {linked ? 'Google Drive is connected' : 'Back up to your Google Drive'}
          </Text>
          {linked ? (
            <>
              <Text variant="bodyMedium" style={{ color: colors.textSecondary }}>
                {status}
              </Text>
              {state.changed && !busy && (
                <Text variant="bodyMedium" style={{ color: colors.textSecondary }}>
                  New changes are waiting to be backed up
                </Text>
              )}
              {!!state.problem && (
                <Text variant="bodyMedium" style={{ color: themeColors.status.error }}>
                  {state.problem}
                </Text>
              )}
              <Button
                mode="contained"
                icon="cloud-upload"
                loading={busy}
                disabled={busy}
                onPress={() => attempt('Could not back up', backUpNow)}
              >
                Back up now
              </Button>
              <Button mode="text" disabled={busy} onPress={confirmDisconnect}>
                Stop backing up
              </Button>
            </>
          ) : (
            <>
              <Text variant="bodyMedium" style={{ color: colors.textSecondary }}>
                Your entries are saved to a “Health Log” folder in your own Drive after you make
                changes. The app can only see files it created. Backups are not encrypted by the
                app, so anyone who can open your Google account can read them.
              </Text>
              <Button
                mode="contained"
                icon="google-drive"
                loading={busy}
                disabled={busy}
                onPress={handleConnect}
              >
                Connect Google Drive
              </Button>
            </>
          )}
        </Card.Content>
      </Card>

      {linked && !!backups?.length && (
        <>
          <Text variant="titleMedium" style={[styles.heading, { color: colors.text }]}>
            Backups
          </Text>
          {backups.map((file) => (
            <Card key={file.id} style={[styles.backup, { backgroundColor: colors.card }]}>
              <View style={styles.row}>
                <View style={styles.details}>
                  <Text variant="bodyLarge" style={{ color: colors.text }}>
                    {formatTime(file.modifiedTime)}
                  </Text>
                  <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
                    {file.name.endsWith(`-${state.installId}.json`)
                      ? 'This phone'
                      : 'Another phone or an earlier install'}
                  </Text>
                </View>
                <Button mode="text" disabled={busy} onPress={() => confirmRestore(file)}>
                  Restore
                </Button>
              </View>
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
  },
  card: {
    gap: 12,
  },
  heading: {
    marginTop: 24,
    marginBottom: 8,
  },
  backup: {
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 8,
  },
  details: {
    flex: 1,
  },
});
