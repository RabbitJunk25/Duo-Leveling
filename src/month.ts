import { addDays, weekStart } from './logic';
import { daysBetween } from './season';

/** The first letters of the days, from Monday. */
export const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** A month is written as 2026-12. */
export const monthOf = (day: string) => day.slice(0, 7);
export const shiftMonth = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number);
  const i = y * 12 + (m - 1) + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
};

/** The days of a month in whole weeks from Monday, with nothing in the places before and after it. */
export function monthGrid(month: string) {
  const first = `${month}-01`;
  const length = daysBetween(first, `${shiftMonth(month, 1)}-01`);
  const cells: (string | null)[] = [
    ...Array<null>(daysBetween(weekStart(first), first)).fill(null),
    ...Array.from({ length }, (_, i) => addDays(first, i)),
  ];
  while (cells.length % 7) cells.push(null);
  return { first, last: addDays(first, length - 1), length, cells };
}
