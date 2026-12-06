/**
 * Manage the quick-add stickers. Chips are the one part of the app the user is
 * expected to outgrow, so adding and removing has to be a two-tap job.
 *
 * A chip without a preset amount is still useful: it names the expense and
 * leaves the amount blank, which is the right default for variable costs.
 */
import { Plus, RotateCcw, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import { formatPeso } from '@/lib/format';
import {
  parseChipLabel,
  parseOptionalAmount,
} from '@/lib/validation';
import type { QuickChip } from '@/types';

/** Ten chips fit two rows of five at the smallest phone width. */
export const MAX_CHIPS = 10;

export type ChipEditorProps = {
  visible: boolean;
  chips: QuickChip[];
  onClose: () => void;
  onAdd: (chip: { label: string; amount: number | null }) => void;
  onDelete: (id: string) => void;
  /** Optional: re-adds the four starter chips the app ships with. */
  onRestoreDefaults?: () => void;
};

export function ChipEditor({
  visible,
  chips,
  onClose,
  onAdd,
  onDelete,
  onRestoreDefaults,
}: ChipEditorProps) {
  const { palette, borderWidth, radius, ink } = useTheme();
  const [label, setLabel] = useState('');
  const [amountText, setAmountText] = useState('');
  const [labelError, setLabelError] = useState<string | undefined>(undefined);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!visible) return;
    setLabel('');
    setAmountText('');
    setLabelError(undefined);
    setAmountError(undefined);
  }, [visible]);

  const full = chips.length >= MAX_CHIPS;

  const add = () => {
    if (!label.trim()) {
      setLabelError('LABEL IS REQUIRED');
      Alert.alert('ADD A LABEL', 'Give your chip a short name like FOOD or FARE.');
      return;
    }

    const parsedLabel = parseChipLabel(label);
    if (!parsedLabel.ok) {
      setLabelError(parsedLabel.error);
      return;
    }

    const duplicate = chips.some(
      (chip) => chip.label.toUpperCase() === parsedLabel.value.toUpperCase(),
    );
    if (duplicate) {
      setLabelError('THAT CHIP ALREADY EXISTS');
      return;
    }

    const parsedAmount = parseOptionalAmount(amountText);
    if (!parsedAmount.ok) {
      setAmountError(parsedAmount.error);
      return;
    }

    onAdd({ label: parsedLabel.value, amount: parsedAmount.value });
    setLabel('');
    setAmountText('');
    setLabelError(undefined);
    setAmountError(undefined);
  };

  return (
    <NeoModal
      visible={visible}
      onClose={onClose}
      title="QUICK CHIPS"
      subtitle="ONE-TAP EXPENSES FOR KATCHING"
      footer={<NeoButton label="Done" onPress={onClose} fullWidth size="lg" />}>
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <NeoText variant="label" color="#4A4A4A">
            SAVED CHIPS
          </NeoText>
          <NeoText variant="caption" color="#4A4A4A">
            {chips.length}/{MAX_CHIPS}
          </NeoText>
        </View>

        {chips.length === 0 ? (
          <View
            style={[
              styles.note,
              { borderColor: ink, borderWidth, backgroundColor: palette.inset },
            ]}>
            <NeoText variant="caption" color="#3A3A3A">
              NO CHIPS YET. ADD ONE BELOW TO MAKE LOGGING FASTER.
            </NeoText>
          </View>
        ) : (
          <View style={styles.chipList}>
            {chips.map((chip) => (
              <View
                key={chip.id}
                style={[
                  styles.chipRow,
                  {
                    borderColor: ink,
                    borderWidth,
                    borderRadius: radius,
                    backgroundColor: palette.surface,
                  },
                ]}>
                <View style={styles.chipText}>
                  <NeoText variant="heading" numberOfLines={1}>
                    {chip.label}
                  </NeoText>
                  <NeoText variant="caption" color="#4A4A4A">
                    {chip.amount === null ? 'NO PRESET AMOUNT' : formatPeso(chip.amount)}
                  </NeoText>
                </View>

                <Pressable
                  onPress={() => onDelete(chip.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${chip.label} chip`}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.trash,
                    {
                      borderColor: ink,
                      borderWidth,
                      backgroundColor: pressed ? palette.danger : palette.surface,
                    },
                  ]}>
                  <Trash2 size={14} color={ink} strokeWidth={3} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {onRestoreDefaults ? (
          <NeoButton
            label="Restore starter chips"
            variant="surface"
            size="sm"
            fullWidth
            onPress={onRestoreDefaults}
            icon={<RotateCcw size={14} color={ink} strokeWidth={3} />}
            disabled={full}
          />
        ) : null}
      </View>

      <View style={[styles.divider, { backgroundColor: ink }]} />

      <View style={styles.section}>
        <NeoText variant="label" color="#4A4A4A">
          NEW CHIP
        </NeoText>

        <NeoInput
          label="LABEL"
          value={label}
          onChangeText={(next) => {
            setLabel(next);
            if (labelError) setLabelError(undefined);
          }}
          placeholder="COFFEE"
          autoCapitalize="characters"
          maxLength={12}
          editable={!full}
          error={labelError}
          helper="12 CHARACTERS MAX. LETTERS, NUMBERS AND + - ."
        />

        <NeoInput
          label="PRESET AMOUNT"
          value={amountText}
          onChangeText={(next) => {
            setAmountText(next);
            if (amountError) setAmountError(undefined);
          }}
          prefix="₱"
          placeholder="OPTIONAL"
          keyboardType="decimal-pad"
          editable={!full}
          error={amountError}
          helper="LEAVE BLANK TO TYPE THE AMOUNT EACH TIME."
          returnKeyType="done"
          onSubmitEditing={add}
        />

        <NeoButton
          label={full ? `LIMIT REACHED (${MAX_CHIPS})` : 'Add chip'}
          onPress={add}
          fullWidth
          disabled={full}
          icon={<Plus size={16} color={full ? ink : palette.accentInk} strokeWidth={3} />}
        />

        {full ? (
          <NeoText variant="caption" color="#4A4A4A">
            DELETE A CHIP TO ADD A NEW ONE.
          </NeoText>
        ) : null}
      </View>
    </NeoModal>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  note: {
    padding: 12,
  },
  chipList: {
    paddingTop: 6,
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipText: {
    flex: 1,
    gap: 2,
  },
  trash: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 2,
  },
});
