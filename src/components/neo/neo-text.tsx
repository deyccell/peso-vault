/**
 * The typographic voice of the app: heavy, uppercase, high contrast.
 * Every screen uses this instead of raw <Text> so the hierarchy can't drift.
 */
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/context/ui-theme';

export type NeoTextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'label'
  | 'caption'
  | 'mono';

const BASE: Record<NeoTextVariant, TextStyle> = {
  display: { fontSize: 34, lineHeight: 38, fontWeight: '900', letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 26, fontWeight: '900', letterSpacing: 0.3 },
  heading: { fontSize: 16, lineHeight: 20, fontWeight: '900', letterSpacing: 0.2 },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  label: { fontSize: 11, lineHeight: 14, fontWeight: '900', letterSpacing: 1.4 },
  caption: { fontSize: 10, lineHeight: 13, fontWeight: '700', letterSpacing: 0.6 },
  mono: { fontSize: 14, lineHeight: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
};

export type NeoTextProps = Omit<TextProps, 'style'> & {
  variant?: NeoTextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
};

export function NeoText({
  variant = 'body',
  color,
  align,
  style,
  children,
  ...rest
}: NeoTextProps) {
  const { palette } = useTheme();

  return (
    <Text
      allowFontScaling
      {...rest}
      style={[
        BASE[variant],
        { color: color ?? palette.ink },
        align ? { textAlign: align } : null,
        style,
      ]}>
      {children}
    </Text>
  );
}
