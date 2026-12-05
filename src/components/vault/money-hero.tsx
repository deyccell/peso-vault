/**
 * The Vault hero. One black block, one number that matters.
 *
 * Hierarchy is deliberate:
 *   1. Safe to Spend is the largest element and the only colored panel.
 *   2. Total cash is the second read (it's editable).
 *   3. Money left / spent / unpaid debts are supporting facts in a printed strip.
 */
import { Pencil } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoCard } from '@/components/neo/neo-card';
import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import { formatPeso, pluralize } from '@/lib/format';
import type { MoneySummary } from '@/types';

export type MoneyHeroProps = {
  summary: MoneySummary;
  unpaidCount: number;
  onEditBalance: () => void;
};

export function MoneyHero({ summary, unpaidCount, onEditBalance }: MoneyHeroProps) {
  const { palette, radius, borderWidth, ink, shadow } = useTheme();
  const negative = summary.safeToSpend < 0;
  const safeBg = negative ? palette.danger : palette.accent;
  const safeFg = negative ? '#FFFFFF' : palette.accentInk;

  return (
    <NeoCard
      padded={false}
      shadowDepth={shadow}
      style={[styles.hero, { backgroundColor: ink, borderColor: ink, borderRadius: radius }]}
      accessibilityLabel={`Total cash ${formatPeso(summary.startingBalance)}. Money left ${formatPeso(
        summary.moneyLeft,
      )}. Safe to spend ${formatPeso(summary.safeToSpend)}.`}>
      <View style={styles.topRow}>
        <View style={styles.flex}>
          <NeoText variant="label" color="#FFFFFF">
            TOTAL CASH
          </NeoText>
          <NeoText variant="display" color="#FFFFFF" style={styles.cashValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatPeso(summary.startingBalance)}
          </NeoText>
        </View>

        <NeoButton
          label="Edit total cash"
          iconOnly
          size="sm"
          variant="surface"
          onPress={onEditBalance}
          icon={<Pencil size={16} color={ink} strokeWidth={3} />}
        />
      </View>

      <View
        style={[
          styles.metrics,
          {
            backgroundColor: palette.surface,
            borderColor: ink,
            borderWidth,
            borderRadius: radius,
          },
        ]}>
        <Metric label="MONEY LEFT" value={formatPeso(summary.moneyLeft)} />
        <View style={[styles.divider, { backgroundColor: ink, width: 2 }]} />
        <Metric label="SPENT" value={formatPeso(summary.spent)} />
        <View style={[styles.divider, { backgroundColor: ink, width: 2 }]} />
        <Metric label="UNPAID" value={formatPeso(summary.unpaidDebt)} />
      </View>

      <View
        style={[
          styles.safePanel,
          {
            backgroundColor: safeBg,
            borderColor: ink,
            borderWidth,
            borderRadius: radius,
            shadowColor: ink,
            shadowOffset: { width: 3, height: 3 },
            shadowOpacity: 1,
            shadowRadius: 0,
          },
        ]}>
        <NeoText variant="label" color={safeFg}>
          SAFE TO SPEND
        </NeoText>
        <NeoText
          variant="display"
          color={safeFg}
          style={styles.safeValue}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {formatPeso(summary.safeToSpend)}
        </NeoText>
        <NeoText variant="caption" color={safeFg} style={styles.safeCaption}>
          {negative
            ? `OVER BUDGET BY ${formatPeso(Math.abs(summary.safeToSpend))}`
            : unpaidCount > 0
              ? `${pluralize(unpaidCount, 'UNPAID DEBT')} SET ASIDE`
              : 'NO UNPAID DEBTS · ALL CLEAR'}
        </NeoText>
      </View>
    </NeoCard>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  const { palette } = useTheme();
  return (
    <View style={styles.metric}>
      <NeoText variant="caption" color="#4A4A4A" style={styles.metricLabel}>
        {label}
      </NeoText>
      <NeoText variant="mono" color={palette.ink} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </NeoText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: 16,
    gap: 14,
  },
  flex: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  cashValue: {
    marginTop: 2,
    fontSize: 30,
    lineHeight: 34,
  },
  metrics: {
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
  },
  metric: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 2,
  },
  metricLabel: {
    letterSpacing: 0.8,
  },
  divider: {
    alignSelf: 'stretch',
  },
  safePanel: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 2,
  },
  safeValue: {
    fontSize: 32,
    lineHeight: 36,
  },
  safeCaption: {
    letterSpacing: 0.7,
    marginTop: 2,
  },
});
