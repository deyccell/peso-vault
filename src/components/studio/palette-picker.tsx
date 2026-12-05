/**
 * Four palettes, each previewed in its own colors. The swatch strip is the
 * palette's accent / highlight / alt, so the choice is visible before the tap.
 */
import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { PALETTE_LIST } from '@/constants/palettes';
import { hardShadow, useTheme } from '@/context/ui-theme';
import type { PaletteId } from '@/types';

export type PalettePickerProps = {
  activeId: PaletteId;
  onSelect: (id: PaletteId) => void;
};

export function PalettePicker({ activeId, onSelect }: PalettePickerProps) {
  const { radius, borderWidth, ink } = useTheme();

  return (
    <View style={styles.grid}>
      {PALETTE_LIST.map((palette) => {
        const active = palette.id === activeId;

        return (
          <Pressable
            key={palette.id}
            onPress={() => onSelect(palette.id)}
            accessibilityRole="radio"
            accessibilityLabel={`${palette.name} palette`}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: ink,
                borderWidth,
                borderRadius: radius,
              },
              hardShadow(3),
              pressed
                ? {
                    transform: [{ translateX: 3 }, { translateY: 3 }],
                    shadowOpacity: 0,
                  }
                : null,
            ]}>
            <View style={styles.swatches}>
              {palette.swatch.map((color) => (
                <View
                  key={color}
                  style={[styles.swatch, { backgroundColor: color, borderColor: ink }]}
                />
              ))}
            </View>

            <NeoText variant="heading" color={ink} numberOfLines={1}>
              {palette.name}
            </NeoText>
            <NeoText variant="caption" color="#3A3A3A" numberOfLines={1}>
              {palette.tagline}
            </NeoText>

            <View
              style={[
                styles.check,
                {
                  borderColor: ink,
                  backgroundColor: active ? palette.accent : palette.bg,
                },
              ]}>
              {active ? (
                <Check size={12} color={palette.accentInk} strokeWidth={4} />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '48%',
    flexGrow: 1,
    padding: 10,
    gap: 3,
    minHeight: 108,
  },
  swatches: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 4,
  },
  swatch: {
    width: 20,
    height: 14,
    borderWidth: 2,
  },
  check: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 22,
    height: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
