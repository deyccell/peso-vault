/**
 * The debt ledger.
 *
 * Every row answers four questions without a tap: who, how much, when, and
 * whether an alarm is actually armed. Unpaid debts sort to the top by due date
 * so the most urgent obligation is always the first thing you read.
 */
import { Bell, BellOff, Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoCard } from '@/components/neo/neo-card';
import { NeoEmpty } from '@/components/neo/neo-empty';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoSegmented } from '@/components/neo/neo-segmented';
import { NeoText } from '@/components/neo/neo-text';
import { NeoToggle } from '@/components/neo/neo-toggle';
import { useTheme } from '@/context/ui-theme';
import { dueLabel, formatClockLabel, formatShortDate, isPastDate, todayISO } from '@/lib/date';
import { formatPeso, pluralize, roundPeso } from '@/lib/format';
import { resolveReminderTime } from '@/lib/notifications';
import type { Debt, DebtDirection } from '@/types';

export type DebtLedgerProps = {
  debts: Debt[];
  notificationsEnabled: boolean;
  onAdd: () => void;
  onEdit?: (debt: Debt) => void;
  onTogglePaid: (id: string) => void;
  onDelete: (id: string) => void;
};

type DirectionFilter = 'all' | 'owe' | 'owed';

function byDueDateAsc(a: Debt, b: Debt): number {
  return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0;
}

/** Unpaid first (soonest due), then settled rows (most recent first). */
export function sortDebts(debts: Debt[]): Debt[] {
  const unpaid = debts.filter((debt) => !debt.paid).sort(byDueDateAsc);
  const paid = debts.filter((debt) => debt.paid).sort((a, b) => byDueDateAsc(b, a));
  return [...unpaid, ...paid];
}

function alarmCaption(debt: Debt, enabled: boolean): string {
  if (debt.paid) return 'ALARMS CLEARED';
  if (debt.reminderTime === null) return 'NO REMINDER FOR THIS DEBT';
  if (!enabled) return 'ALARMS OFF — ENABLE IN STUDIO';
  if (isPastDate(debt.dueDate)) return 'PAST DUE — NO FURTHER ALERTS';
  if (debt.notifications.reminderId || debt.notifications.dueDayId) {
    const clock = resolveReminderTime(debt.reminderTime) ?? '08:00';
    return `ALARM ARMED · 24H BEFORE + ${formatClockLabel(clock)}`;
  }
  return 'NO ALARM SCHEDULED';
}

function alarmArmed(debt: Debt, enabled: boolean): boolean {
  return (
    enabled &&
    !debt.paid &&
    debt.reminderTime !== null &&
    !isPastDate(debt.dueDate) &&
    Boolean(debt.notifications.reminderId || debt.notifications.dueDayId)
  );
}

