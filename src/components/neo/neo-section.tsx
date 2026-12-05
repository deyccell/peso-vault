/**
 * A section header plus its content. Screens use this instead of repeating
 * "small uppercase label, optional action, gap" forty times.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';

export type NeoSectionProps = {
  title: string;
  caption?: string;
  action?: ReactNode;
  children: ReactNode;
  style?: object;
};

export function NeoSection({ title, caption, action, children, style }: NeoSectionProps) {
  return (
    <View style={[styles.section, style]}>
      <View style={styles.header}>
        <View style={styles.titles}>
          <NeoText variant="label">{title}</NeoText>
          {caption ? (
            <NeoText variant="caption" color="#4A4A4A">
              {caption}
            </NeoText>
          ) : null}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
});
