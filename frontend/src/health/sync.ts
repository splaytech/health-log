import type { Database, Model } from '@nozbe/watermelondb';
import { Q } from '@nozbe/watermelondb';
import type { HealthConnectModule, HealthType } from '../../modules/health-connect';
import { toDateKey } from '../utils/dates';
import { isSynced, SYNCED_PREFIX } from './activity';

// Health Connect lets an app read the 30 days before it was given access
export const FULL_SYNC_DAYS = 29;
// The same reading typed in by hand within this time is not copied again
const SAME_READING_MS = 10 * 60 * 1000;

type Values = Record<string, string | number | null>;
interface Row {
  id: string;
  values: Values;
}
type Source = Pick<HealthConnectModule, 'readDays' | 'readHours' | 'readEntries'>;

interface SyncOptions {
  health: Source;
  granted: HealthType[];
  days: number; // How many days before today to include
  ignored: Set<string>; // Copied entries that the user deleted here
  now?: Date;
}

const raw = (record: Model) => record._raw as unknown as Values & { id: string };

// Copies health data into the app's own database. Reading the same period again
// changes nothing, and picks up corrections and deletions made in other apps.
export async function syncHealthData(
  database: Database,
  { health, granted, days, ignored, now = new Date() }: SyncOptions
): Promise<void> {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days);
  const from = start.getTime();
  const to = now.getTime();
  const has = (...types: HealthType[]) => types.some((type) => granted.includes(type));

  const hours = has('steps', 'heartRate') ? await health.readHours(from, to) : [];

  if (has('steps', 'calories', 'exercise')) {
    const hourly = new Map<string, number[]>();
    for (const { start: hourStart, steps } of hours) {
      const time = new Date(hourStart);
      const key = toDateKey(time);
      const day = hourly.get(key) ?? Array(24).fill(0);
      day[time.getHours()] += steps;
      hourly.set(key, day);
    }
    const totals = await health.readDays(toDateKey(start), toDateKey(now));
    const rows = totals
      .filter((day) => day.steps || day.calories || day.activeMinutes)
      .map((day) => ({
        id: `${SYNCED_PREFIX}${day.date}`,
        values: {
          date: day.date,
          steps: Math.round(day.steps),
          active_minutes: Math.round(day.activeMinutes),
          calories_burned: Math.round(day.calories),
          distance: 0,
          floors_climbed: 0,
          hourly_steps: JSON.stringify(hourly.get(day.date) ?? Array(24).fill(0)),
          hourly_active_minutes: '[]',
        },
      }));
    await store(database, 'activity', Q.where('date', Q.gte(toDateKey(start))), rows, ignored);
  }

  const readings = async (
    table: string,
    rows: Row[],
    sameReading: string[] // Columns that make a typed reading the same as a copied one
  ) => store(database, table, Q.where('timestamp', Q.gte(from)), rows, ignored, sameReading);

  if (has('heartRate')) {
    const rows = hours
      .filter((hour) => hour.bpm !== null)
      .map((hour) => ({
        id: `${SYNCED_PREFIX}hr-${hour.start}`,
        values: { timestamp: hour.start, bpm: Math.round(hour.bpm!), context: 'hourly average' },
      }));
    await readings('heart_rate', rows, []);
  }
  if (has('bloodPressure')) {
    const entries = await health.readEntries('bloodPressure', from, to);
    const rows = entries.map(({ id, timestamp, systolic, diastolic }) => ({
      id: SYNCED_PREFIX + id,
      values: {
        timestamp,
        systolic: Math.round(systolic),
        diastolic: Math.round(diastolic),
        source: 'health_connect',
      },
    }));
    await readings('blood_pressure', rows, ['systolic', 'diastolic']);
  }
  if (has('bloodGlucose')) {
    const entries = await health.readEntries('bloodGlucose', from, to);
    const rows = entries.map(({ id, timestamp, mgDl, meal }) => ({
      id: SYNCED_PREFIX + id,
      values: { timestamp, value: Math.round(mgDl * 10) / 10, meal_context: meal },
    }));
    await readings('blood_glucose', rows, ['value']);
  }
  if (has('bloodOxygen')) {
    const entries = await health.readEntries('bloodOxygen', from, to);
    const rows = entries.map(({ id, timestamp, percent }) => ({
      id: SYNCED_PREFIX + id,
      values: { timestamp, spo2: Math.round(percent) },
    }));
    await readings('blood_oxygen', rows, ['spo2']);
  }
  if (has('water')) {
    const entries = await health.readEntries('water', from, to);
    const rows = entries
      .filter(({ ml }) => ml >= 1)
      .map(({ id, timestamp, ml }) => ({
        id: SYNCED_PREFIX + id,
        values: { timestamp, amount_ml: Math.round(ml), type: 'water', source: 'health_connect' },
      }));
    await readings('water', rows, ['amount_ml']);
  }
  if (has('food')) {
    const entries = await health.readEntries('food', from, to);
    const rows = entries
      .filter(({ name, kcal }) => name || kcal)
      .map(({ id, timestamp, name, kcal }) => ({
        id: SYNCED_PREFIX + id,
        values: {
          timestamp,
          description: name || 'Meal',
          calories: kcal ? Math.round(kcal) : null,
          source: 'health_connect',
        },
      }));
    await readings('food', rows, ['calories']);
  }
}

// Makes the copied rows in one period match what Health Connect has
async function store(
  database: Database,
  table: string,
  period: Q.Where,
  rows: Row[],
  ignored: Set<string>,
  sameReading: string[] = []
) {
  await database.write(async () => {
    const collection = database.get(table);
    const existing = await collection.query(period).fetch();
    const typed = existing.filter((record) => !isSynced(record.id)).map(raw);
    const copied = new Map(
      existing.filter((record) => isSynced(record.id)).map((record) => [record.id, record])
    );

    const isTyped = ({ values }: Row) =>
      sameReading.length > 0 &&
      typed.some(
        (entry) =>
          Math.abs(Number(entry.timestamp) - Number(values.timestamp)) <= SAME_READING_MS &&
          sameReading.every((column) => entry[column] != null && entry[column] === values[column])
      );

    const changes: Model[] = [];
    const time = Date.now();
    for (const row of rows) {
      if (ignored.has(row.id) || isTyped(row)) continue;
      const record = copied.get(row.id);
      copied.delete(row.id);
      if (!record) {
        changes.push(
          collection.prepareCreateFromDirtyRaw({
            id: row.id,
            ...row.values,
            created_at: time,
            updated_at: time,
          })
        );
      } else if (Object.keys(row.values).some((key) => raw(record)[key] !== row.values[key])) {
        changes.push(
          record.prepareUpdate(() => {
            for (const key of Object.keys(row.values)) record._setRaw(key, row.values[key]);
          })
        );
      }
    }
    // Whatever is left was deleted at the source, or has since been typed in
    for (const record of copied.values()) changes.push(record.prepareDestroyPermanently());
    if (changes.length > 0) await database.batch(changes);
  });
}
