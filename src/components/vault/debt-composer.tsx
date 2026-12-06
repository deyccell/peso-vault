/**
 * Records a debt: who, how much, the exact day it is owed, direction (I owe /
 * owed to me), when to be reminded, and whether it repeats monthly.
 *
 * The due date uses the shared printed month picker (the same one the expense
 * sheet uses), and the reminder is a real local alarm — not a label. Turning it
 * off stores `reminderTime: null`, which cancels both scheduled triggers.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoReminder } from '@/components/neo/neo-reminder';
import { NeoSegmented } from '@/components/neo/neo-segmented';
import { NeoText } from '@/components/neo/neo-text';
import { NeoToggle } from '@/components/neo/neo-toggle';
import { DatePickerField, type DatePreset } from '@/components/vault/date-picker-field';
import {
  addDaysISO,
  DEFAULT_REMINDER_TIME,
  isValidClock,
  todayISO,
} from '@/lib/date';
import { toAmountInput } from '@/lib/format';
import { describeAlertPlan } from '@/lib/notifications';
import { MAX_NAME_LENGTH, parseAmountInput, parseDate, parseName } from '@/lib/validation';
import type { Debt, DebtDirection, ISODate } from '@/types';

export type DebtDraft = {
  person: string;
  amount: number;
  dueDate: ISODate;
  /** `null` = the user switched reminders off for this debt. */
  reminderTime: string | null;
  /** 'owe' (default) subtracts from Safe to Spend; 'owed' is money coming to you. */
  direction: DebtDirection;
  /** When true, marking paid auto-creates next month's copy. */
  repeatMonthly: boolean;
};

export type DebtComposerProps = {
  visible: boolean;
  initialDate?: ISODate;
  /** When set, the sheet edits this debt instead of creating a new one. */
  initialDebt?: Debt | null;
  onClose: () => void;
  onSubmit: (draft: DebtDraft) => void;
};

export function DebtComposer({
  visible,
  initialDate,
  initialDebt,
  onClose,
  onSubmit,
}: DebtComposerProps) {
  const [person, setPerson] = useState('');
  const [amountText, setAmountText] = useState('');
  const [dueDate, setDueDate] = useState<ISODate>(() => initialDate ?? todayISO());
  const [reminderOn, setReminderOn] = useState(true);
  const [reminderTime, setReminderTime] = useState(DEFAULT_REMINDER_TIME);
  const [direction, setDirection] = useState<DebtDirection>('owe');
  const [repeatMonthly, setRepeatMonthly] = useState(false);
  const [personError, setPersonError] = useState<string | undefined>(undefined);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!visible) return;

    if (initialDebt) {
      const hasReminder = initialDebt.reminderTime !== null;
      setPerson(initialDebt.person);
      setAmountText(toAmountInput(initialDebt.amount));
      setDueDate(initialDebt.dueDate);
      setReminderOn(hasReminder);
      setReminderTime(
        isValidClock(initialDebt.reminderTime)
          ? initialDebt.reminderTime
          : DEFAULT_REMINDER_TIME,
      );
      setDirection(initialDebt.direction ?? 'owe');
      setRepeatMonthly(Boolean(initialDebt.repeatMonthly));
      setPersonError(undefined);
      setAmountError(undefined);
      return;
    }

    setPerson('');
    setAmountText('');
    setDueDate(initialDate ?? todayISO());
    setReminderOn(true);
    setReminderTime(DEFAULT_REMINDER_TIME);
    setDirection('owe');
    setRepeatMonthly(false);
    setPersonError(undefined);
    setAmountError(undefined);
  }, [visible, initialDate, initialDebt]);

  const submit = () => {
    const parsedPerson = parseName(person);
    const parsedAmount = parseAmountInput(amountText);
    const parsedDate = parseDate(dueDate);

    setPersonError(parsedPerson.ok ? undefined : parsedPerson.error);
    setAmountError(parsedAmount.ok ? undefined : parsedAmount.error);

    if (!parsedPerson.ok || !parsedAmount.ok || !parsedDate.ok) return;

    onSubmit({
      person: parsedPerson.value,
      amount: parsedAmount.value,
      dueDate: parsedDate.value,
      reminderTime: reminderOn ? reminderTime : null,
      direction,
      repeatMonthly,
    });
  };

  const today = todayISO();
  const presets: DatePreset[] = [
    { label: 'TODAY', date: today },
    { label: '+1 WEEK', date: addDaysISO(today, 7) },
    { label: '+1 MONTH', date: addDaysISO(today, 30) },
  ];

  const isOwed = direction === 'owed';

  return (
    <NeoModal
      visible={visible}
      onClose={onClose}
      title={initialDebt ? 'EDIT DEBT' : 'NEW DEBT'}
      subtitle={isOwed ? 'MONEY SOMEONE OWES YOU' : 'MONEY YOU OWE SOMEONE'}
      footer={
        <>
          <NeoButton
            label={initialDebt ? 'Update debt' : 'Save debt'}
            onPress={submit}
            fullWidth
            size="lg"
          />
          <NeoButton label="Cancel" variant="surface" size="sm" onPress={onClose} fullWidth />
        </>
      }>
      <NeoInput
        label="WHO?"
        value={person}
        onChangeText={(next) => {
          setPerson(next);
          if (personError) setPersonError(undefined);
        }}
        placeholder={isOwed ? "Your cousin, your landlord…" : "Ate Mia, Globe, landlord…"}
        autoCapitalize="words"
        maxLength={MAX_NAME_LENGTH}
        error={personError}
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
        helper={isOwed ? 'THEY WILL PAY YOU BACK.' : 'RESERVED FROM SAFE TO SPEND UNTIL PAID.'}
      />

      <NeoSegmented
        label="DIRECTION"
        value={direction}
        options={[
          { value: 'owe', label: 'I OWE' },
          { value: 'owed', label: 'OWES ME' },
        ]}
        onChange={(value) => setDirection(value as DebtDirection)}
      />

      <DatePickerField
        label="DUE DATE"
        value={dueDate}
        onChange={setDueDate}
        presets={presets}
      />

      <NeoReminder
        label="DEBT REMINDER"
        enabled={reminderOn}
        time={reminderTime}
        onToggle={setReminderOn}
        onChangeTime={setReminderTime}
        hint={describeAlertPlan(dueDate, reminderOn ? reminderTime : null)}
        accessibilityLabel="Debt reminder"
      />

      <View style={styles.toggleRow}>
        <NeoText variant="caption" color="#4A4A4A" style={styles.toggleLabel}>
          REPEAT MONTHLY
        </NeoText>
        <NeoToggle
          value={repeatMonthly}
          onChange={setRepeatMonthly}
          labelOn="YES"
          labelOff="NO"
          accessibilityLabel="Repeat monthly"
        />
      </View>

      <NeoText variant="caption" color="#3A3A3A">
        ALERTS FIRE AT THE TIME ABOVE, THE DAY BEFORE AND ON THE DUE DATE.
      </NeoText>
    </NeoModal>
  );
}

const styles = StyleSheet.create({
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderColor: '#111111',
    borderWidth: 3,
    borderRadius: 6,
  },
  toggleLabel: {
    flex: 1,
  },
});
