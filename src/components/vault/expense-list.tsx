/**
 * Expenses grouped by day: the day, its subtotal, then the receipts.
 *
 * Deletion is a two-step action: the trash button opens a printed confirmation
 * that names the expense and its amount, so a fat-finger tap can be undone.
 */
import { Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoCard } from '@/components/neo/neo-card';
import { NeoEmpty } from '@/components/neo/neo-empty';
import { NeoModal } from '@/components/neo/neo-modal';
import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import { addDaysISO, formatDayLabel, todayISO } from '@/lib/date';
import { formatPeso, pluralize, roundPeso } from '@/lib/format';
import type { Expense, ISODate, QuickChip } from '@/types';

export type DayGroup = {
  date: ISODate;
  total: number;
  items: Expense[];
};

/**
 * Newest day first; inside a day, newest entry first (createdAt). Dates are
 * `YYYY-MM-DD`, so a plain string compare is a correct chronological compare.
 */
export function groupExpensesByDate(expenses: Expense[]): DayGroup[] {
  const buckets = new Map<ISODate, Expense[]>();

  expenses.forEach((expense) => {
    const bucket = buckets.get(expense.date);
    if (bucket) bucket.push(expense);
    else buckets.set(expense.date, [expense]);
  });

  return Array.from(buckets.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))
    .map(([date, items]) => ({
      date,
      total: roundPeso(items.reduce((sum, item) => sum + item.amount, 0)),
      items: [...items].sort((a, b) => b.createdAt - a.createdAt),
    }));
}

/** "TODAY" / "YESTERDAY" / "MON, DEC 8" */
function dayHeading(iso: ISODate): string {
  if (iso === todayISO()) return 'TODAY';
  if (iso === addDaysISO(todayISO(), -1)) return 'YESTERDAY';
  return formatDayLabel(iso);
}

export type ExpenseListProps = {
  expenses: Expense[];
  chips?: QuickChip[];
  /** Tapping a row opens the composer pre-filled for editing. */
  onEdit?: (expense: Expense) => void;
  onDelete: (id: string) => void;
};

export function ExpenseList({ expenses, chips = [], onEdit, onDelete }: ExpenseListProps) {
  const { palette, radius, borderWidth, ink } = useTheme();
  const [pending, setPending] = useState<Expense | null>(null);

  const groups = useMemo(() => groupExpensesByDate(expenses), [expenses]);
  const chipLabels = useMemo(() => {
    const map = new Map<string, string>();
    chips.forEach((chip) => map.set(chip.id, chip.label));
    return map;
  }, [chips]);

  if (expenses.length === 0) {
    return (
      <NeoEmpty
        title="NOTHING SPENT YET"
        message="Log your first expense and Money Left updates instantly."
      />
    );
  }

  return (
    <View style={styles.list}>
      {groups.map((group) => (
        <NeoCard key={group.date} padded={false} radius={radius} shadowDepth={3}>
          <View
            style={[
              styles.groupHeader,
              {
                backgroundColor: palette.inset,
                borderBottomColor: ink,
                borderBottomWidth: borderWidth,
                // Round only the header so the card itself can keep its shadow:
                // `overflow: 'hidden'` on the card would clip the hard shadow.
                borderTopLeftRadius: Math.max(0, radius - borderWidth),
                borderTopRightRadius: Math.max(0, radius - borderWidth),
              },
            ]}>
            <NeoText variant="label">{dayHeading(group.date)}</NeoText>
            <NeoText variant="mono">−{formatPeso(group.total)}</NeoText>
          </View>

          {group.items.map((expense, index) => (
            <View
              key={expense.id}
              style={[
                styles.row,
                index > 0
                  ? { borderTopColor: ink, borderTopWidth: 2 }
                  : null,
              ]}>
              <Pressable
                onPress={onEdit ? () => onEdit(expense) : undefined}
                disabled={!onEdit}
                accessibilityRole={onEdit ? 'button' : undefined}
                accessibilityLabel={onEdit ? `Edit ${expense.name}` : undefined}
                accessibilityHint={onEdit ? 'Opens the expense form to make changes' : undefined}
                style={styles.rowMain}>
                <View style={styles.rowText}>
                  <NeoText variant="heading" numberOfLines={1}>
                    {expense.name}
                  </NeoText>
                  {expense.chipId && chipLabels.get(expense.chipId) ? (
                    <View
                      style={[
                        styles.tag,
                        { borderColor: ink, borderWidth: 2, backgroundColor: palette.alt },
                      ]}>
                      <NeoText variant="caption" color={palette.altInk}>
                        {chipLabels.get(expense.chipId)}
                      </NeoText>
                    </View>
                  ) : null}
                </View>

                <NeoText variant="mono" numberOfLines={1}>
                  {formatPeso(expense.amount)}
                </NeoText>
              </Pressable>

              <Pressable
                onPress={() => setPending(expense)}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${expense.name}`}
                accessibilityHint="Asks for confirmation first"
                hitSlop={8}
                style={({ pressed }) => [
                  styles.deleteButton,
                  {
                    borderColor: ink,
                    borderWidth,
                    backgroundColor: pressed ? palette.danger : palette.surface,
                  },
                ]}>
                <Trash2 size={13} color={palette.ink} strokeWidth={3} />
              </Pressable>
            </View>
          ))}
        </NeoCard>
      ))}

      <NeoText variant="caption" color="#4A4A4A" align="center">
        {pluralize(expenses.length, 'EXPENSE')} LOGGED · SWIPE UP TO HIDE THE KEYBOARD
      </NeoText>

      <NeoModal
        visible={pending !== null}
        onClose={() => setPending(null)}
        title="DELETE EXPENSE?"
        subtitle="THIS CANNOT BE UNDONE"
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
              {pending.name}
            </NeoText>
            <NeoText variant="display" style={styles.confirmAmount}>
              {formatPeso(pending.amount)}
            </NeoText>
            <NeoText variant="caption" color="#3A3A3A">
              RECORDED {dayHeading(pending.date)}
            </NeoText>
          </View>
        ) : null}
      </NeoModal>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 14,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  tag: {
    alignSelf: 'flex-start',
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  deleteButton: {
    width: 34,
    height: 34,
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
