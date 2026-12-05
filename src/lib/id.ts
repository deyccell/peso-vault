/**
 * Local-only IDs. No UUID native module, no network, works in airplane mode.
 *
 * Format: `exp_<base36 time><counter><random>` — readable while debugging and
 * unique enough for a single-device offline app (collision chance is ~1 in
 * 36^6 per millisecond per counter tick).
 */

export type IdPrefix = 'exp' | 'debt' | 'task' | 'chip';

let counter = 0;

export function createId(prefix: IdPrefix): string {
  counter = (counter + 1) % 1_000_000;
  const time = Date.now().toString(36);
  const tick = counter.toString(36);
  const random = Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  return `${prefix}_${time}${tick}${random}`;
}
