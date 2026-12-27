import { Model } from '@nozbe/watermelondb';
import { field, date, json, readonly } from '@nozbe/watermelondb/decorators';

// Hourly totals are stored as a JSON array with one entry per hour of the day.
const sanitizeHours = (raw: unknown): number[] =>
  Array.from({ length: 24 }, (_, hour) => {
    const value = Array.isArray(raw) ? Number(raw[hour]) : 0;
    return Number.isFinite(value) ? value : 0;
  });

export default class Activity extends Model {
  static table = 'activity';

  @field('date') date!: string; // YYYY-MM-DD, one record per day
  @field('steps') steps!: number;
  @field('active_minutes') activeMinutes!: number;
  @field('calories_burned') caloriesBurned!: number;
  @field('distance') distance!: number; // km
  @field('floors_climbed') floorsClimbed!: number;
  @json('hourly_steps', sanitizeHours) hourlySteps!: number[];
  @json('hourly_active_minutes', sanitizeHours) hourlyActiveMinutes!: number[];
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}
