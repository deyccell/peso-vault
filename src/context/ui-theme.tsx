/**
 * The visual contract of the whole app.
 *
 * Screens never hardcode a color or a corner radius. They read this theme, which
 * is derived from the user's Studio settings. Swapping a palette in the Studio
 * re-renders every consumer without a restart.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';

import { BORDER_WIDTH, buildCustomPalette, getPalette, INK } from '@/constants/palettes';
import { useAppSettings } from '@/context/store';
import type { Palette, RadiusToken, ShadowToken } from '@/types';

export type NeoTheme = {
  palette: Palette;
  /** Card corner radius in px: 0, 8 or 20. */
  radius: RadiusToken;
  /** Hard shadow offset in px: 2, 4 or 6. */
  shadow: ShadowToken;
  /** Always 3 — the thickness that makes the borders read as printed ink. */
  borderWidth: number;
  ink: string;
  /** Whether the user wants tactile feedback on presses. */
  haptics: boolean;
};

/**
 * Hard, unblurred print shadow. This is intentionally not a soft iOS card
 * shadow: `shadowRadius: 0` + full opacity gives the crisp offset block.
 *
 * Note: a parent with `overflow: 'hidden'` will clip this shadow, so cards keep
 * their fills unclipped and round only the inner content.
 */
export function hardShadow(depth: number): Pick<
  ViewStyle,
  'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius'
> {
  return {
    shadowColor: INK,
    shadowOffset: { width: depth, height: depth },
    shadowOpacity: 1,
    shadowRadius: 0,
  };
}

/** Inset look for inputs and pressed buttons: no shadow, flat fill. */
export const NO_SHADOW: ViewStyle = {
  shadowColor: 'transparent',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0,
  shadowRadius: 0,
};

const FALLBACK_THEME: NeoTheme = {
  palette: getPalette('retro-cream'),
  radius: 8,
  shadow: 4,
  borderWidth: BORDER_WIDTH,
  ink: INK,
  haptics: true,
};

const ThemeContext = createContext<NeoTheme>(FALLBACK_THEME);

export function NeoThemeProvider({ children }: { children: ReactNode }) {
  const settings = useAppSettings();

  const value = useMemo<NeoTheme>(
    () => {
      const palette =
        settings.paletteId === 'custom' && settings.customColors
          ? buildCustomPalette(settings.customColors)
          : getPalette(settings.paletteId);
      return {
        palette,
        radius: settings.radius,
        shadow: settings.shadow,
        borderWidth: BORDER_WIDTH,
        ink: INK,
        haptics: settings.hapticsEnabled,
      };
    },
    [settings.paletteId, settings.customColors, settings.radius, settings.shadow, settings.hapticsEnabled],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): NeoTheme {
  return useContext(ThemeContext);
}
