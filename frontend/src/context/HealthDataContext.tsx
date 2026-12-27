import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { AppState } from 'react-native';
import { database } from '../database';
import { Model, Q } from '@nozbe/watermelondb';
import Activity from '../database/models/Activity';
import BloodGlucose from '../database/models/BloodGlucose';
import BloodOxygen from '../database/models/BloodOxygen';
import BloodPressure from '../database/models/BloodPressure';
import Food from '../database/models/Food';
import HeartRate from '../database/models/HeartRate';
import Mood from '../database/models/Mood';
import Stress from '../database/models/Stress';
import Water from '../database/models/Water';
import {
  emptyDay,
  isSynced,
  mergeActivity,
  type ActivityField,
  type DayActivity,
} from '../health/activity';
import { toDateKey } from '../utils/dates';

// Health metric types
export interface BloodPressureReading {
  id: string;
  timestamp: number;
  systolic: number;
  diastolic: number;
  pulse?: number;
  note?: string;
}

export interface BloodGlucoseReading {
  id: string;
  timestamp: number;
  value: number; // mg/dL
  mealContext: 'fasting' | 'before_meal' | 'after_meal' | 'bedtime' | 'general';
  note?: string;
}

export interface HeartRateReading {
  id: string;
  timestamp: number;
  bpm: number;
  context: 'resting' | 'active' | 'exercise' | 'sleep' | 'hourly average';
  note?: string;
}

export interface StressReading {
  id: string;
  timestamp: number;
  level: number; // 1-5 scale
  note?: string;
}

export interface BloodOxygenReading {
  id: string;
  timestamp: number;
  spo2: number; // percentage
  note?: string;
}

export interface MoodEntry {
  id: string;
  timestamp: number;
  mood: 'happy' | 'fine' | 'neutral' | 'sad' | 'stressed';
  note?: string;
}

// Metric ranges for color coding
export const METRIC_RANGES = {
  bloodPressure: {
    systolic: { low: 90, normal: [90, 120], elevated: [120, 130], high1: [130, 140], high2: [140, 180], crisis: 180 },
    diastolic: { low: 60, normal: [60, 80], elevated: [80, 85], high1: [85, 90], high2: [90, 120], crisis: 120 },
  },
  heartRate: {
    low: 40,
    normal: [60, 100],
    elevated: [100, 120],
    high: 120,
  },
  bloodOxygen: {
    normal: [95, 100],
    low: [90, 95],
    critical: 90,
  },
  bloodGlucose: {
    fasting: { low: 70, normal: [70, 100], prediabetic: [100, 126], diabetic: 126 },
    afterMeal: { low: 70, normal: [70, 140], elevated: [140, 200], high: 200 },
  },
};

interface HealthDataContextType {
  // Blood Pressure
  bloodPressureReadings: BloodPressureReading[];
  latestBloodPressure: BloodPressureReading | null;
  addBloodPressure: (reading: Omit<BloodPressureReading, 'id'>) => Promise<void>;

  // Blood Glucose
  bloodGlucoseReadings: BloodGlucoseReading[];
  addBloodGlucose: (reading: Omit<BloodGlucoseReading, 'id'>) => Promise<void>;

  // Heart Rate
  heartRateReadings: HeartRateReading[];
  addHeartRate: (reading: Omit<HeartRateReading, 'id'>) => Promise<void>;

  // Stress
  stressReadings: StressReading[];
  addStress: (reading: Omit<StressReading, 'id'>) => Promise<void>;

  // Blood Oxygen
  bloodOxygenReadings: BloodOxygenReading[];
  addBloodOxygen: (reading: Omit<BloodOxygenReading, 'id'>) => Promise<void>;

  // Mood
  moodEntries: MoodEntry[];
  addMood: (entry: Omit<MoodEntry, 'id'>) => Promise<void>;
  getTodayMoods: () => MoodEntry[];
  getWeekMoods: () => { date: string; moods: MoodEntry[] }[];

  // Activity
  activityData: DayActivity[];
  addActivity: (dateKey: string, field: ActivityField, amount: number) => Promise<void>;
  getActivity: (dateKey: string) => DayActivity | null;
  deleteActivity: (dateKey: string, includeSynced: boolean) => Promise<void>;

  // Today's date as YYYY-MM-DD. Changes at midnight and when the app reopens.
  todayKey: string;

  // Water tracking from DB
  todayWaterIntake: number;

  // Food tracking from DB
  todayFoodEntries: number;
  todayCalories: number;

  isLoading: boolean;
}

const newestFirst = <T extends Model>(table: string) =>
  database.get<T>(table).query(Q.sortBy('timestamp', Q.desc));

const createRecord = <T extends Model>(table: string, fill: (record: T) => void) =>
  database.write(() => database.get<T>(table).create(fill));

const ACTIVITY_COLUMNS = [
  'steps',
  'active_minutes',
  'calories_burned',
  'distance',
  'floors_climbed',
  'hourly_steps',
  'hourly_active_minutes',
];

const HealthDataContext = createContext<HealthDataContextType | undefined>(undefined);

