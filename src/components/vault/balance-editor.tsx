/**
 * Edits the user's total cash. This is the only place the starting balance is
 * written, so every derived number on the Vault tab flows from one input.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import { formatPeso, toAmountInput } from '@/lib/format';
import { parseAmountInput } from '@/lib/validation';

export type BalanceEditorProps = {
  visible: boolean;
  current: number;
  onClose: () => void;
  onSave: (amount: number) => void;
};

/**
 * Balance-specific rules: unlike an expense, ₱0 is a valid balance (fresh
 * wallet), so "all zeros" is accepted while a blank field is still an error.
 */
function parseBalance(raw: string): { ok: true; value: number } | { ok: false; error: string } {
  const cleaned = raw.replace(/[\s\u20B1,]/g, '');
  if (!cleaned) return { ok: false, error: 'ENTER A BALANCE OR SET IT TO ₱0' };
  if (/^0+(\.0{1,2})?$/.test(cleaned)) return { ok: true, value: 0 };
  return parseAmountInput(raw);
}

export function BalanceEditor({ visible, current, onClose, onSave }: BalanceEditorProps) {
  const { palette } = useTheme();
  const [text, setText] = useState(() => toAmountInput(current));
  const [error, setError] = useState<string | undefined>(undefined);

  // Re-sync whenever the sheet opens so it always shows the saved value.
  useEffect(() => {
    if (visible) {
      setText(toAmountInput(current));
      setError(undefined);
    }
  }, [visible, current]);

  const save = () => {
    const parsed = parseBalance(text);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    onSave(parsed.value);
    onClose();
  };

  return (
    <NeoModal
      visible={visible}
      onClose={onClose}
      title="TOTAL CASH"
      subtitle="CASH ON HAND + ALL BANK ACCOUNTS"
      footer={
        <>
          <NeoButton label="Save balance" onPress={save} fullWidth size="lg" />
          <View style={styles.footerRow}>
            <NeoButton
              label="Set to ₱0"
              variant="surface"
              size="sm"
              onPress={() => {
                setText('0');
                setError(undefined);
              }}
              style={styles.flex}
            />
            <NeoButton
              label="Cancel"
              variant="surface"
              size="sm"
              onPress={onClose}
              style={styles.flex}
            />
          </View>
        </>
      }>
      <View style={[styles.current, { backgroundColor: palette.inset }]}>
        <NeoText variant="caption" color="#3A3A3A">
          CURRENTLY SAVED
        </NeoText>
        <NeoText variant="mono">{formatPeso(current)}</NeoText>
      </View>

      <NeoInput
        label="AVAILABLE MONEY"
        value={text}
        onChangeText={(next) => {
          setText(next);
          if (error) setError(undefined);
        }}
        prefix="₱"
        placeholder="0.00"
        keyboardType="decimal-pad"
        autoFocus
        error={error}
        helper="EXPENSES SUBTRACT FROM THIS. UNPAID DEBTS ARE RESERVED SEPARATELY."
        returnKeyType="done"
        onSubmitEditing={save}
      />

      <NeoText variant="caption" color="#3A3A3A" style={styles.note}>
        THIS DRIVES MONEY LEFT AND SAFE TO SPEND. UPDATE IT WHENEVER YOUR REAL BALANCE CHANGES.
      </NeoText>
    </NeoModal>
  );
}

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  current: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
  },
  note: {
    lineHeight: 15,
  },
});
