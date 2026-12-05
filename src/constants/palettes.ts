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

export const PALETTES: Record<PaletteId, Palette> = {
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
};

export const PALETTE_IDS: PaletteId[] = [
  'retro-cream',
  'cyber-pop',
  'mint-acid',
  'warm-peach',
];

export const PALETTE_LIST: Palette[] = PALETTE_IDS.map((id) => PALETTES[id]);

/** Never throws on a stale/unknown id coming from old storage. */
export function getPalette(id: PaletteId | string | undefined | null): Palette {
  if (id && id in PALETTES) {
    return PALETTES[id as PaletteId];
  }
  return PALETTES['retro-cream'];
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
