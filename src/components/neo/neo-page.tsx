/**
 * Every screen sits on this page: themed canvas, top safe area, comfortable
 * gutters and a scroll container that dismisses the keyboard on tap-through.
 *
 * The bottom safe area is owned by the custom tab bar, so `NeoPage` only pads
 * the top by default.
 */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/context/ui-theme';

export type NeoPageProps = {
  children: ReactNode;
  /** Set false for screens that manage their own scroll area. */
  scroll?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
};

export function NeoPage({
  children,
  scroll = true,
  contentContainerStyle,
  edges = ['top'],
}: NeoPageProps) {
  const { palette } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <SafeAreaView edges={edges} style={styles.safe}>
        {scroll ? (
          <ScrollView
            style={styles.flex}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, contentContainerStyle]}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.content, contentContainerStyle]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
    gap: 16,
  },
});
