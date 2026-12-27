import type { TableSchemaSpec } from '@nozbe/watermelondb/Schema';

const timestamps = [
  { name: 'created_at', type: 'number' as const },
  { name: 'updated_at', type: 'number' as const },
];

const reading = (
  name: string,
  columns: TableSchemaSpec['columns'] & unknown[]
): TableSchemaSpec => ({
  name,
  columns: [
    { name: 'timestamp', type: 'number', isIndexed: true },
    ...columns,
    { name: 'note', type: 'string', isOptional: true },
    ...timestamps,
  ],
});

// Tables added in schema version 2. They are used both by the schema (new
// installs) and by the migration (upgrades). Once version 2 has shipped, do not
// edit these: add a new migration instead.
export const V2_TABLES: TableSchemaSpec[] = [
  reading('blood_glucose', [
    { name: 'value', type: 'number' },
    { name: 'meal_context', type: 'string' },
  ]),
  reading('heart_rate', [
    { name: 'bpm', type: 'number' },
    { name: 'context', type: 'string' },
  ]),
  reading('stress', [{ name: 'level', type: 'number' }]),
  reading('blood_oxygen', [{ name: 'spo2', type: 'number' }]),
  reading('mood', [{ name: 'mood', type: 'string' }]),
  {
    name: 'activity',
    columns: [
      { name: 'date', type: 'string', isIndexed: true },
      { name: 'steps', type: 'number' },
      { name: 'active_minutes', type: 'number' },
      { name: 'calories_burned', type: 'number' },
      { name: 'distance', type: 'number' },
      { name: 'floors_climbed', type: 'number' },
      { name: 'hourly_steps', type: 'string' },
      { name: 'hourly_active_minutes', type: 'string' },
      ...timestamps,
    ],
  },
];
