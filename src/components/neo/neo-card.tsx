/**
 * A printed card: 3px black border + solid offset shadow, no blur.
 *
 * If you ever need to clip content (images, map tiles), wrap the content in an
 * inner view with `overflow: 'hidden'` — clipping the card itself would cut off
 * the hard shadow too.
 */
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { hardShadow, useTheme } from '@/context/ui-theme';

export type NeoCardTone = 'surface' | 'inset' | 'accent' | 'alt' | 'highlight' | 'none';

export type NeoCardProps = ViewProps & {
  tone?: NeoCardTone;
  /** Inner padding on all sides. Set false for full-bleed content. */
  padded?: boolean;
  /** Override the Studio radius (used for the pill-shaped hero badge). */
  radius?: number;
  /** Override the Studio shadow depth (used for nested rows). */
  shadowDepth?: number;
  style?: StyleProp<ViewStyle>;
};

export function NeoCard({
  tone = 'surface',
  padded = true,
  radius,
  shadowDepth,
  style,
  children,
  ...rest
}: NeoCardProps) {
  const { palette, radius: themeRadius, shadow, borderWidth, ink } = useTheme();

  const fills: Record<NeoCardTone, string> = {
    surface: palette.surface,
    inset: palette.inset,
    accent: palette.accent,
    alt: palette.alt,
    highlight: palette.highlight,
    none: 'transparent',
  };

  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: fills[tone],
          borderColor: ink,
          borderWidth,
          borderRadius: radius ?? themeRadius,
          ...hardShadow(shadowDepth ?? shadow),
        },
        padded ? { padding: 16 } : null,
        style,
      ]}>
      {children}
    </View>
  );
}
