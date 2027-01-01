import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class BloodGlucose extends Model {
  static table = 'blood_glucose';

  @field('timestamp') timestamp!: number;
  @field('value') value!: number;
  @field('meal_context') mealContext!: 'fasting' | 'before_meal' | 'after_meal' | 'bedtime' | 'general';
  @field('note') note?: string;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}
