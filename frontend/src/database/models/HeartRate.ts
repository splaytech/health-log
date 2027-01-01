import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class HeartRate extends Model {
  static table = 'heart_rate';

  @field('timestamp') timestamp!: number;
  @field('bpm') bpm!: number;
  @field('context') context!: 'resting' | 'active' | 'exercise' | 'sleep' | 'hourly average';
  @field('note') note?: string;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}
