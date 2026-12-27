import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DriveAuth, { type DriveAuthErrorCode } from '../../modules/drive-auth';
import { createDrive, OfflineError, type DriveFile } from '../backup/drive';
import {
  BackupError,
  countEntries,
  createBackup,
  parseBackup,
  restoreBackup,
  tableNames,
} from '../backup/format';
import { database } from '../database';
import { toDateKey } from '../utils/dates';
import { useUserPreferences } from './UserPreferencesContext';

const STORAGE_KEY = 'drive_backup';
const DELAY_MS = 20000; // Wait for a pause in logging, then back up once

interface BackupState {
  linked: boolean;
  installId: string; // Tells this phone's files apart from another phone's
  changed: boolean; // Something has not been backed up yet
  lastBackupAt?: number;
  problem?: string;
}

interface BackupContextType {
  state: BackupState | null; // null until loaded
  busy: boolean;
  // Each of these throws a BackupError whose message can be shown to the user
  connect: () => Promise<DriveFile[]>;
  disconnect: () => Promise<void>;
  backUpNow: () => Promise<void>;
  listBackups: () => Promise<DriveFile[]>;
  restore: (id: string) => Promise<number>;
}

const SIGN_IN_ERRORS: Record<DriveAuthErrorCode, string> = {
  ERR_NEEDS_SIGN_IN: 'Google Drive needs your permission again.',
  ERR_CANCELED: 'Google Drive was not connected.',
  ERR_OFFLINE: 'Could not reach Google. Check your internet connection.',
  ERR_NOT_SET_UP: 'Google Drive is not set up for this version of the app yet.',
  ERR_GOOGLE: 'Google sign-in did not work. Try again later.',
};

const getToken = async (interactive: boolean) => {
  try {
    return await DriveAuth.getToken(interactive);
  } catch (error) {
    const code = (error as { code?: DriveAuthErrorCode }).code ?? 'ERR_GOOGLE';
    const message = SIGN_IN_ERRORS[code] ?? SIGN_IN_ERRORS.ERR_GOOGLE;
    throw code === 'ERR_OFFLINE' ? new OfflineError(message) : new BackupError(message);
  }
};

const clearToken = (token: string) => DriveAuth.clearToken(token);
// Only a tap may open Google's permission screen; automatic backups never do
const drive = createDrive({ getToken: () => getToken(false), clearToken });

const toBackupError = (error: unknown) => {
  if (error instanceof BackupError) return error;
  console.error('Backup failed:', error);
  return new BackupError('Something went wrong. Please try again.');
};

const BackupContext = createContext<BackupContextType | undefined>(undefined);

export function BackupProvider({ children }: { children: ReactNode }) {
  const { preferences, updatePreferences, isLoading } = useUserPreferences();
  const [state, setState] = useState<BackupState | null>(null);
  const [busy, setBusy] = useState(false);

  const latest = useRef<BackupState | null>(null);
  const latestPreferences = useRef(preferences);
  latestPreferences.current = preferences;
  const changeCount = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const update = async (changes: Partial<BackupState>) => {
    if (!latest.current) return;
    latest.current = { ...latest.current, ...changes };
    setState(latest.current);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latest.current));
  };

  // One Drive job at a time, so two backups can never overlap
  const run = <T,>(job: () => Promise<T>): Promise<T> => {
    const result = queue.current.then(async () => {
      setBusy(true);
      try {
        return await job();
      } catch (error) {
        throw toBackupError(error);
      } finally {
        setBusy(false);
      }
    });
    queue.current = result.catch(() => {});
    return result;
  };

  const upload = async () => {
    const countAtStart = changeCount.current;
    const backup = await createBackup(database, latestPreferences.current);
    if (countEntries(backup) > 0) {
      await drive.upload(toDateKey(new Date()), latest.current!.installId, JSON.stringify(backup));
      await update({ lastBackupAt: Date.now() });
    }
    await update({ changed: changeCount.current !== countAtStart, problem: undefined });
  };

  const backUpIfNeeded = () => {
    if (!latest.current?.linked || !latest.current.changed) return;
    run(async () => {
      if (!latest.current?.linked || !latest.current.changed) return;
      await upload();
    }).catch((error: BackupError) => {
      // Being offline is normal: it stays marked as changed and is tried again later
      if (!(error instanceof OfflineError)) update({ problem: error.message });
    });
  };

  useEffect(() => {
    (async () => {
      let saved: Partial<BackupState> = {};
      try {
        saved = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? '{}');
      } catch (error) {
        console.error('Error loading backup settings:', error);
      }
      latest.current = {
        linked: false,
        changed: true,
        installId: Math.random().toString(36).slice(2, 10).padEnd(8, '0'),
        ...saved,
      };
      await update({});
      backUpIfNeeded();
    })();
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let first = true; // The first event only says that watching has started
    const changes = database.withChangesForTables(tableNames(database)).subscribe(() => {
      if (first) {
        first = false;
        return;
      }
      changeCount.current += 1;
      update({ changed: true });
      clearTimeout(timer);
      timer = setTimeout(backUpIfNeeded, DELAY_MS);
    });
    // Leaving the app is a good moment to back up; coming back retries a failure
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'background' || next === 'active') backUpIfNeeded();
    });
    return () => {
      clearTimeout(timer);
      changes.unsubscribe();
      appState.remove();
    };
  }, []);

  const preferencesKey = JSON.stringify([
    preferences.healthGoals,
    preferences.activityGoals,
    preferences.glucoseUnit,
  ]);
  const savedPreferencesKey = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading) return;
    if (savedPreferencesKey.current !== null) {
      changeCount.current += 1;
      update({ changed: true }); // Goes up with the next backup
    }
    savedPreferencesKey.current = preferencesKey;
  }, [isLoading, preferencesKey]);

  const value: BackupContextType = {
    state,
    busy,
    connect: () =>
      run(async () => {
        await getToken(true);
        const backups = await drive.listBackups();
        await update({ linked: true, changed: true, problem: undefined });
        return backups;
      }),
    // Google's permission is kept, because removing it can also cut the app off
    // from the backups it made. The Backup screen says how to remove it.
    disconnect: () => run(() => update({ linked: false, problem: undefined })),
    backUpNow: () =>
      run(async () => {
        await getToken(true);
        await upload();
      }),
    listBackups: () => run(drive.listBackups),
    restore: (id) =>
      run(async () => {
        const backup = parseBackup(await drive.download(id), database);
        const restored = await restoreBackup(database, backup);
        await updatePreferences(backup.preferences);
        return restored;
      }),
  };

  return <BackupContext.Provider value={value}>{children}</BackupContext.Provider>;
}

export function useBackup() {
  const context = useContext(BackupContext);
  if (context === undefined) {
    throw new Error('useBackup must be used within a BackupProvider');
  }
  return context;
}
