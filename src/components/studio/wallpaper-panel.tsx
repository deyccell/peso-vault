/**
 * Wallpaper picker and scrim control.
 *
 * The preview is the exact stack the planner uses: photo, then a black layer at
 * the chosen opacity. Adjusting the slider here is what the calendar will look
 * like, before leaving the Studio.
 */
import { Image, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoSlider } from '@/components/neo/neo-slider';
import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import { formatPercent } from '@/lib/format';

export type WallpaperPanelProps = {
  wallpaperUri: string | null;
  overlay: number;
  busy?: boolean;
  error?: string | null;
  onPick: () => void;
  onRemove: () => void;
  onChangeOverlay: (value: number) => void;
};

export function WallpaperPanel({
  wallpaperUri,
  overlay,
  busy = false,
  error,
  onPick,
  onRemove,
  onChangeOverlay,
}: WallpaperPanelProps) {
  const { palette, radius, borderWidth, ink } = useTheme();

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.preview,
          {
            borderColor: ink,
            borderWidth,
            borderRadius: radius,
            backgroundColor: palette.inset,
          },
        ]}>
        {wallpaperUri ? (
          <Image source={{ uri: wallpaperUri }} style={styles.image} resizeMode="cover" />
        ) : null}
        {wallpaperUri ? (
          <View style={[styles.image, { backgroundColor: ink, opacity: overlay }]} />
        ) : null}

        <View style={styles.previewLabel}>
          <NeoText
            variant="label"
            color={wallpaperUri ? '#FFFFFF' : ink}
            style={styles.previewText}>
            {wallpaperUri ? `SCRIM ${formatPercent(overlay)}` : 'NO WALLPAPER SET'}
          </NeoText>
        </View>
      </View>

      <View style={styles.actions}>
        <NeoButton
          label={wallpaperUri ? 'Change photo' : 'Choose photo'}
          onPress={onPick}
          loading={busy}
          style={styles.flex}
        />
        <NeoButton
          label="Remove"
          variant="surface"
          onPress={onRemove}
          disabled={!wallpaperUri || busy}
          style={styles.flex}
        />
      </View>

      <View style={styles.sliderBlock}>
        <View style={styles.sliderHead}>
          <NeoText variant="label" color="#4A4A4A">
            DARKEN PHOTO
          </NeoText>
          <NeoText variant="mono">{formatPercent(overlay)}</NeoText>
        </View>
        <NeoSlider
          value={overlay}
          min={0}
          max={0.9}
          step={0.05}
          onChange={onChangeOverlay}
          disabled={!wallpaperUri}
          accessibilityLabel="Wallpaper darkening"
        />
        <NeoText variant="caption" color="#3A3A3A">
          MORE DARKENING KEEPS THE CALENDAR READABLE ON BUSY PHOTOS.
        </NeoText>
      </View>

      {error ? (
        <View
          style={[
            styles.errorBox,
            { borderColor: ink, borderWidth, backgroundColor: palette.danger },
          ]}>
          <NeoText variant="caption" color="#FFFFFF">
            {error}
          </NeoText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  preview: {
    height: 150,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  image: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  previewLabel: {
    padding: 8,
  },
  previewText: {
    letterSpacing: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  sliderBlock: {
    gap: 6,
  },
  sliderHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorBox: {
    padding: 10,
  },
});
