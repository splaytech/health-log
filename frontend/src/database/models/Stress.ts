import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Stress extends Model {
  static table = 'stress';

  @field('timestamp') timestamp!: number;
  @field('level') level!: number;
  @field('note') note?: string;
  @readonly @date('created_at') createdAt!: Date;
  @readonly @date('updated_at') updatedAt!: Date;
}
