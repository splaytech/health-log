import type { Database } from '@nozbe/watermelondb';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dataExport from '../../modules/data-export';
import { version } from '../../package.json';

export const EXPORT_FILE_NAME = 'healthlogzip.bak';

// Raise this when the layout of the exported files changes
const FORMAT_VERSION = 1;

const toJson = (value: unknown) => JSON.stringify(value, null, 2);

// One file per table with every column as stored, so new tables are included
// without changing anything here.
async function readTables(database: Database) {
  // Inside one reader, so nothing can change between tables
  return database.read(async () => {
    const tables: Record<string, Record<string, unknown>[]> = {};
    for (const { name, columnArray } of Object.values(database.schema.tables)) {
      const records = await database.get(name).query().fetch();
      tables[name] = records.map((record) => ({
        id: record.id,
        ...Object.fromEntries(
          columnArray.map((column) => [column.name, record._getRaw(column.name)])
        ),
      }));
    }
    return tables;
  });
}

async function readSettings() {
  const saved = await AsyncStorage.multiGet(await AsyncStorage.getAllKeys());
  return Object.fromEntries(
    saved.map(([key, text]) => {
      try {
        return [key, JSON.parse(text ?? 'null')];
      } catch {
        return [key, text]; // Saved as plain text, such as the theme
      }
    })
  );
}

// Returns false if the user backs out of choosing a location
export async function exportData(database: Database): Promise<boolean> {
  const tables = await readTables(database);
  const files: Record<string, string> = {
    'about.json': toJson({
      app: 'health-log',
      appVersion: version,
      formatVersion: FORMAT_VERSION,
      exportedAt: new Date().toISOString(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      notes: {
        times: 'timestamp, created_at and updated_at are milliseconds since 1 January 1970 UTC',
        blood_glucose: 'value is in mg/dL',
      },
      entries: Object.fromEntries(
        Object.entries(tables).map(([name, rows]) => [name, rows.length])
      ),
    }),
    'settings.json': toJson(await readSettings()),
  };
  for (const [name, rows] of Object.entries(tables)) files[`${name}.json`] = toJson(rows);
  return dataExport.saveZip(EXPORT_FILE_NAME, files);
}
