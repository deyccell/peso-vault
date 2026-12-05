/**
 * Square-edged switch used for paid/unpaid and Studio toggles.
 * The knob slides with a native-driver animation; the track stays hard-edged.
 */
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';

export type NeoToggleProps = {
  value: boolean;
  onChange: (next: boolean) => void;
  labelOn?: string;
  labelOff?: string;
  label?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
};

const TRACK_WIDTH = 60;
const TRACK_HEIGHT = 32;
const KNOB = 22;
const KNOB_TRAVEL = TRACK_WIDTH - KNOB - 12; // 3px border + 3px inner gap each side

export function NeoToggle({
  value,
  onChange,
  labelOn = 'ON',
  labelOff = 'OFF',
  label,
  disabled = false,
  accessibilityLabel,
}: NeoToggleProps) {
  const { palette, borderWidth, ink } = useTheme();
  const progress = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 130,
      useNativeDriver: true,
    }).start();
  }, [progress, value]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, KNOB_TRAVEL],
  });

  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel ?? label ?? 'Toggle'}
      accessibilityState={{ checked: value, disabled }}
      style={[styles.row, { opacity: disabled ? 0.45 : 1 }]}>
      {label ? (
        <NeoText variant="label" style={styles.sideLabel}>
          {label}
        </NeoText>
      ) : null}

      <View
        style={[
          styles.track,
          {
            backgroundColor: value ? palette.success : palette.inset,
            borderColor: ink,
            borderWidth,
          },
        ]}>
        <Animated.View
          style={[
            styles.knob,
            {
              backgroundColor: palette.surface,
              borderColor: ink,
              borderWidth,
              transform: [{ translateX }],
            },
          ]}
        />
      </View>

      <NeoText variant="label" style={styles.stateLabel}>
        {value ? labelOn : labelOff}
      </NeoText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  sideLabel: {
    flexShrink: 1,
  },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: 999,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: 999,
  },
  stateLabel: {
    minWidth: 26,
  },
});