interface HealthDataProviderProps {
  children: ReactNode;
}

export function HealthDataProvider({ children }: HealthDataProviderProps) {
  const [isLoading, setIsLoading] = useState(true);

  // Update every minute and on resume, so "5m ago" and today's totals stay right
  const [now, setNow] = useState(() => new Date());
  const todayKey = toDateKey(now);

  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = setInterval(update, 60000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    loadTodayWaterAndFood();
  }, [todayKey]);

  const [bloodPressureReadings, setBloodPressureReadings] = useState<BloodPressureReading[]>([]);
  const latestBloodPressure = bloodPressureReadings[0] ?? null;

  const [bloodGlucoseReadings, setBloodGlucoseReadings] = useState<BloodGlucoseReading[]>([]);
  const [heartRateReadings, setHeartRateReadings] = useState<HeartRateReading[]>([]);
  const [stressReadings, setStressReadings] = useState<StressReading[]>([]);
  const [bloodOxygenReadings, setBloodOxygenReadings] = useState<BloodOxygenReading[]>([]);
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);
  const [activityData, setActivityData] = useState<DayActivity[]>([]);

  // Water and food from DB
  const [todayWaterIntake, setTodayWaterIntake] = useState(0);
  const [todayFoodEntries, setTodayFoodEntries] = useState(0);
  const [todayCalories, setTodayCalories] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const subscriptions: { unsubscribe: () => void }[] = [];

    const start = async () => {
      // Keep each list in step with the database. Resolves once it has loaded.
      const watch = <T extends Model, R>(
        observable: ReturnType<ReturnType<typeof newestFirst<T>>['observe']>,
        toReading: (record: T) => R,
        setReadings: (readings: R[]) => void
      ) =>
        new Promise<void>((resolve) => {
          subscriptions.push(
            observable.subscribe({
              next: (records) => {
                setReadings(records.map(toReading));
                resolve();
              },
              error: (error: unknown) => {
                console.error('Error loading health data:', error);
                resolve();
              },
            })
          );
        });

      const loaded = [
        watch(
          newestFirst<BloodPressure>('blood_pressure').observeWithColumns(['timestamp', 'systolic', 'diastolic']),
          ({ id, timestamp, systolic, diastolic, pulse, note }) => ({
            id, timestamp, systolic, diastolic, pulse, note,
          }),
          setBloodPressureReadings
        ),
        watch(
          newestFirst<BloodGlucose>('blood_glucose').observeWithColumns(['timestamp', 'value', 'meal_context']),
          ({ id, timestamp, value, mealContext, note }) => ({
            id, timestamp, value, mealContext, note,
          }),
          setBloodGlucoseReadings
        ),
        watch(
          newestFirst<HeartRate>('heart_rate').observeWithColumns(['bpm']),
          ({ id, timestamp, bpm, context, note }) => ({ id, timestamp, bpm, context, note }),
          setHeartRateReadings
        ),
        watch(
          newestFirst<Stress>('stress').observe(),
          ({ id, timestamp, level, note }) => ({ id, timestamp, level, note }),
          setStressReadings
        ),
        watch(
          newestFirst<BloodOxygen>('blood_oxygen').observeWithColumns(['timestamp', 'spo2']),
          ({ id, timestamp, spo2, note }) => ({ id, timestamp, spo2, note }),
          setBloodOxygenReadings
        ),
        watch(
          newestFirst<Mood>('mood').observe(),
          ({ id, timestamp, mood, note }) => ({ id, timestamp, mood, note }),
          setMoodEntries
        ),
        watch(
          database
            .get<Activity>('activity')
            .query(Q.sortBy('date', Q.desc))
            .observeWithColumns(ACTIVITY_COLUMNS),
          (day) => ({
            id: day.id,
            date: day.date,
            steps: day.steps,
            activeMinutes: day.activeMinutes,
            caloriesBurned: day.caloriesBurned,
            distance: day.distance,
            floorsClimbed: day.floorsClimbed,
            hourlySteps: day.hourlySteps,
            hourlyActiveMinutes: day.hourlyActiveMinutes,
          }),
          (days) => setActivityData(mergeActivity(days))
        ),
        loadTodayWaterAndFood(),
      ];
      subscriptions.push(
        database.withChangesForTables(['water', 'food']).subscribe(() => {
          loadTodayWaterAndFood();
        })
      );

      await Promise.all(loaded);
      if (!cancelled) setIsLoading(false);
    };

    start();

    return () => {
      cancelled = true;
      subscriptions.forEach((s) => s.unsubscribe());
    };
  }, []);

  const loadTodayWaterAndFood = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTimestamp = today.getTime();

      const waterEntries = await database.collections
        .get<Water>('water')
        .query(Q.where('timestamp', Q.gte(todayTimestamp)))
        .fetch();
      setTodayWaterIntake(waterEntries.reduce((sum, e) => sum + e.amountMl, 0));

      const foodEntries = await database.collections
        .get<Food>('food')
        .query(Q.where('timestamp', Q.gte(todayTimestamp)))
        .fetch();
      setTodayFoodEntries(foodEntries.length);
      setTodayCalories(foodEntries.reduce((sum, e) => sum + (e.calories || 0), 0));
    } catch (error) {
      console.error('Error loading water/food data:', error);
    }
  };

  const addBloodPressure = async (reading: Omit<BloodPressureReading, 'id'>) => {
    await createRecord<BloodPressure>('blood_pressure', (record) => {
      record.timestamp = reading.timestamp;
      record.systolic = reading.systolic;
      record.diastolic = reading.diastolic;
      record.pulse = reading.pulse;
      record.note = reading.note;
      record.source = 'manual';
    });
  };

  const addBloodGlucose = async (reading: Omit<BloodGlucoseReading, 'id'>) => {
    await createRecord<BloodGlucose>('blood_glucose', (record) => {
      record.timestamp = reading.timestamp;
      record.value = reading.value;
      record.mealContext = reading.mealContext;
      record.note = reading.note;
    });
  };

  const addHeartRate = async (reading: Omit<HeartRateReading, 'id'>) => {
    await createRecord<HeartRate>('heart_rate', (record) => {
      record.timestamp = reading.timestamp;
      record.bpm = reading.bpm;
      record.context = reading.context;
      record.note = reading.note;
    });
  };

  const addStress = async (reading: Omit<StressReading, 'id'>) => {
    await createRecord<Stress>('stress', (record) => {
      record.timestamp = reading.timestamp;
      record.level = reading.level;
      record.note = reading.note;
    });
  };

  const addBloodOxygen = async (reading: Omit<BloodOxygenReading, 'id'>) => {
    await createRecord<BloodOxygen>('blood_oxygen', (record) => {
      record.timestamp = reading.timestamp;
      record.spo2 = reading.spo2;
      record.note = reading.note;
    });
  };

  const addMood = async (entry: Omit<MoodEntry, 'id'>) => {
    await createRecord<Mood>('mood', (record) => {
      record.timestamp = entry.timestamp;
      record.mood = entry.mood;
      record.note = entry.note;
    });
  };

  const getTodayMoods = useCallback(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTimestamp = today.getTime();
    return moodEntries.filter(m => m.timestamp >= todayTimestamp);
  }, [moodEntries]);

  const getWeekMoods = useCallback(() => {
    const result: { date: string; moods: MoodEntry[] }[] = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const dateStr = toDateKey(date);
      const dayMoods = moodEntries.filter(
        m => m.timestamp >= date.getTime() && m.timestamp < nextDate.getTime()
      );

      result.push({ date: dateStr, moods: dayMoods });
    }

    return result;
  }, [moodEntries]);

  // Typed activity has one record per day, separate from the one Health Connect fills in
  const addActivity = async (dateKey: string, field: ActivityField, amount: number) => {
    const shown = getActivity(dateKey) ?? emptyDay(dateKey);
    const total = shown[field] + amount;
    const fill = (record: Activity) => {
      record[field] = total;
      // The hour is only known for steps added on the day itself
      if (field === 'steps') {
        const hours = [...shown.hourlySteps];
        if (dateKey === toDateKey(new Date())) hours[new Date().getHours()] += amount;
        record.hourlySteps = hours;
      }
    };

    await database.write(async () => {
      const activity = database.get<Activity>('activity');
      const records = await activity.query(Q.where('date', dateKey)).fetch();
      const typed = records.find((record) => !isSynced(record.id));
      if (typed) {
        await typed.update(fill);
      } else {
        await activity.create((record) => {
          Object.assign(record, emptyDay(dateKey));
          fill(record);
        });
      }
    });
  };

  const getActivity = useCallback(
    (dateKey: string) => activityData.find((day) => day.date === dateKey) || null,
    [activityData]
  );

  const deleteActivity = async (dateKey: string, includeSynced: boolean) => {
    await database.write(async () => {
      const records = await database
        .get<Activity>('activity')
        .query(Q.where('date', dateKey))
        .fetch();
      const chosen = records.filter((record) => includeSynced || !isSynced(record.id));
      await database.batch(chosen.map((record) => record.prepareDestroyPermanently()));
    });
  };

  const value: HealthDataContextType = {
    bloodPressureReadings,
    latestBloodPressure,
    addBloodPressure,
    bloodGlucoseReadings,
    addBloodGlucose,
    heartRateReadings,
    addHeartRate,
    stressReadings,
    addStress,
    bloodOxygenReadings,
    addBloodOxygen,
    moodEntries,
    addMood,
    getTodayMoods,
    getWeekMoods,
    activityData,
    addActivity,
    getActivity,
    deleteActivity,
    todayKey,
    todayWaterIntake,
    todayFoodEntries,
    todayCalories,
    isLoading,
  };

  return (
    <HealthDataContext.Provider value={value}>{children}</HealthDataContext.Provider>
  );
}

export function useHealthData() {
  const context = useContext(HealthDataContext);
  if (context === undefined) {
    throw new Error('useHealthData must be used within a HealthDataProvider');
  }
  return context;
}
