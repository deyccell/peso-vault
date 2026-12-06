import type {
  Palette,
  PaletteId,
  QuickChip,
  RadiusToken,
  Settings,
  ShadowToken,
} from '@/types';

/**
 * The one and only ink. Every border, hard shadow and body text uses it.
 * Keeping it a single constant is what makes the whole app feel printed.
 */
export const INK = '#111111';

/** Neo-brutalist borders are never 1px. */
export const BORDER_WIDTH = 3;

/** Bumped only when `PersistedState` shape changes. */
export const STATE_VERSION = 1;

/** Upper bound for the quick-add strip. The UI stays two rows tall. */
export const MAX_QUICK_CHIPS = 12;

export const PALETTES: Record<Exclude<PaletteId, 'custom'>, Palette> = {
  'retro-cream': {
    id: 'retro-cream',
    name: 'Retro Cream',
    tagline: 'Newsprint ledger',
    bg: '#F1E4C8',
    surface: '#FFF8E7',
    inset: '#E8D8B4',
    ink: INK,
    accent: '#FF5C00',
    accentInk: INK,
    alt: '#2F6BFF',
    altInk: '#FFFFFF',
    highlight: '#FFD84D',
    highlightInk: INK,
    success: '#2FBF71',
    danger: '#E63946',
    swatch: ['#FF5C00', '#FFD84D', '#2F6BFF'],
  },
  'cyber-pop': {
    id: 'cyber-pop',
    name: 'Cyber Pop',
    tagline: 'Arcade receipt',
    bg: '#9FE8FF',
    surface: '#EAFBFF',
    inset: '#7FD2EE',
    ink: INK,
    accent: '#FF2E88',
    accentInk: INK,
    alt: '#7C4DFF',
    altInk: '#FFFFFF',
    highlight: '#FFE600',
    highlightInk: INK,
    success: '#00C46A',
    danger: '#FF3B30',
    swatch: ['#FF2E88', '#FFE600', '#7C4DFF'],
  },
  'mint-acid': {
    id: 'mint-acid',
    name: 'Mint Acid',
    tagline: 'Toxic positivity',
    bg: '#C8FFAE',
    surface: '#EFFFDD',
    inset: '#A8E88C',
    ink: INK,
    accent: '#00E58C',
    accentInk: INK,
    alt: '#A8FF00',
    altInk: INK,
    highlight: '#FFE94A',
    highlightInk: INK,
    success: '#00A85A',
    danger: '#FF3D6E',
    swatch: ['#00E58C', '#A8FF00', '#FFE94A'],
  },
  'warm-peach': {
    id: 'warm-peach',
    name: 'Warm Peach',
    tagline: 'Sari-sari sunset',
    bg: '#FFD9C2',
    surface: '#FFE9DB',
    inset: '#F7C3A4',
    ink: INK,
    accent: '#FF6B4A',
    accentInk: INK,
    alt: '#FFB703',
    altInk: INK,
    highlight: '#FFD84D',
    highlightInk: INK,
    success: '#2FA36B',
    danger: '#D62828',
    swatch: ['#FF6B4A', '#FFB703', '#FFD84D'],
  },
  'lavender-pop': {
    id: 'lavender-pop',
    name: 'Lavender Pop',
    tagline: 'Soft lilac dreams',
    bg: '#F3E8FF',
    surface: '#FAF5FF',
    inset: '#E9D5FF',
    ink: INK,
    accent: '#C084FC',
    accentInk: INK,
    alt: '#BEF264',
    altInk: INK,
    highlight: '#F472B6',
    highlightInk: INK,
    success: '#22C55E',
    danger: '#EF4444',
    swatch: ['#C084FC', '#BEF264', '#F472B6'],
  },
  'matcha-latte': {
    id: 'matcha-latte',
    name: 'Matcha Latte',
    tagline: 'Warm oat calm',
    bg: '#F5F5DC',
    surface: '#FAFAF0',
    inset: '#EFEBD8',
    ink: INK,
    accent: '#84A98C',
    accentInk: INK,
    alt: '#E07A5F',
    altInk: '#FFFFFF',
    highlight: '#F4A261',
    highlightInk: INK,
    success: '#2A9D8F',
    danger: '#E76F51',
    swatch: ['#84A98C', '#E07A5F', '#F4A261'],
  },
  'bubblegum-pop': {
    id: 'bubblegum-pop',
    name: 'Bubblegum Pop',
    tagline: 'Pastel pink rush',
    bg: '#FFE5EC',
    surface: '#FFF0F5',
    inset: '#FFE4E9',
    ink: INK,
    accent: '#FF70A6',
    accentInk: '#FFFFFF',
    alt: '#70D6FF',
    altInk: INK,
    highlight: '#FF9FF3',
    highlightInk: INK,
    success: '#54A0FF',
    danger: '#FF6B6B',
    swatch: ['#FF70A6', '#70D6FF', '#FF9FF3'],
  },
  'paper-ink': {
    id: 'paper-ink',
    name: 'Paper Ink',
    tagline: 'Crisp off-white',
    bg: '#F4F4F0',
    surface: '#FFFFFF',
    inset: '#EAEAE2',
    ink: INK,
    accent: '#FFD60A',
    accentInk: INK,
    alt: '#3A86FF',
    altInk: '#FFFFFF',
    highlight: '#FFBE0B',
    highlightInk: INK,
    success: '#06D6A0',
    danger: '#EF233C',
    swatch: ['#FFD60A', '#3A86FF', '#FFBE0B'],
  },
};

