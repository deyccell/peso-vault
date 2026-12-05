/**
 * Root layout: persistence, theme, splash screen and notification deep links.
 *
 * Order matters — `StoreProvider` must hydrate before `NeoThemeProvider` reads
 * the saved palette, and both must be above the navigator so every screen and
 * the tab bar see the same tokens.
 */
import * as Notifications from 'expo-notifications';
import { Stack, router, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';

import { StoreProvider } from '@/context/store';
import { NeoThemeProvider, useTheme } from '@/context/ui-theme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  useEffect(() => {
    // The boot card inside StoreProvider is already on screen, so hiding the
    // native splash immediately never produces a white flash.
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <StoreProvider>
      <NeoThemeProvider>
        <AppFrame />
      </NeoThemeProvider>
    </StoreProvider>
  );
}

function AppFrame() {
  const { palette } = useTheme();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.bg).catch(() => undefined);
  }, [palette.bg]);

  return (
    <>
      <StatusBar style="dark" />
      <NotificationDeepLink />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.bg },
        }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}

/**
 * Tapping a debt alert opens the planner tab. We validate the payload before
 * routing because `data.url` is untrusted content coming from the notification.
 */
function NotificationDeepLink() {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/') && url.length < 120) {
      router.push(url as Href);
      Notifications.clearLastNotificationResponse();
    }
  }, [response]);

  return null;
}
