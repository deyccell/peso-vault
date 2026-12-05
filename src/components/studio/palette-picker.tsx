/**
 * Palette picker with built-in palettes plus a CUSTOM builder.
 *
 * Tapping CUSTOM reveals four Neo-Brutalist color selector rows
 * (BACKGROUND, CARDS, PRIMARY, ACCENT). Tapping any row opens a modal
 * with a full interactive ColorPicker so the user can pick any color
 * in the spectrum and see it applied live across the whole app.
 */
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import ColorPicker, { HueSlider, Panel1 } from 'reanimated-color-picker';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoText } from '@/components/neo/neo-text';
import { PALETTE_LIST } from '@/constants/palettes';
import { hardShadow, useTheme } from '@/context/ui-theme';
import type { PaletteId } from '@/types';

type CustomColorField = 'bg' | 'card' | 'primary' | 'alt';

const CUSTOM_DEFAULTS = {
  bg: '#F4F4F0',
  card: '#FFFFFF',
  primary: '#FFD60A',
  alt: '#3A86FF',
};

const CUSTOM_FIELDS: { field: CustomColorField; label: string }[] = [
  { field: 'bg', label: 'BACKGROUND' },
  { field: 'card', label: 'CARDS' },
  { field: 'primary', label: 'PRIMARY' },
  { field: 'alt', label: 'ACCENT' },
];

export type PalettePickerProps = {
  activeId: PaletteId;
  customColors?: { bg: string; card: string; primary: string; alt: string } | null;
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
    card: string;
    primary: string;
    alt: string;
  }>(
    customColors ?? CUSTOM_DEFAULTS,
  );
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [editingField, setEditingField] = useState<CustomColorField | null>(null);
  const [pickerColor, setPickerColor] = useState('#FFD60A');

  const isCustom = activeId === 'custom';

  const openColorPicker = (field: CustomColorField) => {
    setEditingField(field);
    setPickerColor(editingCustom[field]);
    setColorPickerOpen(true);
  };

  const closeColorPicker = () => {
    setColorPickerOpen(false);
    setEditingField(null);
  };

  const applyColor = (value: string) => {
    if (!editingField) return;
    setEditingCustom((prev) => ({ ...prev, [editingField]: value }));
    void onCustomColorChange?.(editingField, value);
  };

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
            <View style={[styles.swatch, { backgroundColor: editingCustom.card, borderColor: ink }]} />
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
          {CUSTOM_FIELDS.map(({ field, label }) => {
            const value = editingCustom[field];
            return (
              <Pressable
                key={field}
                onPress={() => openColorPicker(field)}
                accessibilityRole="button"
                accessibilityLabel={`Change ${label} color`}
                style={[
                  styles.colorRow,
                  {
                    borderColor: ink,
                    borderWidth,
                    borderRadius: radius,
                  },
                ]}>
                <View style={styles.colorLabel}>
                  <NeoText variant="heading" color={ink}>
                    {label}
                  </NeoText>
                </View>
                <View style={[styles.colorSwatch, { backgroundColor: value, borderColor: ink }]} />
                <NeoText variant="mono" color={ink} style={styles.colorHex}>
                  {value}
                </NeoText>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Color Picker Modal */}
      <NeoModal
        visible={colorPickerOpen}
        onClose={closeColorPicker}
        title={editingField
          ? CUSTOM_FIELDS.find((f) => f.field === editingField)?.label.toUpperCase() ?? 'COLOR'
          : 'COLOR'}
        subtitle="PICK ANY COLOR IN THE SPECTRUM"
        footer={
          <>
            <NeoButton
              label="APPLY COLOR"
              onPress={() => applyColor(pickerColor)}
              fullWidth
              size="lg"
            />
            <NeoButton
              label="Cancel"
              variant="surface"
              size="sm"
              onPress={closeColorPicker}
              fullWidth
            />
          </>
        }>
          <ColorPicker
            value={pickerColor}
            onChangeJS={(color) => setPickerColor(color.hex)}
            style={styles.colorPicker}
          >
            <Panel1 style={styles.panel1} />
            <HueSlider style={styles.hueSlider} />
          </ColorPicker>
      </NeoModal>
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
    gap: 10,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  colorLabel: {
    flex: 1,
  },
  colorSwatch: {
    width: 40,
    height: 40,
    borderWidth: 3,
    borderRadius: 8,
  },
  colorHex: {
    width: 80,
    textAlign: 'right',
  },
  colorPicker: {
    flex: 1,
  },
  panel1: {
    flex: 1,
    height: 260,
  },
  hueSlider: {
    height: 40,
    marginHorizontal: 16,
  },
});
