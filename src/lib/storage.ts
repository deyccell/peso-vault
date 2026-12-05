/**
 * Offline persistence.
 *
 * Two rules that keep this app from corrupting itself:
 * 1. Nothing written to disk is trusted on read. A partially-written record, an
 *    old app version, or a hand-edited JSON file all get sanitized field by field.
 * 2. `loadState` never throws to the UI. A broken file means "fresh install",
 *    not a white screen the user can't recover from.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_QUICK_CHIPS,
  DEFAULT_SETTINGS,
  getPalette,
  MAX_OVERLAY,
  MIN_OVERLAY,
  STATE_VERSION,
} from '@/constants/palettes';
import { isValidClock, isValidISODate, todayISO } from '@/lib/date';
import { clamp } from '@/lib/validation';
import type {
  Debt,
  DebtDirection,
  Expense,
  ISODate,
  PersistedState,
  QuickChip,
  RadiusToken,
  Settings,
  ShadowToken,
  Task,
} from '@/types';

export const STORAGE_KEY = '@peso-vault/state/v1';

export function createInitialState(): PersistedState {
  return {
    version: STATE_VERSION,
    startingBalance: 0,
    expenses: [],
    debts: [],
    tasks: [],
    quickChips: DEFAULT_QUICK_CHIPS,
    settings: DEFAULT_SETTINGS,
  };
}

type Unknown = Record<string, unknown>;

function asRecord(value: unknown): Unknown | null {
  return typeof value === 'object' && value !== null ? (value as Unknown) : null;
}

function asNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/**
 * Validates a debt direction, defaulting to 'owe' for legacy records.
 */
function asDirection(value: unknown): DebtDirection {
  const text = asString(value);
  return text === 'owed' ? 'owed' : 'owe';
}

function asISODate(value: unknown): ISODate {
  const text = asString(value);
  return isValidISODate(text) ? text : todayISO();
}

function asId(value: unknown, prefix: string, index: number): string {
  const text = asString(value);
  return text.length > 0 ? text : `${prefix}_restored_${index}`;
}

function asRadius(value: unknown): RadiusToken {
  return value === 0 || value === 8 || value === 20 ? value : DEFAULT_SETTINGS.radius;
}

function asShadow(value: unknown): ShadowToken {
  return value === 2 || value === 4 || value === 6 ? value : DEFAULT_SETTINGS.shadow;
}

function asNotifications(value: unknown): Debt['notifications'] {
  if (typeof value === 'string') {
    // Legacy shape: a bare reminder id.
    return { reminderId: value || null, dueDayId: null, dueDayFollowUpId: null };
  }
  const record = asRecord(value);
  const reminderId = asString(record?.reminderId);
  const dueDayId = asString(record?.dueDayId);
  const dueDayFollowUpId = asString(record?.dueDayFollowUpId);
  return {
    reminderId: reminderId || null,
    dueDayId: dueDayId || null,
    dueDayFollowUpId: dueDayFollowUpId || null,
  };
}

/**
 * Reminder time migration.
 *
 * `undefined` means the field never existed (legacy debt → keep the 8:00 AM
 * default), `null` means the user explicitly switched the alarm off, and a
 * valid `HH:MM` string is kept. Anything else degrades to "off".
 */
function asReminderTime(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const text = asString(value);
  return isValidClock(text) ? text : null;
}

function asNotificationId(value: unknown): string | null {
  const text = asString(value);
  return text.length > 0 ? text : null;
}

export function normalizeExpense(value: unknown, index: number): Expense | null {
  const record = asRecord(value);
  if (!record) return null;
  const amount = asNumber(record.amount);
  if (amount <= 0) return null;

  const name = asString(record.name).trim();
  if (!name) return null;

  const chipId = asString(record.chipId);
  return {
    id: asId(record.id, 'exp', index),
    name,
    amount,
    date: asISODate(record.date),
    createdAt: asNumber(record.createdAt, Date.now()),
    ...(chipId ? { chipId } : {}),
  };
}

export function normalizeDebt(value: unknown, index: number): Debt | null {
  const record = asRecord(value);
  if (!record) return null;
  const amount = asNumber(record.amount);
  if (amount <= 0) return null;

  const person = asString(record.person).trim();
  if (!person) return null;

  const note = asString(record.note).trim();
  const reminderTime = asReminderTime(record.reminderTime);
  const direction = asDirection(record.direction);
  const repeatMonthly = asBoolean(record.repeatMonthly, false);
  return {
    id: asId(record.id, 'debt', index),
    person,
    amount,
    dueDate: asISODate(record.dueDate),
    paid: asBoolean(record.paid, false),
    direction,
    createdAt: asNumber(record.createdAt, Date.now()),
    ...(reminderTime !== undefined ? { reminderTime } : {}),
    ...(repeatMonthly ? { repeatMonthly } : {}),
    notifications: asNotifications(record.notifications),
    ...(note ? { note } : {}),
  };
}