export function DebtLedger({
  debts,
  notificationsEnabled,
  onAdd,
  onEdit,
  onTogglePaid,
  onDelete,
}: DebtLedgerProps) {
  const { palette, radius, borderWidth, ink } = useTheme();
  const [pending, setPending] = useState<Debt | null>(null);
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>('all');

  const sorted = useMemo(() => sortDebts(debts), [debts]);
  const filtered = useMemo(() => {
    if (directionFilter === 'all') return sorted;
    return sorted.filter((debt) => debt.direction === directionFilter);
  }, [sorted, directionFilter]);
  const unpaid = useMemo(() => filtered.filter((debt) => !debt.paid), [filtered]);
  const unpaidTotal = useMemo(
    () => roundPeso(unpaid.reduce((sum, debt) => sum + debt.amount, 0)),
    [unpaid],
  );
  const nextDue = unpaid[0];

  if (debts.length === 0) {
    return (
      <NeoEmpty
        title="NO DEBTS TRACKED"
        message="Log what you owe and Safe to Spend will reserve it automatically."
        action={<NeoButton label="Add debt" onPress={onAdd} fullWidth size="md" />}
      />
    );
  }

  return (
    <View style={styles.wrap}>
      <NeoSegmented
        label="FILTER"
        value={directionFilter}
        options={[
          { value: 'all', label: 'ALL' },
          { value: 'owe', label: 'I OWE' },
          { value: 'owed', label: 'OWES ME' },
        ]}
        onChange={(value) => setDirectionFilter(value as DirectionFilter)}
      />

      <NeoCard padded={false} radius={radius} shadowDepth={3}>
        <View
          style={[
            styles.header,
            {
              backgroundColor: palette.inset,
              borderBottomColor: ink,
              borderBottomWidth: borderWidth,
              borderTopLeftRadius: Math.max(0, radius - borderWidth),
              borderTopRightRadius: Math.max(0, radius - borderWidth),
            },
          ]}>
          <View style={styles.flex}>
            <NeoText variant="label">
              {unpaid.length === 0 ? 'ALL SETTLED' : `${pluralize(unpaid.length, 'UNPAID DEBT')}`}
            </NeoText>
            <NeoText variant="caption" color="#3A3A3A">
              {nextDue
                ? `NEXT: ${nextDue.person.toUpperCase()} · ${formatShortDate(nextDue.dueDate)}`
                : 'NOTHING RESERVED FROM SAFE TO SPEND'}
            </NeoText>
          </View>
          <NeoText variant="mono" numberOfLines={1} adjustsFontSizeToFit>
            {formatPeso(unpaidTotal)}
          </NeoText>
        </View>

        {filtered.map((debt, index) => {
          const overdue = !debt.paid && isPastDate(debt.dueDate);
          const armed = alarmArmed(debt, notificationsEnabled);
          const badgeBg = debt.paid
            ? palette.success
            : overdue
              ? palette.danger
              : debt.dueDate === todayISO()
                ? palette.highlight
                : palette.alt;
          const badgeFg = debt.paid
            ? ink
            : overdue
              ? '#FFFFFF'
              : debt.dueDate === todayISO()
                ? palette.highlightInk
                : palette.altInk;

          return (
            <View
              key={debt.id}
              style={[
                styles.row,
                index > 0 ? { borderTopColor: ink, borderTopWidth: 2 } : null,
                debt.paid ? styles.rowPaid : null,
              ]}>
              <Pressable
                onPress={onEdit ? () => onEdit(debt) : undefined}
                disabled={!onEdit}
                accessibilityRole={onEdit ? 'button' : undefined}
                accessibilityLabel={onEdit ? `Edit ${debt.person}'s debt` : undefined}
                style={styles.left}>
                <NeoText
                  variant="heading"
                  numberOfLines={1}
                  style={debt.paid ? styles.struck : undefined}>
                  {debt.person}
                </NeoText>

                {debt.direction === 'owed' ? (
                  <View
                    style={[
                      styles.owedBadge,
                      { borderColor: ink, backgroundColor: palette.alt },
                    ]}>
                    <NeoText variant="caption" color={palette.altInk}>
                      OWES YOU
                    </NeoText>
                  </View>
                ) : null}

                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: badgeBg, borderColor: ink, borderWidth: 2 },
                    ]}>
                    <NeoText variant="caption" color={badgeFg}>
                      {dueLabel(debt.dueDate, debt.paid)}
                    </NeoText>
                  </View>
                  <NeoText variant="caption" color="#3A3A3A">
                    {formatShortDate(debt.dueDate)}
                  </NeoText>
                </View>

                <View style={styles.alarmRow}>
                  {armed ? (
                    <Bell size={11} color={ink} strokeWidth={3} />
                  ) : (
                    <BellOff size={11} color="#6A6A6A" strokeWidth={3} />
                  )}
                  <NeoText
                    variant="caption"
                    color={armed ? '#2A2A2A' : '#6A6A6A'}
                    numberOfLines={2}
                    style={styles.alarmText}>
                    {alarmCaption(debt, notificationsEnabled)}
                  </NeoText>
                </View>
              </Pressable>

              <View style={styles.right}>
                <NeoText variant="mono" numberOfLines={1}>
                  {formatPeso(debt.amount)}
                </NeoText>

                <NeoToggle
                  value={debt.paid}
                  onChange={() => onTogglePaid(debt.id)}
                  labelOn="PAID"
                  labelOff="UNPAID"
                  accessibilityLabel={`Mark ${debt.person}'s debt as ${debt.paid ? 'unpaid' : 'paid'}`}
                />

                <Pressable
                  onPress={() => setPending(debt)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${debt.person}'s debt`}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.trash,
                    {
                      borderColor: ink,
                      borderWidth,
                      backgroundColor: pressed ? palette.danger : palette.surface,
                    },
                  ]}>
                  <Trash2 size={13} color={ink} strokeWidth={3} />
                </Pressable>
              </View>
            </View>
          );
        })}
      </NeoCard>

      <NeoButton label="Add debt" variant="secondary" fullWidth onPress={onAdd} />

      <NeoModal
        visible={pending !== null}
        onClose={() => setPending(null)}
        title="DELETE DEBT?"
        subtitle="SCHEDULED ALARMS ARE CANCELED TOO"
        footer={
          <>
            <NeoButton
              label="Yes, delete"
              variant="danger"
              fullWidth
              size="lg"
              onPress={() => {
                if (pending) onDelete(pending.id);
                setPending(null);
              }}
            />
            <NeoButton
              label="Keep it"
              variant="surface"
              fullWidth
              size="sm"
              onPress={() => setPending(null)}
            />
          </>
        }>
        {pending ? (
          <View
            style={[
              styles.confirmCard,
              { backgroundColor: palette.inset, borderColor: ink, borderWidth },
            ]}>
            <NeoText variant="heading" numberOfLines={2}>
              {pending.person}
            </NeoText>
            <NeoText variant="display" style={styles.confirmAmount}>
              {formatPeso(pending.amount)}
            </NeoText>
            <NeoText variant="caption" color="#3A3A3A">
              DUE {formatShortDate(pending.dueDate)} · {dueLabel(pending.dueDate, pending.paid)}
            </NeoText>
          </View>
        ) : null}
      </NeoModal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowPaid: {
    opacity: 0.62,
  },
  left: {
    flex: 1,
    gap: 5,
    paddingRight: 10,
  },
  right: {
    alignItems: 'flex-end',
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  alarmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  alarmText: {
    flex: 1,
  },
  owedBadge: {
    marginTop: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1.5,
    borderRadius: 3,
    alignSelf: 'flex-start',
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  trash: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCard: {
    padding: 14,
    gap: 4,
  },
  confirmAmount: {
    fontSize: 30,
    lineHeight: 34,
  },
});
