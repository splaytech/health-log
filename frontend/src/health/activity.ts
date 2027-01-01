export interface ActivityData {
  date: string; // YYYY-MM-DD
  steps: number;
  activeMinutes: number;
  caloriesBurned: number;
  distance: number; // km
  floorsClimbed: number;
  hourlySteps: number[]; // 24 entries for each hour
  hourlyActiveMinutes: number[]; // 24 entries for each hour
}

export interface DayActivity extends ActivityData {
  hasManual: boolean; // Something was typed in for this day
  hasSynced: boolean; // Something came from Health Connect
}

export type ActivityField = 'steps' | 'activeMinutes' | 'caloriesBurned';

// Records copied from Health Connect have IDs that start with this
export const SYNCED_PREFIX = 'hc-';
export const isSynced = (id: string) => id.startsWith(SYNCED_PREFIX);

export const emptyDay = (date: string): ActivityData => ({
  date,
  steps: 0,
  activeMinutes: 0,
  caloriesBurned: 0,
  distance: 0,
  floorsClimbed: 0,
  hourlySteps: Array(24).fill(0),
  hourlyActiveMinutes: Array(24).fill(0),
});

// A day can have one typed record and one from Health Connect. They usually
// describe the same walking, so use the larger number and never add them up.
export function mergeActivity(records: (ActivityData & { id: string })[]): DayActivity[] {
  const days = new Map<string, DayActivity>();
  for (const { id, ...record } of records) {
    const synced = isSynced(id);
    const day = days.get(record.date);
    if (!day) {
      days.set(record.date, { ...record, hasManual: !synced, hasSynced: synced });
      continue;
    }
    const larger = record.steps > day.steps ? record : day;
    days.set(record.date, {
      date: record.date,
      steps: larger.steps,
      hourlySteps: larger.hourlySteps,
      activeMinutes: Math.max(day.activeMinutes, record.activeMinutes),
      caloriesBurned: Math.max(day.caloriesBurned, record.caloriesBurned),
      distance: Math.max(day.distance, record.distance),
      floorsClimbed: Math.max(day.floorsClimbed, record.floorsClimbed),
      hourlyActiveMinutes: day.hourlyActiveMinutes,
      hasManual: day.hasManual || !synced,
      hasSynced: day.hasSynced || synced,
    });
  }
  return [...days.values()];
}
