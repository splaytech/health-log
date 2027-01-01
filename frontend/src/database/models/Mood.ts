import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Mood extends Model {
  static table = 'mood';

  @field('timestamp') timestamp!: number;
  @field('mood') mood!: 'happy' | 'fine' | 'neutral' | 'sad' | 'stressed';
  @field('note') note?: string;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}
