/**
 * A slider with no dependency: PanResponder, a printed track and a square knob.
 *
 * Tapping anywhere on the track jumps to that point; dragging from there is
 * relative, which stays correct even when the touch starts on the knob itself.
 */
import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';

import { useTheme } from '@/context/ui-theme';

export type NeoSliderProps = {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

const THUMB = 22;
const TRACK_HEIGHT = 34;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function NeoSlider({
  value,
  min = 0,
  max = 1,
  step = 0.05,
  onChange,
  disabled = false,
  accessibilityLabel = 'Slider',
}: NeoSliderProps) {
  const { palette, borderWidth, radius, ink } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const widthRef = useRef(0);
  const startRef = useRef(0);
  const disabledRef = useRef(disabled);
  const onChangeRef = useRef(onChange);
  const rangeRef = useRef({ min, max, step });

  disabledRef.current = disabled;
  onChangeRef.current = onChange;
  rangeRef.current = { min, max, step };

  const commit = (progress: number) => {
    const { min: low, max: high, step: increment } = rangeRef.current;
    const span = high - low;
    const raw = low + clamp01(progress) * span;
    const stepped = increment > 0 ? Math.round(raw / increment) * increment : raw;
    onChangeRef.current(Math.min(high, Math.max(low, Number(stepped.toFixed(4)))));
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: () => !disabledRef.current,
      onPanResponderGrant: (event) => {
        const width = widthRef.current || 1;
        const progress = clamp01(event.nativeEvent.locationX / width);
        startRef.current = progress;
        commit(progress);
      },
      onPanResponderMove: (_event, gesture) => {
        const width = widthRef.current || 1;
        commit(clamp01(startRef.current + gesture.dx / width));
      },
    }),
  ).current;

  const progress = max > min ? clamp01((value - min) / (max - min)) : 0;
  const thumbLeft = Math.max(0, progress * Math.max(0, trackWidth - THUMB - 6));

  const nudge = (direction: 1 | -1) => {
    commit(clamp01(progress + direction * (step > 0 ? step / Math.max(step, max - min) : 0.05)));
  };

  return (
    <View
      onLayout={(event) => {
        const width = event.nativeEvent.layout.width;
        widthRef.current = width;
        setTrackWidth(width);
      }}
      {...responder.panHandlers}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') nudge(1);
        if (event.nativeEvent.actionName === 'decrement') nudge(-1);
      }}
      style={[
        styles.track,
        {
          height: TRACK_HEIGHT,
          borderColor: ink,
          borderWidth,
          borderRadius: radius,
          backgroundColor: palette.inset,
          opacity: disabled ? 0.45 : 1,
        },
      ]}>
      <View
        pointerEvents="none"
        style={[
          styles.fill,
          {
            width: `${progress * 100}%`,
            backgroundColor: palette.accent,
            borderRadius: Math.max(0, radius - borderWidth),
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            left: thumbLeft + 3,
            backgroundColor: palette.surface,
            borderColor: ink,
            borderWidth,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
  },
});
