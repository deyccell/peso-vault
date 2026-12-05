/**
 * Corner radius and shadow depth, both previewed as literal geometry.
 *
 * The previews are not illustrations: the radius option renders a square with
 * that exact corner radius, and the shadow option renders a block with that
 * exact hard offset. What you see is what the cards will do.
 */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { RADIUS_OPTIONS, SHADOW_OPTIONS } from '@/constants/palettes';
import { hardShadow, useTheme } from '@/context/ui-theme';
import type { RadiusToken, ShadowToken } from '@/types';

export type ShapeControlsProps = {
  radius: RadiusToken;
  shadow: ShadowToken;
  onRadiusChange: (radius: RadiusToken) => void;
  onShadowChange: (shadow: ShadowToken) => void;
};

function OptionCard({
  selected,
  label,
  hint,
  onPress,
  children,
  accessibilityLabel,
}: {
  selected: boolean;
  label: string;
  hint: string;
  onPress: () => void;
  children: ReactNode;
  accessibilityLabel: string;
}) {
  const { palette, radius, borderWidth, ink } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: selected ? palette.accent : palette.surface,
          borderColor: ink,
          borderWidth,
          borderRadius: radius,
        },
        pressed ? styles.optionPressed : null,
      ]}>
      <View style={styles.preview}>{children}</View>
      <NeoText
        variant="label"
        color={selected ? palette.accentInk : ink}
        style={styles.optionLabel}>
        {label}
      </NeoText>
      <NeoText variant="caption" color={selected ? palette.accentInk : '#4A4A4A'}>
        {hint}
      </NeoText>
    </Pressable>
  );
}

export function ShapeControls({
  radius,
  shadow,
  onRadiusChange,
  onShadowChange,
}: ShapeControlsProps) {
  const { palette, ink, borderWidth } = useTheme();

  return (
    <View style={styles.wrap}>
      <View style={styles.group}>
        <NeoText variant="label" color="#4A4A4A">
          CORNERS
        </NeoText>
        <View style={styles.row}>
          {RADIUS_OPTIONS.map((option) => (
            <OptionCard
              key={`radius-${option.value}`}
              selected={radius === option.value}
              label={option.label}
              hint={option.hint}
              onPress={() => onRadiusChange(option.value)}
              accessibilityLabel={`${option.label} corners, ${option.hint}`}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  backgroundColor: palette.inset,
                  borderColor: ink,
                  borderWidth: 2,
                  borderRadius: option.value,
                }}
              />
            </OptionCard>
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <NeoText variant="label" color="#4A4A4A">
          SHADOW DEPTH
        </NeoText>
        <View style={styles.row}>
          {SHADOW_OPTIONS.map((option) => (
            <OptionCard
              key={`shadow-${option.value}`}
              selected={shadow === option.value}
              label={option.label}
              hint={option.hint}
              onPress={() => onShadowChange(option.value)}
              accessibilityLabel={`${option.label} shadow, ${option.hint}`}>
              <View
                style={[
                  {
                    width: 24,
                    height: 24,
                    backgroundColor: palette.surface,
                    borderColor: ink,
                    borderWidth: 2,
                  },
                  hardShadow(option.value),
                ]}
              />
            </OptionCard>
          ))}
        </View>
      </View>

      <NeoText variant="caption" color="#3A3A3A">
        BORDERS STAY 3PX INK AT EVERY SETTING.
      </NeoText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 14,
  },
  group: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    minHeight: 84,
    justifyContent: 'center',
  },
  optionPressed: {
    opacity: 0.85,
  },
  preview: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    letterSpacing: 0.6,
  },
});
