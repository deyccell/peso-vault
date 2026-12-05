/**
 * Empty state as a stamped dashed box — never a soft illustration.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';

export type NeoEmptyProps = {
  title: string;
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
};

export function NeoEmpty({ title, message, icon, action }: NeoEmptyProps) {
  const { palette, radius, borderWidth, ink } = useTheme();

  return (
    <View
      style={[
        styles.box,
        {
          borderColor: ink,
          borderWidth,
          borderStyle: 'dashed',
          borderRadius: radius,
          backgroundColor: palette.inset,
        },
      ]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <NeoText variant="heading" align="center">
        {title}
      </NeoText>
      <NeoText variant="body" align="center" style={styles.message}>
        {message}
      </NeoText>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 6,
  },
  icon: {
    marginBottom: 4,
  },
  message: {
    maxWidth: 260,
  },
  action: {
    marginTop: 10,
    alignSelf: 'stretch',
  },
});
