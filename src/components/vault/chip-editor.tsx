/**
 * Manage the quick-add stickers. Chips are the one part of the app the user is
 * expected to outgrow, so adding, editing and removing has to be a two-tap job.
 *
 * Tapping a saved chip loads it into the form below: the label and preset amount
 * are pre-filled, the row is highlighted, and the action button becomes SAVE.
 * A chip without a preset amount is still useful: it names the expense and
 * leaves the amount blank, which is the right default for variable costs.
 */
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoText } from '@/components/neo/neo-text';
import { MAX_QUICK_CHIPS } from '@/constants/palettes';
import { useTheme } from '@/context/ui-theme';
import { formatPeso, toAmountInput } from '@/lib/format';
import {
  parseChipLabel,
  parseOptionalAmount,
} from '@/lib/validation';
import type { QuickChip } from '@/types';

/** Twelve chips keep the strip useful without turning it into a wall. */
export const MAX_CHIPS = MAX_QUICK_CHIPS;

export type ChipEditorProps = {
  visible: boolean;
  chips: QuickChip[];
  onClose: () => void;
  onAdd: (chip: { label: string; amount: number | null }) => void;
  /** Loads an existing chip into edit mode. */
  onUpdate?: (id: string, chip: { label: string; amount: number | null }) => void;
  onDelete: (id: string) => void;
  /** Optional: re-adds the four starter chips the app ships with. */
  onRestoreDefaults?: () => void;
};

