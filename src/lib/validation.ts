/**
 * Input parsing shared by every composer form.
 *
 * Every parser returns a discriminated result instead of throwing, so a form can
 * show an inline error without a try/catch around the render path.
 */
import type { ISODate } from '@/types';
import { isValidISODate } from '@/lib/date';

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export const MAX_AMOUNT = 99_999_999.99;
export const MAX_NAME_LENGTH = 48;
export const MAX_TASK_LENGTH = 80;

function fail<T>(error: string): ParseResult<T> {
  return { ok: false, error };
}

function ok<T>(value: T): ParseResult<T> {
  return { ok: true, value };
}

/**
 * Parses a peso amount typed by a human.
 *
 * Accepts `1500`, `1,500`, `₱1,500.50`, ` 1500.5 `. Rejects negatives, zero,
 * three decimals, and anything that would overflow the layout.
 */
export function parseAmountInput(raw: string): ParseResult<number> {
  // Strip the peso sign, separators and any whitespace the keyboard inserts.
  const cleaned = raw.replace(/[\s\u20B1,]/g, '');

  if (!cleaned) return fail('ENTER AN AMOUNT');
  if (!/^\d*(\.\d{0,2})?$/.test(cleaned)) return fail('NUMBERS ONLY · 2 DECIMALS MAX');

  const value = Number(cleaned);
  if (!Number.isFinite(value)) return fail('ENTER A VALID NUMBER');
  if (value <= 0) return fail('AMOUNT MUST BE ABOVE ₱0');
  if (value > MAX_AMOUNT) return fail('AMOUNT IS TOO LARGE');

  // Normalize float noise: 0.1 + 0.2 must never leak into pesos.
  return ok(Math.round(value * 100) / 100);
}

/** Trims and collapses runs of whitespace so "  Jollibee   " stores "Jollibee". */
export function normalizeText(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

function parseText(
  raw: string,
  { max, emptyMessage, tooLongMessage }: { max: number; emptyMessage: string; tooLongMessage: string },
): ParseResult<string> {
  const value = normalizeText(raw);
  if (!value) return fail(emptyMessage);
  if (value.length > max) return fail(tooLongMessage);
  return ok(value);
}

/** Expense item name / debt person name. */
export function parseName(raw: string): ParseResult<string> {
  return parseText(raw, {
    max: MAX_NAME_LENGTH,
    emptyMessage: 'NAME IS REQUIRED',
    tooLongMessage: `KEEP IT UNDER ${MAX_NAME_LENGTH} CHARACTERS`,
  });
}

/** To-do title. */
export function parseTaskTitle(raw: string): ParseResult<string> {
  return parseText(raw, {
    max: MAX_TASK_LENGTH,
    emptyMessage: 'TASK IS REQUIRED',
    tooLongMessage: `KEEP IT UNDER ${MAX_TASK_LENGTH} CHARACTERS`,
  });
}

/** Quick-chip label, e.g. "FOOD". Stored uppercase for the sticker look. */
export function parseChipLabel(raw: string): ParseResult<string> {
  const value = normalizeText(raw).toUpperCase();
  if (!value) return fail('LABEL IS REQUIRED');
  if (value.length > 12) return fail('12 CHARACTERS MAX');
  if (!/^[A-Z0-9 .+-]+$/.test(value)) return fail('LETTERS AND NUMBERS ONLY');
  return ok(value);
}

/** Optional chip amount: blank is allowed and means "no preset". */
export function parseOptionalAmount(raw: string): ParseResult<number | null> {
  if (!normalizeText(raw)) return ok(null);
  return parseAmountInput(raw);
}

/**
 * Guards a date coming from a native picker or a draft restore.
 * Never trust `YYYY-MM-DD` straight off the wire — Feb 31 must be rejected.
 */
export function parseDate(iso: string | null | undefined): ParseResult<ISODate> {
  if (!isValidISODate(iso)) return fail('PICK A VALID DATE');
  return ok(iso);
}

/** Clamp used by the overlay slider and persisted settings. */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