export const PALETTE_IDS: PaletteId[] = [
  'retro-cream',
  'cyber-pop',
  'mint-acid',
  'warm-peach',
  'lavender-pop',
  'matcha-latte',
  'bubblegum-pop',
  'paper-ink',
  'custom',
];

export const BUILTIN_PALETTE_IDS: (Exclude<PaletteId, 'custom'>)[] = [
  'retro-cream',
  'cyber-pop',
  'mint-acid',
  'warm-peach',
  'lavender-pop',
  'matcha-latte',
  'bubblegum-pop',
  'paper-ink',
];

export const PALETTE_LIST: Palette[] = BUILTIN_PALETTE_IDS.map((id) => PALETTES[id]);

/** Never throws on a stale/unknown id coming from old storage. */
export function getPalette(id: PaletteId | string | undefined | null): Palette {
  if (id && id in PALETTES) {
    return PALETTES[id as Exclude<PaletteId, 'custom'>];
  }
  return PALETTES['retro-cream'];
}

/** Builds a full Palette from the user's 4 custom color picks. */
export function buildCustomPalette(colors: {
  bg: string;
  card: string;
  primary: string;
  alt: string;
}): Palette {
  const { bg, card, primary, alt } = colors;
  return {
    id: 'custom',
    name: 'CUSTOM',
    tagline: 'Your own mix',
    bg,
    surface: card,
    inset: blendHex(bg, '#FFFFFF', 0.85),
    ink: INK,
    accent: primary,
    accentInk: contrastColor(primary) === 'dark' ? '#FFFFFF' : INK,
    alt,
    altInk: contrastColor(alt) === 'dark' ? '#FFFFFF' : INK,
    highlight: shiftHue(primary, 30),
    highlightInk: INK,
    success: '#22C55E',
    danger: '#EF4444',
    swatch: [primary, alt, shiftHue(primary, 30)],
  };
}

/** Blends two hex colors by a factor (0 = color1, 1 = color2). */
function blendHex(c1: string, c2: string, f: number): string {
  const h1 = c1.replace('#', '');
  const h2 = c2.replace('#', '');
  const r1 = parseInt(h1.substring(0, 2), 16);
  const g1 = parseInt(h1.substring(2, 4), 16);
  const b1 = parseInt(h1.substring(4, 6), 16);
  const r2 = parseInt(h2.substring(0, 2), 16);
  const g2 = parseInt(h2.substring(2, 4), 16);
  const b2 = parseInt(h2.substring(4, 6), 16);
  const r = Math.round(r1 + (r2 - r1) * f);
  const g = Math.round(g1 + (g2 - g1) * f);
  const b = Math.round(b1 + (b2 - b1) * f);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** Returns 'dark' or 'light' based on perceived brightness. */
function contrastColor(hex: string): 'dark' | 'light' {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? 'dark' : 'light';
}

/** Simple hue shift approximation: rotates RGB channels. */
function shiftHue(hex: string, degrees: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const steps = Math.round(degrees / 30);
  const channels = [r, g, b];
  const rotated = [...channels.slice(steps % 3), ...channels.slice(0, steps % 3)];
  return `#${rotated.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

export type RadiusOption = {
  value: RadiusToken;
  label: string;
  hint: string;
};

export const RADIUS_OPTIONS: readonly RadiusOption[] = [
  { value: 0, label: 'SHARP', hint: '0PX' },
  { value: 8, label: 'CHUNKY', hint: '8PX' },
  { value: 20, label: 'PILL', hint: '20PX' },
];

export type ShadowOption = {
  value: ShadowToken;
  label: string;
  hint: string;
};

export const SHADOW_OPTIONS: readonly ShadowOption[] = [
  { value: 2, label: 'THIN', hint: '2PX' },
  { value: 4, label: 'DEFAULT', hint: '4PX' },
  { value: 6, label: 'HEAVY', hint: '6PX' },
];

export const MIN_OVERLAY = 0;
export const MAX_OVERLAY = 0.9;

export const DEFAULT_SETTINGS: Settings = {
  paletteId: 'retro-cream',
  radius: 8,
  shadow: 4,
  calendarImageUri: null,
  calendarOverlay: 0.45,
  hapticsEnabled: true,
  notificationsEnabled: true,
};

export const DEFAULT_QUICK_CHIPS: QuickChip[] = [
  { id: 'chip-food', label: 'FOOD', amount: 150 },
  { id: 'chip-fare', label: 'FARE', amount: 60 },
  { id: 'chip-bills', label: 'BILLS', amount: 500 },
  { id: 'chip-load', label: 'LOAD', amount: 100 },
];
