/**
 * Palette picker with built-in palettes plus a CUSTOM builder.
 *
 * Tapping CUSTOM reveals three compact rows of curated Neo-Brutalist color
 * swatches for Background Color, Primary Card Color, and Accent/Highlight
 * Color, so the user can mix-and-match their own theme live.
 */
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { PALETTE_LIST } from '@/constants/palettes';
import { hardShadow, useTheme } from '@/context/ui-theme';
import type { PaletteId } from '@/types';

type CustomColorField = 'bg' | 'primary' | 'alt';

const CUSTOM_DEFAULTS = {
  bg: '#F4F4F0',
  primary: '#FFD60A',
  alt: '#3A86FF',
};

const CURATED_COLORS = [
  '#FFD60A', '#3A86FF', '#FF6B4A', '#C084FC', '#84A98C', '#FF70A6',
  '#BEF264', '#E07A5F', '#70D6FF', '#F472B6', '#22C55E', '#EF4444',
];

export type PalettePickerProps = {
  activeId: PaletteId;
  customColors?: { bg: string; primary: string; alt: string } | null;
  onSelect: (id: PaletteId) => void;
  onCustomColorChange?: (field: CustomColorField, value: string) => void;
};

export function PalettePicker({
  activeId,
  customColors,
  onSelect,
  onCustomColorChange,
}: PalettePickerProps) {
  const { radius, borderWidth, ink } = useTheme();
  const [editingCustom, setEditingCustom] = useState<{
    bg: string;
    primary: string;
    alt: string;
  }>(
    customColors ?? CUSTOM_DEFAULTS,
  );

  const isCustom = activeId === 'custom';

  return (
    <View style={styles.container}>
      {/* 2-column grid of palette cards — CUSTOM card stays compact here */}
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

        {/* CUSTOM builder card — same compact height as preset cards */}
        <Pressable
          onPress={() => onSelect('custom')}
          accessibilityRole="radio"
          accessibilityLabel="Custom palette"
          accessibilityState={{ selected: isCustom }}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: editingCustom.bg,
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
            <View style={[styles.swatch, { backgroundColor: editingCustom.bg, borderColor: ink }]} />
            <View style={[styles.swatch, { backgroundColor: editingCustom.primary, borderColor: ink }]} />
            <View style={[styles.swatch, { backgroundColor: editingCustom.alt, borderColor: ink }]} />
          </View>

          <NeoText variant="heading" color={ink} numberOfLines={1}>
            CUSTOM
          </NeoText>
          <NeoText variant="caption" color="#3A3A3A" numberOfLines={1}>
            MIX YOUR OWN
          </NeoText>

          <View
            style={[
              styles.check,
              {
                borderColor: ink,
                backgroundColor: isCustom ? editingCustom.primary : editingCustom.bg,
              },
            ]}>
            {isCustom ? (
              <Check size={12} color={ink} strokeWidth={4} />
            ) : null}
          </View>
        </Pressable>
      </View>

      {/* Custom color controls — full-width section below the grid */}
      {isCustom && (
        <View style={styles.customControls}>
          {[
            { field: 'bg' as CustomColorField, label: 'BACKGROUND COLOR', value: editingCustom.bg },
            { field: 'primary' as CustomColorField, label: 'PRIMARY CARD COLOR', value: editingCustom.primary },
            { field: 'alt' as CustomColorField, label: 'ACCENT HIGHLIGHT', value: editingCustom.alt },
          ].map(({ field, label, value }) => (
            <View key={field} style={styles.customRow}>
              <NeoText variant="caption" color="#3A3A3A" style={styles.customLabel}>
                {label}
              </NeoText>
              <View style={styles.customSwatches}>
                {CURATED_COLORS.map((color) => (
                  <Pressable
                    key={color}
                    onPress={() => {
                      setEditingCustom((prev) => ({ ...prev, [field]: color }));
                      void onCustomColorChange?.(field, color);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${label} ${color}`}
                    accessibilityState={{ selected: value === color }}
                    style={[
                      styles.customSwatch,
                      {
                        backgroundColor: color,
                        borderColor: value === color ? ink : 'transparent',
                        borderWidth: value === color ? 2 : 0,
                      },
                    ]}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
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
    maxHeight: 108,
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
  customControls: {
    width: '100%',
    gap: 8,
  },
  customRow: {
    flexDirection: 'column',
    gap: 8,
  },
  customLabel: {
    alignSelf: 'flex-start',
  },
  customSwatches: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  customSwatch: {
    width: 26,
    height: 26,
    borderWidth: 2,
    borderRadius: 6,
  },
});
