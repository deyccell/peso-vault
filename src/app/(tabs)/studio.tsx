/**
 * The Studio: four palettes, corner radius, shadow depth, wallpaper, alerts and
 * the destructive reset. Every control writes straight to persisted settings,
 * so the rest of the app re-skins while this screen is still open.
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoCard } from '@/components/neo/neo-card';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoPage } from '@/components/neo/neo-page';
import { NeoSection } from '@/components/neo/neo-section';
import { NeoText } from '@/components/neo/neo-text';
import { NeoToggle } from '@/components/neo/neo-toggle';
import { PalettePicker } from '@/components/studio/palette-picker';
import { ShapeControls } from '@/components/studio/shape-controls';
import { WallpaperPanel } from '@/components/studio/wallpaper-panel';
import { useFinance } from '@/context/store';
import { useTheme } from '@/context/ui-theme';
import { deleteWallpaper, pickWallpaper } from '@/lib/wallpaper';
import type { PaletteId, RadiusToken, ShadowToken } from '@/types';

export default function StudioScreen() {
  const { state, actions } = useFinance();
  const { palette, borderWidth, ink } = useTheme();
  const settings = state.settings;

  const [busy, setBusy] = useState(false);
  const [wallpaperError, setWallpaperError] = useState<string | null>(null);
  const [alertNote, setAlertNote] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const chooseWallpaper = async () => {
    setBusy(true);
    setWallpaperError(null);

    const result = await pickWallpaper();
    setBusy(false);

    if (result.status === 'picked') {
      const previous = settings.calendarImageUri;
      if (previous && previous !== result.uri) {
        void deleteWallpaper(previous);
      }
      void actions.updateSettings({ calendarImageUri: result.uri });
      if (!result.persisted) {
        setWallpaperError(
          'THE PHOTO IS SAVED TO CACHE ONLY — PICK ANOTHER IF IT DISAPPEARS LATER.',
        );
      }
      return;
    }

    if (result.status === 'error') setWallpaperError(result.message);
  };

  const removeWallpaper = () => {
    const previous = settings.calendarImageUri;
    void actions.updateSettings({ calendarImageUri: null });
    void deleteWallpaper(previous);
    setWallpaperError(null);
  };

  const toggleAlerts = async (next: boolean) => {
    const applied = await actions.updateSettings({ notificationsEnabled: next });
    setAlertNote(
      next && !applied
        ? 'PERMISSION WAS DECLINED. ENABLE NOTIFICATIONS FOR KATCHING IN iOS SETTINGS.'
        : null,
    );
  };

  const resetEverything = async () => {
    const previous = settings.calendarImageUri;
    await actions.resetAll();
    void deleteWallpaper(previous);
    setResetOpen(false);
    setWallpaperError(null);
    setAlertNote(null);
  };

  return (
    <>
      <NeoPage>
        <View style={styles.titleBlock}>
          <NeoText variant="display">STUDIO</NeoText>
          <NeoText variant="caption" color="#4A4A4A">
            RESKIN KATCHING WITHOUT RESTARTING IT
          </NeoText>
        </View>

        <NeoSection title="PALETTE" caption="TAP TO APPLY INSTANTLY">
          <PalettePicker
            activeId={settings.paletteId}
            customColors={settings.customColors ?? undefined}
            onSelect={(id: PaletteId) => {
              void actions.updateSettings({ paletteId: id });
              if (id === 'custom' && !settings.customColors) {
                void actions.updateSettings({
                  customColors: {
                    bg: '#F4F4F0',
                    card: '#FFFFFF',
                    primary: '#FFD60A',
                    alt: '#3A86FF',
                  },
                });
              }
            }}
            onCustomColorChange={(field, value) => {
              void actions.updateSettings({
                customColors: {
                  ...(settings.customColors ?? {
                    bg: '#F4F4F0',
                    card: '#FFFFFF',
                    primary: '#FFD60A',
                    alt: '#3A86FF',
                  }),
                  [field]: value,
                },
              });
            }}
          />
        </NeoSection>

        <NeoSection title="SHAPE" caption="CORNERS AND HARD SHADOW DEPTH">
          <ShapeControls
            radius={settings.radius}
            shadow={settings.shadow}
            onRadiusChange={(value: RadiusToken) => {
              void actions.updateSettings({ radius: value });
            }}
            onShadowChange={(value: ShadowToken) => {
              void actions.updateSettings({ shadow: value });
            }}
          />
        </NeoSection>

        <NeoSection title="PLANNER WALLPAPER" caption="PHOTO BEHIND THE MONTH GRID">
          <WallpaperPanel
            wallpaperUri={settings.calendarImageUri}
            overlay={settings.calendarOverlay}
            busy={busy}
            error={wallpaperError}
            onPick={() => {
              void chooseWallpaper();
            }}
            onRemove={removeWallpaper}
            onChangeOverlay={(value) => {
              void actions.updateSettings({ calendarOverlay: value });
            }}
          />
        </NeoSection>

        <NeoSection title="BEHAVIOR" caption="FEEDBACK AND REMINDERS">
          <NeoCard padded={false}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <NeoText variant="heading">HAPTICS</NeoText>
                <NeoText variant="caption" color="#4A4A4A">
                  A SMALL KICK ON EVERY PRINTED BUTTON.
                </NeoText>
              </View>
              <NeoToggle
                value={settings.hapticsEnabled}
                onChange={(next) => {
                  void actions.updateSettings({ hapticsEnabled: next });
                }}
                accessibilityLabel="Haptic feedback"
              />
            </View>

            <View style={[styles.rule, { backgroundColor: ink }]} />

            <View style={styles.row}>
              <View style={styles.flex}>
                <NeoText variant="heading">REMINDERS</NeoText>
                <NeoText variant="caption" color="#4A4A4A">
                  LOCAL ALERTS FOR SCHEDULED DEBTS AND TO-DO TASKS. CANCELED WHEN COMPLETED.
                </NeoText>
              </View>
              <NeoToggle
                value={settings.notificationsEnabled}
                onChange={(next) => {
                  void toggleAlerts(next);
                }}
                accessibilityLabel="Reminder notifications"
              />
            </View>

            {alertNote ? (
              <View style={[styles.note, { backgroundColor: palette.danger }]}>
                <NeoText variant="caption" color="#FFFFFF">
                  {alertNote}
                </NeoText>
              </View>
            ) : null}
          </NeoCard>
        </NeoSection>

        <NeoSection title="DATA" caption="EVERYTHING LIVES ON THIS DEVICE">
          <NeoCard style={styles.dataCard}>
            <View style={styles.flex}>
              <NeoText variant="heading">RESET EVERYTHING</NeoText>
              <NeoText variant="caption" color="#4A4A4A">
                CLEARS BALANCE, EXPENSES, DEBTS, TASKS, CHIPS AND WALLPAPER.
              </NeoText>
            </View>
            <NeoButton
              label="Reset"
              variant="danger"
              size="sm"
              onPress={() => setResetOpen(true)}
            />
          </NeoCard>
        </NeoSection>

        <View style={[styles.about, { borderColor: ink, borderWidth }]}>
          <NeoText variant="caption" color="#3A3A3A" align="center">
            KATCHING · OFFLINE-FIRST · NO ACCOUNTS · NO TRACKING
          </NeoText>
          <NeoText variant="caption" color="#3A3A3A" align="center">
            ALL AMOUNTS IN PHILIPPINE PESO (₱)
          </NeoText>
        </View>
      </NeoPage>

      <NeoModal
        visible={resetOpen}
        onClose={() => setResetOpen(false)}
        title="RESET EVERYTHING?"
        subtitle="THIS CANNOT BE UNDONE"
        footer={
          <>
            <NeoButton
              label="Yes, wipe it"
              variant="danger"
              fullWidth
              size="lg"
              onPress={() => {
                void resetEverything();
              }}
            />
            <NeoButton
              label="Keep my data"
              variant="surface"
              fullWidth
              size="sm"
              onPress={() => setResetOpen(false)}
            />
          </>
        }>
        <View style={[styles.resetCard, { backgroundColor: palette.inset, borderColor: ink, borderWidth }]}>
          <NeoText variant="heading">YOU WILL LOSE:</NeoText>
          <Bullet>YOUR STARTING BALANCE AND EVERY EXPENSE</Bullet>
          <Bullet>ALL DEBTS AND THEIR SCHEDULED REMINDERS</Bullet>
          <Bullet>PLANNER TASKS, QUICK CHIPS AND THE WALLPAPER</Bullet>
          <NeoText variant="caption" color="#3A3A3A">
            THE APP RETURNS TO ITS FIRST-LAUNCH STATE.
          </NeoText>
        </View>
      </NeoModal>
    </>
  );
}

function Bullet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.bullet}>
      <View style={styles.bulletDot} />
      <NeoText variant="caption" style={styles.bulletText}>
        {children}
      </NeoText>
    </View>
  );
}

const styles = StyleSheet.create({
  titleBlock: {
    gap: 2,
  },
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  rule: {
    height: 2,
  },
  note: {
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 10,
  },
  dataCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  about: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 4,
  },
  resetCard: {
    padding: 14,
    gap: 6,
  },
  bullet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bulletDot: {
    width: 6,
    height: 6,
    backgroundColor: '#111111',
  },
  bulletText: {
    flex: 1,
  },
});
