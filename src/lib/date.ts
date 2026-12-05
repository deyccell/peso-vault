/**
 * Local-calendar date helpers.
 *
 * The whole app works with `YYYY-MM-DD` strings that represent a *local* day.
 * Every function here constructs dates at local midnight (or noon) and never
 * touches `toISOString()`, so a Manila user's "today" is never off by one.
 */
import type { ISODate } from '@/types';

export const MONTHS = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
] as const;

export const MONTHS_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export const WEEKDAYS_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

/** Single-letter column headers for the calendar grid. */
export const WEEKDAYS_MINI = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

/** Sunday-first, matching the printed calendars most Filipino households use. */
export const WEEK_STARTS_ON = 0;

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/** Local `Date` -> local `YYYY-MM-DD`. */
export function toISODate(date: Date): ISODate {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Today as a local calendar day. */
export function todayISO(): ISODate {
  return toISODate(new Date());
}

/** Parses a valid `YYYY-MM-DD` at local midnight, or `null` if invalid. */
export function parseISODate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const match = ISO_PATTERN.exec(iso.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  // Reject rollovers like 2026-02-31.
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isValidISODate(iso: string | null | undefined): iso is ISODate {
  return parseISODate(iso) !== null;
}

/**
 * Local `Date` for a calendar day at a specific wall-clock time.
 * Used by the notification scheduler: 8:00 AM on the due day must be 8:00 AM
 * in the user's timezone, not 8:00 AM UTC.
 */
export function dateAtTime(iso: ISODate, hours: number, minutes = 0): Date | null {
  const base = parseISODate(iso);
  if (!base) return null;
  return new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate(),
    hours,
    minutes,
    0,
    0,
  );
}

export function addDaysISO(iso: ISODate, days: number): ISODate {
  const base = parseISODate(iso) ?? new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days, 12);
  return toISODate(next);
}

export function addMonths(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const shifted = new Date(year, month + delta, 1, 12);
  return { year: shifted.getFullYear(), month: shifted.getMonth() };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/**
 * Whole-day distance `to - from`, immune to DST because it compares UTC
 * representations of the two calendar days, not elapsed milliseconds.
 */
export function daysBetween(from: ISODate, to: ISODate): number {
  const a = parseISODate(from);
  const b = parseISODate(to);
  if (!a || !b) return 0;
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

/** Positive = due in the future, 0 = today, negative = overdue. */
export function daysUntil(iso: ISODate): number {
  return daysBetween(todayISO(), iso);
}

export function isToday(iso: ISODate): boolean {
  return iso === todayISO();
}

export function isSameISO(a: ISODate | null, b: ISODate | null): boolean {
  return !!a && !!b && a === b;
}

/** Strictly before today. */
export function isPastDate(iso: ISODate): boolean {
  return daysUntil(iso) < 0;
}

/** True only for days before today (today itself is not overdue). */
export function isOverdue(iso: ISODate): boolean {
  return daysUntil(iso) < 0;
}

export function isDueSoon(iso: ISODate, withinDays = 7): boolean {
  const diff = daysUntil(iso);
  return diff >= 0 && diff <= withinDays;
}

/**
 * Builds a fixed 6x7 month matrix (Sunday first) so the calendar never changes
 * height when you swipe between months. `null` cells are the padding days.
 */
export function buildMonthMatrix(year: number, month: number): (ISODate | null)[] {
  const first = new Date(year, month, 1, 12);
  const offset = (first.getDay() - WEEK_STARTS_ON + 7) % 7;
  const total = daysInMonth(year, month);
  const cells: (ISODate | null)[] = [];

  for (let i = 0; i < 42; i += 1) {
    const dayNumber = i - offset + 1;
    if (dayNumber < 1 || dayNumber > total) {
      cells.push(null);
    } else {
      cells.push(`${year}-${pad2(month + 1)}-${pad2(dayNumber)}`);
    }
  }
  return cells;
}

/** "DECEMBER 2026" */
export function formatMonthYear(year: number, month: number): string {
  return `${MONTHS[month] ?? ''} ${year}`;
}

/** "MON, DEC 8" */
export function formatDayLabel(iso: ISODate): string {
  const date = parseISODate(iso);
  if (!date) return '—';
  return `${WEEKDAYS_SHORT[date.getDay()]}, ${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/** "MONDAY, DECEMBER 8, 2026" */
export function formatFullDate(iso: ISODate): string {
  const date = parseISODate(iso);
  if (!date) return '—';
  return `${formatWeekdayLong(date)}, ${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** "DEC 8" — for compact rows. */
export function formatShortDate(iso: ISODate): string {
  const date = parseISODate(iso);
  if (!date) return '—';
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/** "08:00" style clock label for the notification preview. */
export function formatClock(hours: number, minutes: number): string {
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad2(minutes)} ${suffix}`;
}

/** The default alert time for a debt when the user never picked one. */
export const DEFAULT_REMINDER_TIME = '08:00';

/** The preset times offered by the reminder picker. */
export const REMINDER_PRESETS = ['07:00', '08:00', '12:00', '18:00', '20:00'] as const;

const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** `"HH:MM"` in 24-hour local time. */
export function isValidClock(value: string | null | undefined): value is string {
  return typeof value === 'string' && CLOCK_PATTERN.test(value);
}

export type ClockParts = { hours: number; minutes: number };

export function clockParts(clock: string): ClockParts | null {
  const match = CLOCK_PATTERN.exec(clock);
  if (!match) return null;
  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

/** `"18:30"` -> `"6:30 PM"` */
export function formatClockLabel(clock: string): string {
  const parts = clockParts(clock);
  if (!parts) return '--:--';
  return formatClock(parts.hours, parts.minutes);
}

/**
 * Moves a clock string by a number of minutes, wrapping around midnight.
 * Used by the ±30 minute stepper in the reminder field.
 */
export function shiftClock(clock: string, deltaMinutes: number): string {
  const parts = clockParts(clock) ?? { hours: 8, minutes: 0 };
  const total = (parts.hours * 60 + parts.minutes + deltaMinutes + 1440) % 1440;
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

function formatWeekdayLong(date: Date): string {
  const long = [
    'SUNDAY',
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
  ];
  return long[date.getDay()] ?? '';
}

/**
 * Human urgency label for a debt or a day agenda.
 * `paid` short-circuits so a settled debt never shows "12 DAYS LATE".
 */
export function dueLabel(iso: ISODate, paid = false): string {
  if (paid) return 'PAID';
  const diff = daysUntil(iso);
  if (diff === 0) return 'DUE TODAY';
  if (diff === 1) return 'DUE TOMORROW';
  if (diff > 1) return `DUE IN ${diff} DAYS`;
  if (diff === -1) return '1 DAY LATE';
  return `${Math.abs(diff)} DAYS LATE`;
}

export function sortByDate<T extends { date: ISODate }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
