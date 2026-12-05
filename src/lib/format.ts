/**
 * Money formatting for the Philippine peso.
 *
 * We format by hand instead of `Intl.NumberFormat` on purpose:
 * - Hermes' ICU data varies by build, so `style: 'currency'` can render
 *   `₱1,234.50` on one device and `PHP 1,234.50` on another.
 * - The neo-brutalist hero card needs a stable glyph and fixed decimals so the
 *   number never reflows while the user types.
 */
import type { Peso } from '@/types';

const PESO_SIGN = '\u20B1'; // ₱
const GROUPING = /\B(?=(\d{3})+(?!\d))/g;

export type PesoFormatOptions = {
  /** 2 = show centavos (default), 0 = whole pesos only. */
  decimals?: 0 | 2;
  /** 'negative' (default) only signs negatives, 'always' signs positives too. */
  sign?: 'negative' | 'always' | 'never';
};

/** Clamp NaN/Infinity to 0 so a bad parse can never print "₱NaN" in the UI. */
function safeNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function groupDigits(value: number): string {
  return String(value).replace(GROUPING, ',');
}

/**
 * `formatPeso(1234.5)` -> `₱1,234.50`
 * `formatPeso(-450)`   -> `-₱450.00`
 * `formatPeso(450, { sign: 'always' })` -> `+₱450.00`
 */
export function formatPeso(value: Peso, options: PesoFormatOptions = {}): string {
  const { decimals = 2, sign = 'negative' } = options;
  const amount = safeNumber(value);
  const negative = amount < 0;
  const abs = Math.abs(amount);

  const fixed = abs.toFixed(2);
  const [wholeRaw, centsRaw] = fixed.split('.');
  const whole = groupDigits(Number(wholeRaw));
  const body =
    decimals === 0 ? `${PESO_SIGN}${whole}` : `${PESO_SIGN}${whole}.${centsRaw ?? '00'}`;

  if (negative && sign !== 'never') return `-${body}`;
  if (!negative && sign === 'always') return `+${body}`;
  return body;
}

/** Whole-peso variant for tight spaces (chips, calendar badges). */
export function formatPesoShort(value: Peso): string {
  return formatPeso(value, { decimals: 0 });
}

/**
 * Plain editable number for a `<TextInput>`: no symbol, no separators.
 * `toAmountInput(1234.5)` -> `"1234.50"`, `toAmountInput(150)` -> `"150"`,
 * `toAmountInput(0)` -> `""` so the field looks empty, not "0".
 */
export function toAmountInput(value: Peso): string {
  const amount = safeNumber(value);
  if (amount === 0) return '';
  const fixed = amount.toFixed(2);
  return fixed.endsWith('.00') ? fixed.slice(0, -3) : fixed;
}

/** `0.456` -> `"46%"`, used by the wallpaper overlay slider. */
export function formatPercent(fraction: number): string {
  const clamped = Math.min(1, Math.max(0, safeNumber(fraction)));
  return `${Math.round(clamped * 100)}%`;
}

/** `1` -> `"1 ITEM"`, `3` -> `"3 ITEMS"`. */
export function pluralize(count: number, singular: string, plural?: string): string {
  const word = count === 1 ? singular : (plural ?? `${singular}S`);
  return `${count} ${word}`;
}

/** Signed delta for the "vs. last month" style rows. */
export function formatDelta(value: Peso): string {
  if (value === 0) return formatPeso(0);
  return formatPeso(value, { sign: 'always' });
}

/**
 * Rounds to whole centavos. Use this on EVERY derived money value so that
 * `startingBalance - expenses - debts` never shows `₱0.30000000000000004`.
 */
export function roundPeso(value: number): number {
  const amount = safeNumber(value);
  return Math.round(amount * 100) / 100;
}
