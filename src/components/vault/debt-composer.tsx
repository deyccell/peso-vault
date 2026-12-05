/**
 * Records a debt: who, how much, the exact day it is owed, and when to be
 * reminded.
 *
 * The due date uses the shared printed month picker (the same one the expense
 * sheet uses), and the reminder is a real local alarm — not a label. Turning it
 * off stores `reminderTime: null`, which cancels both scheduled triggers.
 */
import { useEffect, useState } from 'react';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoReminder } from '@/components/neo/neo-reminder';
import { NeoText } from '@/components/neo/neo-text';
import { DatePickerField, type DatePreset } from '@/components/vault/date-picker-field';
import {
  addDaysISO,
  DEFAULT_REMINDER_TIME,
  todayISO,
} from '@/lib/date';
import { describeAlertPlan } from '@/lib/notifications';
import { MAX_NAME_LENGTH, parseAmountInput, parseDate, parseName } from '@/lib/validation';
import type { ISODate } from '@/types';

export type DebtDraft = {
  person: string;
  amount: number;
  dueDate: ISODate;
  /** `null` = the user switched reminders off for this debt. */
  reminderTime: string | null;
};

export type DebtComposerProps = {
  visible: boolean;
  initialDate?: ISODate;
  onClose: () => void;
  onSubmit: (draft: DebtDraft) => void;
};

export function DebtComposer({ visible, initialDate, onClose, onSubmit }: DebtComposerProps) {
  const [person, setPerson] = useState('');
  const [amountText, setAmountText] = useState('');
  const [dueDate, setDueDate] = useState<ISODate>(() => initialDate ?? todayISO());
  const [reminderOn, setReminderOn] = useState(true);
  const [reminderTime, setReminderTime] = useState(DEFAULT_REMINDER_TIME);
  const [personError, setPersonError] = useState<string | undefined>(undefined);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!visible) return;
    setPerson('');
    setAmountText('');
    setDueDate(initialDate ?? todayISO());
    setReminderOn(true);
    setReminderTime(DEFAULT_REMINDER_TIME);
    setPersonError(undefined);
    setAmountError(undefined);
  }, [visible, initialDate]);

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
    });
  };

  const today = todayISO();
  const presets: DatePreset[] = [
    { label: 'TODAY', date: today },
    { label: '+1 WEEK', date: addDaysISO(today, 7) },
    { label: '+1 MONTH', date: addDaysISO(today, 30) },
  ];

  return (
    <NeoModal
      visible={visible}
      onClose={onClose}
      title="NEW DEBT"
      subtitle="MONEY YOU OWE SOMEONE"
      footer={
        <>
          <NeoButton label="Save debt" onPress={submit} fullWidth size="lg" />
          <NeoButton label="Cancel" variant="surface" size="sm" onPress={onClose} fullWidth />
        </>
      }>
      <NeoInput
        label="WHO DO YOU OWE?"
        value={person}
        onChangeText={(next) => {
          setPerson(next);
          if (personError) setPersonError(undefined);
        }}
        placeholder="Ate Mia, Globe, landlord…"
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
        helper="THIS IS RESERVED FROM SAFE TO SPEND UNTIL MARKED PAID."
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

      <NeoText variant="caption" color="#3A3A3A">
        ALERTS FIRE AT THE TIME ABOVE, THE DAY BEFORE AND ON THE DUE DATE.
      </NeoText>
    </NeoModal>
  );
}
