/**
 * Custom bottom tab bar. Expo Router's JS tabs render this instead of the iOS
 * default bar, so the navigation itself is part of the neo-brutalist surface.
 */
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { CalendarDays, SlidersHorizontal, Wallet } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { hardShadow, useTheme } from '@/context/ui-theme';

type TabIcon = ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;

type TabMeta = {
  label: string;
  Icon: TabIcon;
};

const META: Record<string, TabMeta> = {
  index: { label: 'KATCHING', Icon: Wallet },
  planner: { label: 'PLANNER', Icon: CalendarDays },
  studio: { label: 'STUDIO', Icon: SlidersHorizontal },
};

const FALLBACK: TabMeta = { label: 'TAB', Icon: Wallet };

export function NeoTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { palette, radius, shadow, borderWidth, ink, haptics } = useTheme();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: palette.surface,
          borderTopColor: ink,
          borderTopWidth: borderWidth,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}>
      {state.routes.map((route, index) => {
        const options = descriptors[route.key]?.options;
        const meta = META[route.name] ?? {
          ...FALLBACK,
          label: typeof options?.title === 'string' ? options.title.toUpperCase() : route.name.toUpperCase(),
        };
        const selected = state.index === index;
        const { Icon } = meta;
        const fg = selected ? palette.accentInk : ink;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!selected && !event.defaultPrevented) {
            if (haptics) {
              void Haptics.selectionAsync().catch(() => undefined);
            }
            navigateToTab(route.key);
          }
        };

        const onLongPress = () => {
          emitter.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={meta.label}
            style={({ pressed }) => [
              styles.tab,
              {
                backgroundColor: selected ? palette.accent : palette.bg,
                borderColor: ink,
                borderWidth,
                borderRadius: radius,
                opacity: pressed ? 0.9 : 1,
              },
              selected
                ? hardShadow(Math.max(2, shadow - 2))
                : {
                    transform: [
                      { translateX: 2 },
                      { translateY: 2 },
                    ],
                  },
              pressed
                ? {
                    transform: [
                      { translateX: 2 },
                      { translateY: 2 },
                    ],
                    shadowOpacity: 0,
                  }
                : null,
            ]}>
            <Icon size={19} color={fg} strokeWidth={2.6} />
            <NeoText variant="caption" color={fg} style={styles.label}>
              {meta.label}
            </NeoText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    paddingTop: 10,
    paddingHorizontal: 12,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 6,
  },
  label: {
    fontSize: 9,
    letterSpacing: 1,
  },
});
