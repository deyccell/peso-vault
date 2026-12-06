/**
 * The quick-add sheet: name, amount, day. Three fields, one decision.
 *
 * Chips are the fast path — tapping FOOD pre-fills the label and (if the chip
 * has a preset) the amount, leaving only the day to confirm.
 */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoChip } from '@/components/neo/neo-chip';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoText } from '@/components/neo/neo-text';
import { DatePickerField, type DatePreset } from '@/components/vault/date-picker-field';
import { addDaysISO, todayISO } from '@/lib/date';
import { formatPeso, toAmountInput } from '@/lib/format';
import {
  MAX_NAME_LENGTH,
  parseAmountInput,
  parseDate,
  parseName,
} from '@/lib/validation';
import type { Expense, ISODate, QuickChip } from '@/types';

export type ExpenseDraft = {
  name: string;
  amount: number;
  date: ISODate;
  chipId?: string;
};

export type ExpenseComposerProps = {
  visible: boolean;
  chips: QuickChip[];
  /** Defaults to today; the planner can pass the selected day. */
  initialDate?: ISODate;
  /** Opens with this chip already applied (Vault quick-add strip). */
  initialChipId?: string;
  /** When set, the sheet edits this expense instead of creating a new one. */
  initialExpense?: Expense | null;
  onClose: () => void;
  onSubmit: (draft: ExpenseDraft) => void;
};

export function ExpenseComposer({
  visible,
  chips,
  initialDate,
  initialChipId,
  initialExpense,
  onClose,
  onSubmit,
}: ExpenseComposerProps) {
  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState<ISODate>(() => initialDate ?? todayISO());
  const [chipId, setChipId] = useState<string | undefined>(undefined);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);

  // Every open starts from a clean draft — a cancelled expense must not leak.
  useEffect(() => {
    if (!visible) return;

    if (initialExpense) {
      setName(initialExpense.name);
      setAmountText(toAmountInput(initialExpense.amount));
      setDate(initialExpense.date);
      setChipId(initialExpense.chipId);
      setNameError(undefined);
      setAmountError(undefined);
      return;
    }

    const preselected = initialChipId
      ? chips.find((chip) => chip.id === initialChipId)
      : undefined;

    setName(preselected?.label ?? '');
    setAmountText(
      preselected && preselected.amount !== null ? toAmountInput(preselected.amount) : '',
    );
    setDate(initialDate ?? todayISO());
    setChipId(preselected?.id);
    setNameError(undefined);
    setAmountError(undefined);
  }, [visible, initialDate, initialChipId, chips, initialExpense]);

  const amountPreview = parseAmountInput(amountText);
  const verb = initialExpense ? 'UPDATE' : 'SAVE';
  const primaryLabel = amountPreview.ok
    ? `${verb} ${formatPeso(amountPreview.value)}`
    : `${verb} EXPENSE`;

  const applyChip = (chip: QuickChip) => {
    const alreadySelected = chipId === chip.id;
    setChipId(alreadySelected ? undefined : chip.id);
    setName(alreadySelected ? '' : chip.label);
    setAmountText(alreadySelected ? '' : chip.amount === null ? '' : toAmountInput(chip.amount));
    setNameError(undefined);
    setAmountError(undefined);
  };

  const submit = () => {
    const parsedName = parseName(name);
    const parsedAmount = parseAmountInput(amountText);
    const parsedDate = parseDate(date);

    setNameError(parsedName.ok ? undefined : parsedName.error);
    setAmountError(parsedAmount.ok ? undefined : parsedAmount.error);

    if (!parsedName.ok || !parsedAmount.ok || !parsedDate.ok) return;

    onSubmit({
      name: parsedName.value,
      amount: parsedAmount.value,
      date: parsedDate.value,
      ...(chipId ? { chipId } : {}),
    });
  };

  const today = todayISO();
  const yesterday = addDaysISO(today, -1);
  const presets: DatePreset[] = [
    { label: 'TODAY', date: today },
    { label: 'YESTERDAY', date: yesterday },
  ];
  const describeExpenseDate = (iso: ISODate) =>
    iso === today ? 'TODAY' : iso === yesterday ? 'YESTERDAY' : iso < today ? 'EARLIER' : 'UPCOMING';

  return (
    <NeoModal
      visible={visible}
      onClose={onClose}
      title={initialExpense ? 'EDIT EXPENSE' : 'NEW EXPENSE'}
      subtitle={
        initialExpense ? 'UPDATE THIS RECEIPT' : 'MONEY LEAVING YOUR POCKET'
      }
      footer={
        <>
          <NeoButton label={primaryLabel} onPress={submit} fullWidth size="lg" />
          <NeoButton label="Cancel" variant="surface" size="sm" onPress={onClose} fullWidth />
        </>
      }>
      {chips.length > 0 ? (
        <View style={styles.chipsBlock}>
          <NeoText variant="label" color="#4A4A4A">
            QUICK FILL
          </NeoText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.chipsRow}>
            {chips.map((chip) => (
              <NeoChip
                key={chip.id}
                label={chip.label}
                amount={chip.amount}
                selected={chipId === chip.id}
                onPress={() => applyChip(chip)}
                accessibilityHint="Fills the name and amount for you"
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <NeoInput
        label="WHAT DID YOU SPEND ON?"
        value={name}
        onChangeText={(next) => {
          setName(next);
          if (nameError) setNameError(undefined);
          if (chipId) setChipId(undefined);
        }}
        placeholder="Jollibee, jeepney fare, load…"
        autoCapitalize="sentences"
        maxLength={MAX_NAME_LENGTH}
        autoFocus={chips.length === 0}
        error={nameError}
        returnKeyType="next"
      />

      <NeoInput
        label="HOW MUCH?"
        value={amountText}
        onChangeText={(next) => {
          setAmountText(next);
          if (amountError) setAmountError(undefined);
        }}
        prefix="₱"
        placeholder="0.00"
        keyboardType="decimal-pad"
        error={amountError}
        helper="TWO DECIMALS MAX — CENTAVOS ARE KEPT EXACTLY."
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <DatePickerField
        label="WHEN?"
        value={date}
        onChange={setDate}
        presets={presets}
        describeDate={describeExpenseDate}
      />
    </NeoModal>
  );
}

const styles = StyleSheet.create({
  chipsBlock: {
    gap: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
});
