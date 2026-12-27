import type { Database, Model } from '@nozbe/watermelondb';
import type { UserPreferences } from '../context/UserPreferencesContext';

// A backup is one JSON file holding every row of every table, plus preferences.
// Raise the version when an older app could no longer read the file correctly.
const FORMAT_VERSION = 1;

type Value = string | number | boolean | null;
type Row = { id: string } & Record<string, Value>;
type BackupPreferences = Partial<
  Pick<UserPreferences, 'healthGoals' | 'activityGoals' | 'glucoseUnit'>
>;

export interface Backup {
  app: 'health-log';
  formatVersion: number;
  createdAt: number;
  tables: Record<string, Row[]>;
  preferences: BackupPreferences;
}

// Message is safe to show to the user
export class BackupError extends Error {}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const columnsOf = (database: Database, table: string) => database.schema.tables[table].columnArray;

export const tableNames = (database: Database) => Object.keys(database.schema.tables);

const rawValue = (record: Model, column: string) => record._getRaw(column) as Value;

export const countEntries = (backup: Backup) =>
  Object.values(backup.tables).reduce((sum, rows) => sum + rows.length, 0);

export async function createBackup(
  database: Database,
  { healthGoals, activityGoals, glucoseUnit }: UserPreferences
): Promise<Backup> {
  // Inside one reader, so nothing can change between tables
  const tables = await database.read(async () => {
    const result: Backup['tables'] = {};
    for (const table of tableNames(database)) {
      const records = await database.get(table).query().fetch();
      result[table] = records.map((record) => {
        const row: Row = { id: record.id };
        columnsOf(database, table).forEach(({ name }) => {
          row[name] = rawValue(record, name);
        });
        return row;
      });
    }
    return result;
  });
  return {
    app: 'health-log',
    formatVersion: FORMAT_VERSION,
    createdAt: Date.now(),
    tables,
    preferences: { healthGoals, activityGoals, glucoseUnit },
  };
}

function readPreferences(raw: unknown): BackupPreferences {
  if (!isObject(raw)) return {};
  const preferences: BackupPreferences = {};
  if (Array.isArray(raw.healthGoals) && raw.healthGoals.every((goal) => typeof goal === 'string')) {
    preferences.healthGoals = raw.healthGoals as UserPreferences['healthGoals'];
  }
  const goals = raw.activityGoals;
  const goalNames = ['dailySteps', 'dailyActiveMinutes', 'dailyCalories', 'dailyWaterMl'];
  if (isObject(goals) && goalNames.every((name) => Number(goals[name]) > 0)) {
    preferences.activityGoals = Object.fromEntries(
      goalNames.map((name) => [name, Number(goals[name])])
    ) as unknown as UserPreferences['activityGoals'];
  }
  if (raw.glucoseUnit === 'mg/dL' || raw.glucoseUnit === 'mmol/L') {
    preferences.glucoseUnit = raw.glucoseUnit;
  }
  return preferences;
}

// Checks the whole file before anything is restored, so a damaged file changes nothing.
export function parseBackup(text: string, database: Database): Backup {
  const damaged = new BackupError('This backup file is damaged and cannot be restored.');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw damaged;
  }
  if (!isObject(raw) || raw.app !== 'health-log' || typeof raw.formatVersion !== 'number') {
    throw new BackupError('This is not a Health Log backup.');
  }
  if (raw.formatVersion > FORMAT_VERSION) {
    throw new BackupError('This backup was made by a newer version of Health Log. Update the app first.');
  }
  if (!isObject(raw.tables) || typeof raw.createdAt !== 'number') throw damaged;

  const tables: Backup['tables'] = {};
  for (const table of tableNames(database)) {
    const rows = raw.tables[table] ?? [];
    if (!Array.isArray(rows)) throw damaged;
    const ids = new Set<string>();
    tables[table] = rows.map((source) => {
      if (!isObject(source) || typeof source.id !== 'string') throw damaged;
      if (!/^[\w-]{1,64}$/.test(source.id) || ids.has(source.id)) throw damaged;
      ids.add(source.id);
      const row: Row = { id: source.id };
      for (const { name, type, isOptional } of columnsOf(database, table)) {
        const value = source[name] ?? null;
        const valid =
          value === null
            ? isOptional
            : typeof value === type && (type !== 'number' || Number.isFinite(value));
        if (!valid) throw damaged;
        row[name] = value as Value;
      }
      return row;
    });
  }
  return {
    app: 'health-log',
    formatVersion: raw.formatVersion,
    createdAt: raw.createdAt,
    tables,
    preferences: readPreferences(raw.preferences),
  };
}

// Adds what is missing and never deletes anything, so restoring twice is harmless.
// Where the phone and the backup both have an entry, the most recently changed wins.
export async function restoreBackup(database: Database, backup: Backup): Promise<number> {
  return database.write(async () => {
    const changes: Model[] = [];
    for (const [table, rows] of Object.entries(backup.tables)) {
      const collection = database.get(table);
      const existing = await collection.query().fetch();
      const byId = new Map(existing.map((record) => [record.id, record]));
      // There is one activity record per day, whatever its id
      const byDate =
        table === 'activity'
          ? new Map(existing.map((record) => [rawValue(record, 'date'), record]))
          : undefined;

      for (const row of rows) {
        const current = byDate?.get(row.date) ?? byId.get(row.id);
        if (!current) {
          changes.push(collection.prepareCreateFromDirtyRaw(row));
        } else if (Number(row.updated_at) > Number(rawValue(current, 'updated_at'))) {
          changes.push(
            current.prepareUpdate((record) => {
              columnsOf(database, table).forEach(({ name }) => record._setRaw(name, row[name]));
            })
          );
        }
      }
    }
    await database.batch(changes);
    return changes.length;
  });
}
