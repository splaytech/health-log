import { format, parseISO } from 'date-fns';

// Days are identified as YYYY-MM-DD in the phone's own time zone. Avoid
// toISOString() and new Date('YYYY-MM-DD') for this: both use UTC, which can be
// a different day.
export const toDateKey = (date: Date): string => format(date, 'yyyy-MM-dd');

export const fromDateKey = (dateKey: string): Date => parseISO(dateKey);

// Splits entries that are already sorted by time into one section per day.
export function groupByDay<T extends { timestamp: number }>(entries: T[]) {
  const sections: { key: string; date: Date; data: T[] }[] = [];
  for (const entry of entries) {
    const key = toDateKey(new Date(entry.timestamp));
    const current = sections[sections.length - 1];
    if (current?.key === key) {
      current.data.push(entry);
    } else {
      sections.push({ key, date: fromDateKey(key), data: [entry] });
    }
  }
  return sections;
}
