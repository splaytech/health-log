import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert, AppState, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import health, { type HealthStatus, type HealthType } from '../../modules/health-connect';
import { database } from '../database';
import { FULL_SYNC_DAYS, syncHealthData } from '../health/sync';
import { loadIgnored } from '../health/ignored';
import { toDateKey } from '../utils/dates';

const STORAGE_KEY = 'health_sync';
// Health Connect saves new steps about once a minute
const REFRESH_MS = 60 * 1000;
const INSTALL_URL = 'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';

interface Saved {
  enabled: boolean;
  lastFullSync?: string; // YYYY-MM-DD
}

interface HealthSyncContextType {
  status: HealthStatus;
  countsSteps: boolean;
  ready: boolean; // Whether the saved setting has loaded
  enabled: boolean;
  granted: HealthType[];
  lastSync: number | null;
  failed: boolean;
  busy: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  sync: (full?: boolean) => Promise<void>;
  openSettings: () => void;
}

const HealthSyncContext = createContext<HealthSyncContextType | undefined>(undefined);

export function HealthSyncProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<HealthStatus>(() => health.getStatus());
  const [countsSteps] = useState(() => health.countsSteps());
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [granted, setGranted] = useState<HealthType[]>([]);
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const saved = useRef<Saved>({ enabled: false });
  const running = useRef<Promise<void>>(Promise.resolve());

  const save = async (next: Saved) => {
    saved.current = next;
    setEnabled(next.enabled);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const runSync = async (full: boolean) => {
    if (!saved.current.enabled || health.getStatus() !== 'available') return;
    try {
      const types = await health.getGranted();
      setGranted(types);
      const today = toDateKey(new Date());
      const all = full || saved.current.lastFullSync !== today;
      await syncHealthData(database, {
        health,
        granted: types,
        days: all ? FULL_SYNC_DAYS : 1,
        ignored: await loadIgnored(),
      });
      if (all) await save({ ...saved.current, lastFullSync: today });
      setLastSync(Date.now());
      setFailed(false);
    } catch (error) {
      console.warn('Health Connect sync failed:', error);
      setFailed(true);
    }
  };

  // One at a time, so two syncs never write the same entries
  const sync = useCallback((full = false) => {
    running.current = running.current.then(() => runSync(full));
    return running.current;
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      setStatus(health.getStatus());
      sync();
      clearInterval(timer);
      timer = setInterval(sync, REFRESH_MS);
    };
    AsyncStorage.getItem(STORAGE_KEY)
      .then((text) => {
        if (text) saved.current = JSON.parse(text) as Saved;
        setEnabled(saved.current.enabled);
        setReady(true);
        if (AppState.currentState === 'active') start();
      })
      .catch((error) => console.error('Error loading health sync settings:', error));
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') start();
      else clearInterval(timer);
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  const connect = useCallback(async () => {
    if (health.getStatus() === 'needsInstall') {
      await Linking.openURL(INSTALL_URL);
      return;
    }
    setBusy(true);
    try {
      await health.requestAccess();
      const types = await health.getGranted();
      setGranted(types);
      if (types.length === 0) {
        Alert.alert(
          'Not connected',
          'Health Log was not given access. You can allow it in Health Connect, then tap Connect again. Logging by hand still works.',
          [
            { text: 'Close', style: 'cancel' },
            { text: 'Open Health Connect', onPress: health.openSettings },
          ]
        );
        return;
      }
      await save({ enabled: true });
      await sync(true);
    } catch (error) {
      console.error('Could not connect to Health Connect:', error);
      Alert.alert('Could not connect', 'Health Connect did not respond. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [sync]);

  const disconnect = useCallback(async () => {
    try {
      await save({ enabled: false });
      await health.revokeAccess();
    } catch (error) {
      console.error('Could not remove Health Connect access:', error);
      Alert.alert(
        'Syncing is off',
        'Access could not be removed. You can remove it in Health Connect settings.'
      );
    }
  }, []);

  const value = useMemo(
    () => ({
      status,
      countsSteps,
      ready,
      enabled,
      granted,
      lastSync,
      failed,
      busy,
      connect,
      disconnect,
      sync,
      openSettings: health.openSettings,
    }),
    [status, countsSteps, ready, enabled, granted, lastSync, failed, busy, connect, disconnect, sync]
  );

  return <HealthSyncContext.Provider value={value}>{children}</HealthSyncContext.Provider>;
}

export function useHealthSync() {
  const context = useContext(HealthSyncContext);
  if (context === undefined) {
    throw new Error('useHealthSync must be used within a HealthSyncProvider');
  }
  return context;
}
