/**
 * The neo-brutalist button. Pressing it physically shoves the block into the
 * page: the shadow disappears and the surface moves by exactly the shadow depth.
 */
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { hardShadow, useTheme } from '@/context/ui-theme';

export type NeoButtonVariant = 'primary' | 'secondary' | 'surface' | 'danger';
export type NeoButtonSize = 'sm' | 'md' | 'lg';

export type NeoButtonProps = {
  label: string;
  onPress: () => void;
  variant?: NeoButtonVariant;
  size?: NeoButtonSize;
  icon?: ReactNode;
  /** Renders only the icon (label becomes the accessibility name). */
  iconOnly?: boolean;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
};

const SIZE_PADDING: Record<NeoButtonSize, ViewStyle> = {
  sm: { paddingHorizontal: 12, paddingVertical: 8, minHeight: 40 },
  md: { paddingHorizontal: 18, paddingVertical: 12, minHeight: 46 },
  lg: { paddingHorizontal: 22, paddingVertical: 16, minHeight: 54 },
};

const SIZE_FONT: Record<NeoButtonSize, number> = { sm: 11, md: 13, lg: 15 };

const SIZE_ICON_BOX: Record<NeoButtonSize, ViewStyle> = {
  sm: { width: 40, height: 40, paddingHorizontal: 0, paddingVertical: 0 },
  md: { width: 46, height: 46, paddingHorizontal: 0, paddingVertical: 0 },
  lg: { width: 54, height: 54, paddingHorizontal: 0, paddingVertical: 0 },
};

export function NeoButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconOnly = false,
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  accessibilityHint,
  testID,
}: NeoButtonProps) {
  const { palette, radius, shadow, borderWidth, ink, haptics } = useTheme();
  const inactive = disabled || loading;

  const fills: Record<NeoButtonVariant, { bg: string; fg: string }> = {
    primary: { bg: palette.accent, fg: palette.accentInk },
    secondary: { bg: palette.alt, fg: palette.altInk },
    surface: { bg: palette.surface, fg: ink },
    danger: { bg: palette.danger, fg: '#FFFFFF' },
  };
  const { bg, fg } = fills[variant];

  const handlePress = () => {
    if (inactive) return;
    if (haptics) {
      void Haptics.impactAsync(
        size === 'sm' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium,
      ).catch(() => undefined);
    }
    onPress();
  };

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          borderColor: ink,
          borderWidth,
          borderRadius: radius,
          opacity: disabled ? 0.45 : 1,
        },
        SIZE_PADDING[size],
        iconOnly ? SIZE_ICON_BOX[size] : null,
        fullWidth ? styles.fullWidth : null,
        pressed && !inactive
          ? {
              transform: [
                { translateX: shadow },
                { translateY: shadow },
              ],
              shadowOpacity: 0,
              shadowOffset: { width: 0, height: 0 },
            }
          : hardShadow(shadow),
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon}
          {iconOnly ? null : (
            <NeoText
              variant="label"
              color={fg}
              style={{
                fontSize: SIZE_FONT[size],
                letterSpacing: 0.9,
                textTransform: 'uppercase',
              }}>
              {label}
            </NeoText>
          )}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
});
