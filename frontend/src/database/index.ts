import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { schema } from './schema';
import { modelClasses } from './models';

const adapter = new SQLiteAdapter({
  schema,
  dbName: 'health_log',
  onSetUpError: (error) => console.error('Database setup failed:', error),
});

export const database = new Database({ adapter, modelClasses });
