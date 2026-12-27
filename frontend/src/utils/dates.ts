import { format, parseISO } from 'date-fns';

// Days are identified as YYYY-MM-DD in the phone's own time zone. Avoid
// toISOString() and new Date('YYYY-MM-DD') for this: both use UTC, which can be
// a different day.
export const toDateKey = (date: Date): string => format(date, 'yyyy-MM-dd');

export const fromDateKey = (dateKey: string): Date => parseISO(dateKey);