export function ChipEditor({
  visible,
  chips,
  onClose,
  onAdd,
  onUpdate,
  onDelete,
  onRestoreDefaults,
}: ChipEditorProps) {
  const { palette, borderWidth, radius, ink } = useTheme();
  const [label, setLabel] = useState('');
  const [amountText, setAmountText] = useState('');
  const [labelError, setLabelError] = useState<string | undefined>(undefined);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [editingChipId, setEditingChipId] = useState<string | null>(null);

  const clearFields = () => {
    setLabel('');
    setAmountText('');
    setLabelError(undefined);
    setAmountError(undefined);
    setFormError(undefined);
    setEditingChipId(null);
  };

  useEffect(() => {
    if (!visible) return;
    clearFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const full = chips.length >= MAX_CHIPS;
  const editing = editingChipId !== null;
  const addBlocked = full && !editing;

  const startEdit = (chip: QuickChip) => {
    setEditingChipId(chip.id);
    setLabel(chip.label);
    setAmountText(chip.amount === null ? '' : toAmountInput(chip.amount));
    setLabelError(undefined);
    setAmountError(undefined);
    setFormError(undefined);
  };

  const save = () => {
    if (!label.trim()) {
      const message = 'LABEL IS REQUIRED — GIVE THE CHIP A SHORT NAME.';
      setLabelError('LABEL IS REQUIRED');
      setFormError(message);
      Alert.alert('ADD A LABEL', 'Give your chip a short name like FOOD or FARE.');
      return;
    }

    const parsedLabel = parseChipLabel(label);
    if (!parsedLabel.ok) {
      setLabelError(parsedLabel.error);
      setFormError(parsedLabel.error);
      return;
    }

    // Skip the chip currently being edited so renaming FOOD → FOOD is allowed.
    const duplicate = chips.some(
      (chip) =>
        chip.id !== editingChipId &&
        chip.label.toUpperCase() === parsedLabel.value.toUpperCase(),
    );
    if (duplicate) {
      setLabelError('THAT CHIP ALREADY EXISTS');
      setFormError('THAT CHIP ALREADY EXISTS — PICK ANOTHER LABEL.');
      return;
    }

    const parsedAmount = parseOptionalAmount(amountText);
    if (!parsedAmount.ok) {
      setAmountError(parsedAmount.error);
      setFormError(parsedAmount.error);
      return;
    }

    setFormError(undefined);
    const payload = { label: parsedLabel.value, amount: parsedAmount.value };
    if (editingChipId && onUpdate) {
      onUpdate(editingChipId, payload);
    } else {
      onAdd(payload);
    }
    clearFields();
  };

  return (
    <NeoModal
      visible={visible}
      onClose={onClose}
      title="QUICK CHIPS"
      subtitle="ONE-TAP EXPENSES FOR KATCHING"
      footer={
        <>
          {formError ? (
            <View
              style={[
                styles.errorBanner,
                { borderColor: palette.danger, borderWidth, borderRadius: radius },
              ]}>
              <NeoText variant="caption" color={palette.danger}>
                {formError}
              </NeoText>
            </View>
          ) : null}

          <View style={styles.actionRow}>
            <NeoButton
              label={
                addBlocked
                  ? `LIMIT REACHED (${MAX_CHIPS})`
                  : editing
                    ? 'Save chip'
                    : 'Add chip'
              }
              onPress={save}
              disabled={addBlocked}
              style={styles.actionGrow}
              icon={
                editing ? (
                  <Check size={16} color={addBlocked ? ink : palette.accentInk} strokeWidth={3} />
                ) : (
                  <Plus size={16} color={addBlocked ? ink : palette.accentInk} strokeWidth={3} />
                )
              }
            />

            {editing ? (
              <NeoButton label="Cancel" variant="surface" size="md" onPress={clearFields} />
            ) : null}
          </View>

          {addBlocked ? (
            <NeoText variant="caption" color="#4A4A4A">
              DELETE A CHIP TO ADD A NEW ONE.
            </NeoText>
          ) : null}

          <NeoButton label="Done" variant="surface" size="sm" onPress={onClose} fullWidth />
        </>
      }>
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
            {chips.map((chip) => {
              const active = editingChipId === chip.id;

              return (
                <View
                  key={chip.id}
                  style={[
                    styles.chipRow,
                    {
                      borderColor: ink,
                      borderWidth,
                      borderRadius: radius,
                      backgroundColor: active ? palette.highlight : palette.surface,
                    },
                  ]}>
                  <Pressable
                    onPress={() => startEdit(chip)}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${chip.label} chip`}
                    accessibilityHint="Loads this chip into the form below"
                    accessibilityState={{ selected: active }}
                    style={styles.chipEditArea}>
                    <View style={styles.chipText}>
                      <NeoText
                        variant="heading"
                        numberOfLines={1}
                        color={active ? palette.highlightInk : ink}>
                        {chip.label}
                      </NeoText>
                      <NeoText
                        variant="caption"
                        color={active ? palette.highlightInk : '#4A4A4A'}>
                        {chip.amount === null ? 'NO PRESET AMOUNT' : formatPeso(chip.amount)}
                      </NeoText>
                    </View>

                    {active ? (
                      <NeoText variant="label" color={palette.highlightInk}>
                        EDITING
                      </NeoText>
                    ) : null}
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      if (editingChipId === chip.id) clearFields();
                      onDelete(chip.id);
                    }}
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
              );
            })}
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
        <View style={styles.sectionHead}>
          <NeoText variant="label" color="#4A4A4A">
            {editing ? 'EDIT CHIP' : 'NEW CHIP'}
          </NeoText>
          {editing ? (
            <NeoText variant="caption" color="#4A4A4A">
              TAP CANCEL TO STOP
            </NeoText>
          ) : null}
        </View>

        <NeoInput
          label="LABEL"
          value={label}
          onChangeText={(next) => {
            setLabel(next);
            if (labelError) setLabelError(undefined);
            if (formError) setFormError(undefined);
          }}
          placeholder="COFFEE"
          autoCapitalize="characters"
          maxLength={12}
          editable={!addBlocked}
          error={labelError}
          helper="12 CHARACTERS MAX. LETTERS, NUMBERS AND + - ."
        />

        <NeoInput
          label="PRESET AMOUNT"
          value={amountText}
          onChangeText={(next) => {
            setAmountText(next);
            if (amountError) setAmountError(undefined);
            if (formError) setFormError(undefined);
          }}
          prefix="₱"
          placeholder="OPTIONAL"
          keyboardType="decimal-pad"
          editable={!addBlocked}
          error={amountError}
          helper="LEAVE BLANK TO TYPE THE AMOUNT EACH TIME."
          returnKeyType="done"
          onSubmitEditing={save}
        />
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
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipEditArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  errorBanner: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionGrow: {
    flex: 1,
  },
});