export function normalizeTask(value: unknown, index: number): Task | null {
  const record = asRecord(value);
  if (!record) return null;
  const title = asString(record.title).trim();
  if (!title) return null;
  return {
    id: asId(record.id, 'task', index),
    title,
    date: asISODate(record.date),
    done: asBoolean(record.done, false),
    createdAt: asNumber(record.createdAt, Date.now()),
    reminderTime: asReminderTime(record.reminderTime) ?? null,
    notificationId: asNotificationId(record.notificationId),
    ...(asBoolean(record.repeatMonthly, false) ? { repeatMonthly: true } : {}),
  };
}

export function normalizeChip(value: unknown, index: number): QuickChip | null {
  const record = asRecord(value);
  if (!record) return null;
  const label = asString(record.label).trim().toUpperCase();
  if (!label) return null;
  const amount = asNumber(record.amount, 0);
  return {
    id: asId(record.id, 'chip', index),
    label,
    amount: amount > 0 ? amount : null,
  };
}

export function normalizeSettings(value: unknown): Settings {
  const record = asRecord(value) ?? {};
  const imageUri = asString(record.calendarImageUri);
  const customColorsRecord = asRecord(record.customColors);
  return {
    paletteId: getPalette(asString(record.paletteId) || undefined).id,
    radius: asRadius(record.radius),
    shadow: asShadow(record.shadow),
    calendarImageUri: imageUri || null,
    calendarOverlay: clamp(
      asNumber(record.calendarOverlay, DEFAULT_SETTINGS.calendarOverlay),
      MIN_OVERLAY,
      MAX_OVERLAY,
    ),
    hapticsEnabled: asBoolean(record.hapticsEnabled, DEFAULT_SETTINGS.hapticsEnabled),
    notificationsEnabled: asBoolean(
      record.notificationsEnabled,
      DEFAULT_SETTINGS.notificationsEnabled,
    ),
    ...(customColorsRecord && {
      customColors: {
        bg: asString(customColorsRecord.bg) || '#F4F4F0',
        card: asString(customColorsRecord.card) || '#FFFFFF',
        primary: asString(customColorsRecord.primary) || '#FFD60A',
        alt: asString(customColorsRecord.alt) || '#3A86FF',
      },
    }),
  };
}

function normalizeList<T>(
  value: unknown,
  normalizer: (item: unknown, index: number) => T | null,
): T[] {
  if (!Array.isArray(value)) return [];
  const result: T[] = [];
  value.forEach((item, index) => {
    const normalized = normalizer(item, index);
    if (normalized) result.push(normalized);
  });
  return result;
}

/**
 * Turns any parsed JSON into a valid `PersistedState`.
 * Exported so the migration path can be exercised without touching disk.
 */
export function migrate(raw: unknown): PersistedState {
  const record = asRecord(raw);
  if (!record) return createInitialState();

  const startingBalance = asNumber(record.startingBalance, 0);

  return {
    version: STATE_VERSION,
    startingBalance: startingBalance > 0 ? startingBalance : 0,
    expenses: normalizeList(record.expenses, normalizeExpense),
    debts: normalizeList(record.debts, normalizeDebt),
    tasks: normalizeList(record.tasks, normalizeTask),
    // An empty array is a legitimate user choice ("no chips"), so only fall
    // back to defaults when the field is missing entirely.
    quickChips: Array.isArray(record.quickChips)
      ? normalizeList(record.quickChips, normalizeChip)
      : DEFAULT_QUICK_CHIPS,
    settings: normalizeSettings(record.settings),
  };
}

export async function loadState(): Promise<PersistedState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed: unknown = JSON.parse(raw);
    return migrate(parsed);
  } catch (error) {
    console.warn('[peso-vault] Could not read saved data. Starting fresh.', error);
    return createInitialState();
  }
}

/** Resolves `false` instead of throwing so a full disk never breaks the UI. */
export async function saveState(state: PersistedState): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.warn('[peso-vault] Could not save data.', error);
    return false;
  }
}

export async function clearState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('[peso-vault] Could not clear saved data.', error);
  }
}
