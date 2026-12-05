/**
 * A two-button segmented switch — hard-edged, printed, uncluttered.
 * Used for the debt direction (I OWE / OWES ME) and similar binary choices.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';

export type NeoSegmentedOption = {
  value: string;
  label: string;
};

export type NeoSegmentedProps = {
  label: string;
  value: string;
  options: NeoSegmentedOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function NeoSegmented({
  label,
  value,
  options,
  onChange,
  disabled = false,
  accessibilityLabel = 'Segmented control',
}: NeoSegmentedProps) {
  const { palette, borderWidth, radius, ink } = useTheme();

  return (
    <View style={styles.wrap}>
      <NeoText variant="label" color="#4A4A4A">
        {label}
      </NeoText>
      <View
        style={[
          styles.track,
          {
            backgroundColor: palette.inset,
            borderColor: ink,
            borderWidth,
            borderRadius: radius,
          },
        ]}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={`${option.label}, ${active ? 'selected' : 'not selected'}`}
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.segment,
                {
                  backgroundColor: active ? palette.accent : palette.surface,
                  borderColor: ink,
                  borderWidth: active ? 2 : 1,
                  opacity: disabled ? 0.45 : 1,
                },
                pressed && !disabled
                  ? { transform: [{ translateX: 2 }, { translateY: 2 }] }
                  : null,
              ]}>
              <NeoText
                variant="caption"
                color={active ? palette.accentInk : ink}
                style={styles.segmentText}>
                {option.label}
              </NeoText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  track: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  segmentText: {
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
