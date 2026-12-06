/**
 * Bottom sheet with a black scrim and a printed panel.
 * KeyboardAvoidingView keeps the composer visible when the numeric keypad opens.
 */
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NeoText } from '@/components/neo/neo-text';
import { hardShadow, useTheme } from '@/context/ui-theme';

export type NeoModalProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Set false for destructive confirmations that require an explicit choice. */
  dismissible?: boolean;
};

export function NeoModal({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  dismissible = true,
}: NeoModalProps) {
  const { palette, radius, shadow, borderWidth, ink } = useTheme();
  const insets = useSafeAreaInsets();

  const close = () => {
    if (dismissible) onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
      presentationStyle="overFullScreen"
      statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.backdrop}
        />

        <View style={styles.sheetWrap} pointerEvents="box-none">
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: palette.surface,
                borderColor: ink,
                borderWidth,
                borderTopLeftRadius: radius === 0 ? 0 : radius + 8,
                borderTopRightRadius: radius === 0 ? 0 : radius + 8,
                ...hardShadow(shadow),
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}>
            <View style={[styles.header, { borderBottomColor: ink, borderBottomWidth: borderWidth }]}>
              <View style={styles.headerText}>
                <NeoText variant="title">{title}</NeoText>
                {subtitle ? (
                  <NeoText variant="caption" color="#4A4A4A" style={styles.subtitle}>
                    {subtitle}
                  </NeoText>
                ) : null}
              </View>

              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close sheet"
                hitSlop={8}
                style={({ pressed }) => [
                  styles.close,
                  {
                    borderColor: ink,
                    borderWidth,
                    backgroundColor: pressed ? palette.inset : palette.surface,
                  },
                ]}>
                <X size={18} color={ink} strokeWidth={3} />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="always"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}>
              {children}
            </ScrollView>

            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17,17,17,0.55)',
  },
  sheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    minHeight: 220,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  subtitle: {
    letterSpacing: 0.4,
  },
  close: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 16,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 10,
  },
});
