import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class BloodOxygen extends Model {
  static table = 'blood_oxygen';

  @field('timestamp') timestamp!: number;
  @field('spo2') spo2!: number;
  @field('note') note?: string;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}
