/**
 * Compact collapsible spending breakdown for the Vault.
 *
 * Collapsed by default: shows only "THIS MONTH'S BREAKDOWN" with the top
 * category and total spent. Tapping expands a horizontal Neo-Brutalist
 * stacked bar with the top 3 categories so the main screen stays airy unless
 * the user wants to inspect their spending.
 */
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import { formatPeso, roundPeso } from '@/lib/format';
import type { Expense } from '@/types';
import type { QuickChip } from '@/types';

type CategoryTotal = {
  label: string;
  amount: number;
};

function categorizeExpenses(
  expenses: Expense[],
  chips: QuickChip[],
): CategoryTotal[] {
  const chipMap = new Map(chips.map((c) => [c.id, c.label]));
  const totals = new Map<string, number>();

  expenses.forEach((expense) => {
    const label = expense.chipId && chipMap.get(expense.chipId)
      ? chipMap.get(expense.chipId)!
      : expense.name;
    totals.set(label, (totals.get(label) ?? 0) + expense.amount);
  });

  return Array.from(totals.entries())
    .map(([label, amount]) => ({ label, amount: roundPeso(amount) }))
    .sort((a, b) => b.amount - a.amount);
}

export type SpendingSummaryProps = {
  expenses: Expense[];
  chips: QuickChip[];
};

export function SpendingSummary({ expenses, chips }: SpendingSummaryProps) {
  const { palette, borderWidth, radius, ink } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const categories = categorizeExpenses(expenses, chips);
  const total = roundPeso(categories.reduce((sum, c) => sum + c.amount, 0));
  const top3 = categories.slice(0, 3);

  if (expenses.length === 0) {
    return null;
  }

  const barStyles = {
    bar: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      paddingHorizontal: 12,
      paddingVertical: 10,
      backgroundColor: palette.surface,
      borderColor: ink,
      borderWidth,
      borderRadius: radius,
    },
    barContent: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      gap: 10,
    },
    barRight: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 6,
    },
    panel: {
      padding: 12,
      gap: 10,
      backgroundColor: palette.inset,
      borderColor: ink,
      borderWidth,
      borderRadius: radius,
    },
    barRow: {
      flexDirection: 'row' as const,
      gap: 8,
    },
    barLabels: {
      flex: 1,
      gap: 4,
    },
    labelCell: {
      gap: 2,
    },
    stackedBar: {
      flexDirection: 'row' as const,
      height: 24,
      borderColor: ink,
      borderWidth,
      borderRadius: radius,
      overflow: 'hidden' as const,
    },
    barSegment: {
      height: 24,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    barSegmentRemainder: {
      flex: 1,
      height: 24,
      backgroundColor: palette.bg,
    },
    footnote: {
      textAlign: 'center' as const,
    },
  } as const;

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={
          expanded ? 'Hide spending breakdown' : 'Show spending breakdown'
        }
        style={barStyles.bar}>
        <View style={barStyles.barContent}>
          <NeoText variant="heading">THIS MONTH'S BREAKDOWN</NeoText>
          <View style={barStyles.barRight}>
            <NeoText variant="mono">
              {categories.length > 0 ? formatPeso(categories[0].amount) : '₱0'}
            </NeoText>
            <NeoText variant="caption" color="#4A4A4A">
              TOP · {formatPeso(total)} TOTAL
            </NeoText>
            {expanded ? (
              <ChevronUp size={16} color={ink} strokeWidth={3} />
            ) : (
              <ChevronDown size={16} color={ink} strokeWidth={3} />
            )}
          </View>
        </View>
      </Pressable>

      {expanded && categories.length > 0 ? (
        <View style={barStyles.panel}>
          <View style={barStyles.barRow}>
            <View style={barStyles.barLabels}>
              {top3.map((cat, i) => (
                <View key={i} style={barStyles.labelCell}>
                  <NeoText variant="caption" color="#3A3A3A" numberOfLines={1}>
                    {cat.label}
                  </NeoText>
                  <NeoText variant="caption" color="#4A4A4A">
                    {formatPeso(cat.amount)}
                  </NeoText>
                </View>
              ))}
            </View>
            <View style={barStyles.stackedBar}>
              {top3.map((cat, i) => {
                const pct = total > 0 ? (cat.amount / total) * 100 : 0;
                return (
                  <View
                    key={i}
                    style={[
                      barStyles.barSegment,
                      {
                        width: `${pct}%`,
                        backgroundColor:
                          i === 0 ? palette.accent : i === 1 ? palette.alt : palette.highlight,
                        borderColor: ink,
                        borderWidth: 1.5,
                      },
                    ]}>
                    <NeoText
                      variant="caption"
                      color={i === 0 ? palette.accentInk : ink}
                      numberOfLines={1}>
                      {Math.round(pct)}%
                    </NeoText>
                  </View>
                );
              })}
              <View style={barStyles.barSegmentRemainder} />
            </View>
          </View>
          <NeoText variant="caption" color="#3A3A3A" style={barStyles.footnote}>
            TOP {top3.length} CATEGORIES · TAP ABOVE TO COLLAPSE
          </NeoText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
});
