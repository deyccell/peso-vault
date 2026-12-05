/**
 * Labeled text field with a thick border, hard shadow and inline validation.
 * The error message replaces the helper text (never both) to avoid layout jump.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { hardShadow, useTheme } from '@/context/ui-theme';

export type NeoInputProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  /** e.g. "₱" — rendered inside the field, left of the text. */
  prefix?: string;
  error?: string;
  helper?: string;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  multiline?: boolean;
  autoFocus?: boolean;
  editable?: boolean;
  returnKeyType?: 'done' | 'next' | 'go' | 'search';
  onSubmitEditing?: () => void;
  rightAccessory?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function NeoInput({
  label,
  value,
  onChangeText,
  placeholder,
  prefix,
  error,
  helper,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  maxLength,
  multiline = false,
  autoFocus = false,
  editable = true,
  returnKeyType,
  onSubmitEditing,
  rightAccessory,
  style,
  testID,
}: NeoInputProps) {
  const { palette, radius, shadow, borderWidth, ink } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error ? palette.danger : focused ? palette.accent : ink;
  const hint = error ?? helper;

  return (
    <View style={style}>
      <View style={styles.labelRow}>
        <NeoText variant="label" color={focused ? palette.accent : ink}>
          {label}
        </NeoText>
        {maxLength && !error ? (
          <NeoText variant="caption" color={palette.ink} style={styles.counter}>
            {value.length}/{maxLength}
          </NeoText>
        ) : null}
      </View>

      <View
        style={[
          styles.field,
          {
            backgroundColor: editable ? palette.surface : palette.inset,
            borderColor,
            borderWidth,
            borderRadius: radius,
            ...hardShadow(shadow),
          },
          multiline ? styles.fieldMultiline : null,
        ]}>
        {prefix ? (
          <NeoText variant="heading" color={ink} style={styles.prefix}>
            {prefix}
          </NeoText>
        ) : null}

        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor="#6E6E6E"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          maxLength={maxLength}
          multiline={multiline}
          autoFocus={autoFocus}
          editable={editable}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          selectionColor={palette.accent}
          accessibilityLabel={label}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            { color: editable ? ink : '#5A5A5A' },
          ]}
        />

        {rightAccessory}
      </View>

      {hint ? (
        <NeoText
          variant="caption"
          color={error ? palette.danger : '#4A4A4A'}
          style={styles.hint}>
          {hint}
        </NeoText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  counter: {
    fontVariant: ['tabular-nums'],
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 14,
  },
  prefix: {
    marginTop: 1,
  },
  input: {
    flex: 1,
    padding: 0,
    margin: 0,
    fontSize: 16,
    fontWeight: '700',
    minHeight: 22,
  },
  inputMultiline: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  hint: {
    marginTop: 6,
  },
});
