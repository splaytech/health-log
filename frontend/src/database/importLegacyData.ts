import type { Database, Model } from '@nozbe/watermelondb';

// Earlier versions kept these readings as JSON lists in AsyncStorage instead of
// the database. This moves them across, then removes each old list once every
// entry in it is safely stored.

interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
}

type Entry = Record<string, unknown>;

interface LegacySource {
  key: string;
  table: string;
  // Numbers and strings an entry must have, as [entry field, column]
  numbers: [string, string][];
  strings: [string, string][];
  // JSON lists, stored as text
  lists?: [string, string][];
}

const TIMESTAMP: [string, string] = ['timestamp', 'timestamp'];

const SOURCES: LegacySource[] = [
  {
    key: 'health_blood_glucose',
    table: 'blood_glucose',
    numbers: [TIMESTAMP, ['value', 'value']],
    strings: [['mealContext', 'meal_context']],
  },
  {
    key: 'health_heart_rate',
    table: 'heart_rate',
    numbers: [TIMESTAMP, ['bpm', 'bpm']],
    strings: [['context', 'context']],
  },
  { key: 'health_stress', table: 'stress', numbers: [TIMESTAMP, ['level', 'level']], strings: [] },
  {
    key: 'health_blood_oxygen',
    table: 'blood_oxygen',
    numbers: [TIMESTAMP, ['spo2', 'spo2']],
    strings: [],
  },
  { key: 'health_mood', table: 'mood', numbers: [TIMESTAMP], strings: [['mood', 'mood']] },
  {
    key: 'health_activity',
    table: 'activity',
    numbers: [
      ['steps', 'steps'],
      ['activeMinutes', 'active_minutes'],
      ['caloriesBurned', 'calories_burned'],
      ['distance', 'distance'],
      ['floorsClimbed', 'floors_climbed'],
    ],
    strings: [['date', 'date']],
    lists: [
      ['hourlySteps', 'hourly_steps'],
      ['hourlyActiveMinutes', 'hourly_active_minutes'],
    ],
  },
];

function toColumns(source: LegacySource, entry: Entry): Entry | null {
  if (!entry || typeof entry !== 'object') return null;
  const columns: Entry = {};
  for (const [field, column] of source.numbers) {
    if (typeof entry[field] !== 'number' || !Number.isFinite(entry[field])) return null;
    columns[column] = entry[field];
  }
  for (const [field, column] of source.strings) {
    if (typeof entry[field] !== 'string') return null;
    columns[column] = entry[field];
  }
  for (const [field, column] of source.lists ?? []) {
    columns[column] = JSON.stringify(entry[field] ?? []);
  }
  if (source.table !== 'activity') {
    columns.note = typeof entry.note === 'string' ? entry.note : null;
  }
  return columns;
}

async function importSource(database: Database, storage: KeyValueStorage, source: LegacySource) {
  const stored = await storage.getItem(source.key);
  if (stored === null) return;

  const entries: unknown = JSON.parse(stored);
  if (!Array.isArray(entries)) throw new Error('Expected a list of entries');

  const collection = database.get<Model>(source.table);
  let skipped = 0;

  await database.write(async () => {
    const existing = new Set(await collection.query().fetchIds());
    const existingDates =
      source.table === 'activity'
        ? new Set((await collection.query().fetch()).map((r) => (r._raw as any).date))
        : new Set();

    const records: Model[] = [];
    entries.forEach((entry: Entry, index) => {
      const columns = toColumns(source, entry);
      if (!columns) {
        skipped += 1;
        return;
      }
      // A repeatable id means an interrupted import can safely run again. Old
      // ids were creation times, so the position keeps same-moment entries apart.
      const id = `legacy_${source.table}_${index}_${entry.id ?? entry.date}`;
      if (existing.has(id)) return;
      if (existingDates.has(columns.date)) {
        // That day was already logged in the database; keep the old copy too.
        skipped += 1;
        return;
      }
      records.push(
        collection.prepareCreate((record) => {
          Object.assign(record._raw, columns, { id });
        })
      );
    });
    await database.batch(records);
  });

  if (skipped > 0) {
    // Leave the old list in place so nothing is thrown away.
    console.warn(`${source.key}: ${skipped} entries were not imported`);
    return;
  }
  await storage.removeItem(source.key);
}

export async function importLegacyData(database: Database, storage: KeyValueStorage) {
  for (const source of SOURCES) {
    try {
      await importSource(database, storage, source);
    } catch (error) {
      // The old list is untouched, so the next launch tries again.
      console.error(`Could not import ${source.key}:`, error);
    }
  }
  // Settings for the old server connection
  await storage.removeItem('api_url');
  await storage.removeItem('onboarding_complete');
}
