/**
 * Records a debt: who, how much, and the exact day the money is owed.
 *
 * The due date is chosen from a printed month grid rather than a native wheel,
 * because the app's whole visual language is a stack of stamped paper. Past
 * days stay selectable — logging an already-late debt is legitimate.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoChip } from '@/components/neo/neo-chip';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import {
  addDaysISO,
  addMonths,
  buildMonthMatrix,
  dueLabel,
  formatDayLabel,
  formatMonthYear,
  parseISODate,
  todayISO,
  WEEKDAYS_MINI,
} from '@/lib/date';
import { MAX_NAME_LENGTH, parseAmountInput, parseDate, parseName } from '@/lib/validation';
import type { ISODate } from '@/types';

export type DebtDraft = {
  person: string;
  amount: number;
  dueDate: ISODate;
};

export type DebtComposerProps = {
  visible: boolean;
  initialDate?: ISODate;
  onClose: () => void;
  onSubmit: (draft: DebtDraft) => void;
};

type MonthView = { year: number; month: number };

function monthOf(iso: ISODate): MonthView {
  const date = parseISODate(iso) ?? new Date();
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function DebtComposer({ visible, initialDate, onClose, onSubmit }: DebtComposerProps) {
  const { palette, radius, borderWidth, ink } = useTheme();
  const [person, setPerson] = useState('');
  const [amountText, setAmountText] = useState('');
  const [dueDate, setDueDate] = useState<ISODate>(() => initialDate ?? todayISO());
  const [view, setView] = useState<MonthView>(() => monthOf(initialDate ?? todayISO()));
  const [gridOpen, setGridOpen] = useState(false);
  const [personError, setPersonError] = useState<string | undefined>(undefined);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!visible) return;
    const start = initialDate ?? todayISO();
    setPerson('');
    setAmountText('');
    setDueDate(start);
    setView(monthOf(start));
    setGridOpen(false);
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
    });
  };

  const pick = (iso: ISODate) => {
    setDueDate(iso);
    setGridOpen(false);
  };

  const cells = buildMonthMatrix(view.year, view.month);
  const today = todayISO();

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

      <View style={styles.dateBlock}>
        <View style={styles.sectionHead}>
          <NeoText variant="label" color="#4A4A4A">
            DUE DATE
          </NeoText>
          <NeoText variant="caption" color="#4A4A4A">
            {dueLabel(dueDate)}
          </NeoText>
        </View>

        <Pressable
          onPress={() => setGridOpen((open) => !open)}
          accessibilityRole="button"
          accessibilityLabel={`Due date ${formatDayLabel(dueDate)}`}
          accessibilityHint="Opens the month calendar"
          style={[
            styles.dateField,
            {
              backgroundColor: palette.surface,
              borderColor: ink,
              borderWidth,
              borderRadius: radius,
            },
          ]}>
          <View style={styles.flex}>
            <NeoText variant="heading">
              {formatDayLabel(dueDate)}
              {parseISODate(dueDate)?.getFullYear() !== new Date().getFullYear()
                ? ` ${parseISODate(dueDate)?.getFullYear()}`
                : ''}
            </NeoText>
            <NeoText variant="caption" color="#4A4A4A">
              {gridOpen ? 'TAP A DAY BELOW' : 'TAP TO CHANGE'}
            </NeoText>
          </View>
          <ChevronRight
            size={18}
            color={ink}
            strokeWidth={3}
            style={gridOpen ? styles.chevronOpen : undefined}
          />
        </Pressable>

        <View style={styles.presets}>
          <NeoChip label="TODAY" onPress={() => pick(today)} />
          <NeoChip label="+1 WEEK" onPress={() => pick(addDaysISO(today, 7))} />
          <NeoChip label="+1 MONTH" onPress={() => pick(addDaysISO(today, 30))} />
        </View>

        {gridOpen ? (
          <View
            style={[
              styles.calendar,
              {
                backgroundColor: palette.inset,
                borderColor: ink,
                borderWidth,
                borderRadius: radius,
              },
            ]}>
            <View style={styles.monthRow}>
              <NeoButton
                label="Previous month"
                iconOnly
                size="sm"
                variant="surface"
                onPress={() =>
                  setView((current) => addMonths(current.year, current.month, -1))
                }
                icon={<ChevronLeft size={16} color={ink} strokeWidth={3} />}
              />
              <NeoText variant="label" numberOfLines={1} adjustsFontSizeToFit>
                {formatMonthYear(view.year, view.month)}
              </NeoText>
              <NeoButton
                label="Next month"
                iconOnly
                size="sm"
                variant="surface"
                onPress={() => setView((current) => addMonths(current.year, current.month, 1))}
                icon={<ChevronRight size={16} color={ink} strokeWidth={3} />}
              />
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS_MINI.map((day, index) => (
                <View key={`${day}-${index}`} style={styles.cellWrap}>
                  <NeoText variant="caption" align="center" color="#4A4A4A">
                    {day}
                  </NeoText>
                </View>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((iso, index) => {
                if (!iso) {
                  return <View key={`blank-${index}`} style={styles.cellWrap} />;
                }
                const selected = iso === dueDate;
                const isTodayCell = iso === today;

                return (
                  <View key={iso} style={styles.cellWrap}>
                    <Pressable
                      onPress={() => pick(iso)}
                      accessibilityRole="button"
                      accessibilityLabel={formatDayLabel(iso)}
                      accessibilityState={{ selected }}
                      style={[
                        styles.cell,
                        {
                          backgroundColor: selected ? palette.accent : palette.surface,
                          borderColor: ink,
                          borderWidth: isTodayCell || selected ? 2 : 1,
                        },
                      ]}>
                      <NeoText
                        variant="mono"
                        color={selected ? palette.accentInk : ink}
                        align="center">
                        {Number(iso.slice(8, 10))}
                      </NeoText>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    </NeoModal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  dateBlock: {
    gap: 8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  chevronOpen: {
    transform: [{ rotate: '90deg' }],
  },
  presets: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  calendar: {
    padding: 8,
    gap: 4,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
    paddingBottom: 4,
  },
  weekRow: {
    flexDirection: 'row',
    paddingHorizontal: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 1,
  },
  cellWrap: {
    width: `${100 / 7}%`,
    padding: 2,
  },
  cell: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
