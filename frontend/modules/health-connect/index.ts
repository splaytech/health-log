import { requireNativeModule } from 'expo';

export type HealthType =
  | 'steps'
  | 'calories'
  | 'exercise'
  | 'heartRate'
  | 'bloodPressure'
  | 'bloodGlucose'
  | 'bloodOxygen'
  | 'water'
  | 'food';

export type HealthStatus = 'available' | 'needsInstall' | 'unavailable';

export interface HealthDay {
  date: string; // YYYY-MM-DD
  steps: number;
  calories: number;
  activeMinutes: number;
}

export interface HealthHour {
  start: number;
  steps: number;
  bpm: number | null;
}

interface Entry {
  id: string;
  timestamp: number;
}

export interface HealthEntries {
  bloodPressure: Entry & { systolic: number; diastolic: number };
  bloodGlucose: Entry & { mgDl: number; meal: 'fasting' | 'before_meal' | 'after_meal' | 'general' };
  bloodOxygen: Entry & { percent: number };
  water: Entry & { ml: number };
  food: Entry & { name: string | null; kcal: number | null };
}

export interface HealthConnectModule {
  getStatus(): HealthStatus;
  countsSteps(): boolean;
  getGranted(): Promise<HealthType[]>;
  requestAccess(): Promise<void>;
  revokeAccess(): Promise<void>;
  openSettings(): void;
  takePrivacyRequest(): boolean;
  readDays(from: string, to: string): Promise<HealthDay[]>;
  readHours(from: number, to: number): Promise<HealthHour[]>;
  readEntries<T extends keyof HealthEntries>(
    type: T,
    from: number,
    to: number
  ): Promise<HealthEntries[T][]>;
}

export default requireNativeModule<HealthConnectModule>('HealthConnect');
