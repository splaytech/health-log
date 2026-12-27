import { createTable, schemaMigrations } from '@nozbe/watermelondb/Schema/migrations';
import { V2_TABLES } from './tables';

export const migrations = schemaMigrations({
  migrations: [
    {
      // Databases created at version 1 keep two unused columns, `synced` and
      // `server_id`, on blood_pressure, food and water. They belonged to the old
      // server sync; do not reuse those names for new columns.
      toVersion: 2,
      steps: V2_TABLES.map(createTable),
    },
  ],
});
