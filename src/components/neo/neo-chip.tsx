/**
 * Quick-add sticker chip. Tap to prefill an expense, long-press to select it for
 * deletion in the chip editor.
 */
import {
  Pressable,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { hardShadow, useTheme } from '@/context/ui-theme';
import { formatPesoShort } from '@/lib/format';

export type NeoChipProps = {
  label: string;
  amount?: number | null;
  selected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function NeoChip({
  label,
  amount,
  selected = false,
  onPress,
  onLongPress,
  disabled = false,
  style,
  accessibilityHint,
}: NeoChipProps) {
  const { palette, radius, borderWidth, ink } = useTheme();
  const bg = selected ? palette.accent : palette.surface;
  const fg = selected ? palette.accentInk : ink;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={amount ? `${label} ${formatPesoShort(amount)}` : label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderColor: ink,
          borderWidth,
          borderRadius: radius,
          paddingHorizontal: 12,
          paddingVertical: 8,
          minHeight: 44,
          justifyContent: 'center',
          opacity: disabled ? 0.45 : 1,
          ...hardShadow(2),
        },
        pressed && !disabled
          ? {
              transform: [
                { translateX: 2 },
                { translateY: 2 },
              ],
              shadowOpacity: 0,
            }
          : null,
        style,
      ]}>
      <View>
        <NeoText variant="label" color={fg} numberOfLines={1}>
          {label}
        </NeoText>
        {amount ? (
          <NeoText variant="caption" color={fg} style={{ marginTop: 2 }}>
            {formatPesoShort(amount)}
          </NeoText>
        ) : null}
      </View>
    </Pressable>
  );
}
