/**
 * The Vault tab: one hero number, a strip of quick-add chips, the expense
 * ledger and the debt ledger. Everything on this screen is derived from the
 * same starting balance, so a single edit ripples through every figure.
 */
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoChip } from '@/components/neo/neo-chip';
import { NeoPage } from '@/components/neo/neo-page';
import { NeoSection } from '@/components/neo/neo-section';
import { NeoText } from '@/components/neo/neo-text';
import { BalanceEditor } from '@/components/vault/balance-editor';
import { ChipEditor, MAX_CHIPS } from '@/components/vault/chip-editor';
import { DebtComposer } from '@/components/vault/debt-composer';
import { DebtLedger } from '@/components/vault/debt-ledger';
import { ExpenseComposer } from '@/components/vault/expense-composer';
import { ExpenseList } from '@/components/vault/expense-list';
import { MoneyHero } from '@/components/vault/money-hero';
import { SpendingSummary } from '@/components/vault/spending-summary';
import { DEFAULT_QUICK_CHIPS } from '@/constants/palettes';
import { useFinance } from '@/context/store';
import { useTheme } from '@/context/ui-theme';
import { formatFullDate, todayISO } from '@/lib/date';
import { pluralize } from '@/lib/format';
import type { Debt, Expense, QuickChip } from '@/types';

export default function VaultScreen() {
  const { state, summary, actions } = useFinance();
  const { palette } = useTheme();

  const [balanceOpen, setBalanceOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [chipsOpen, setChipsOpen] = useState(false);
  const [debtOpen, setDebtOpen] = useState(false);
  const [initialChipId, setInitialChipId] = useState<string | undefined>(undefined);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);

  const openExpense = (chip?: QuickChip) => {
    setEditingExpense(null);
    setInitialChipId(chip?.id);
    setExpenseOpen(true);
  };

  const openExpenseForEdit = (expense: Expense) => {
    setInitialChipId(undefined);
    setEditingExpense(expense);
    setExpenseOpen(true);
  };

  const openDebt = () => {
    setEditingDebt(null);
    setDebtOpen(true);
  };

  const openDebtForEdit = (debt: Debt) => {
    setEditingDebt(debt);
    setDebtOpen(true);
  };

  const restoreStarterChips = () => {
    let room = MAX_CHIPS - state.quickChips.length;
    const existing = new Set(state.quickChips.map((chip) => chip.label));

    DEFAULT_QUICK_CHIPS.forEach((chip) => {
      if (room <= 0 || existing.has(chip.label)) return;
      actions.addChip({ label: chip.label, amount: chip.amount });
      existing.add(chip.label);
      room -= 1;
    });
  };

  const unpaidCount = state.debts.filter((debt) => !debt.paid).length;

  return (
    <>
      <NeoPage>
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <NeoText variant="display">KATCHING</NeoText>
            <NeoText variant="caption" color="#4A4A4A" style={styles.dateLine}>
              {formatFullDate(todayISO())}
            </NeoText>
          </View>
          <NeoText variant="label" color="#4A4A4A">
            {pluralize(state.expenses.length, 'EXPENSE')}
          </NeoText>
        </View>

        <MoneyHero
          summary={summary}
          unpaidCount={unpaidCount}
          onEditBalance={() => setBalanceOpen(true)}
        />

        <SpendingSummary
          expenses={state.expenses}
          chips={state.quickChips}
        />

        <NeoSection
          title="QUICK ADD"
          caption="TAP A CHIP TO PRE-FILL AN EXPENSE"
          action={
            <NeoButton
              label="Edit chips"
              size="sm"
              variant="surface"
              onPress={() => setChipsOpen(true)}
            />
          }>
          {state.quickChips.length === 0 ? (
            <NeoText variant="body" color="#4A4A4A">
              No chips yet. Add one so logging food or fare takes two taps.
            </NeoText>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}>
              {state.quickChips.map((chip) => (
                <NeoChip
                  key={chip.id}
                  label={chip.label}
                  amount={chip.amount}
                  onPress={() => openExpense(chip)}
                  accessibilityHint="Opens a new expense with this chip filled in"
                />
              ))}
            </ScrollView>
          )}
        </NeoSection>

        <NeoButton
          label="Add expense"
          size="lg"
          fullWidth
          onPress={() => openExpense()}
          icon={<Plus size={18} color={palette.accentInk} strokeWidth={3} />}
        />

        <NeoSection
          title="EXPENSES"
          caption={
            state.expenses.length === 0
              ? 'EVERYTHING YOU SPEND LANDS HERE'
              : 'GROUPED BY DAY · TAP THE BIN TO DELETE'
          }>
          <ExpenseList
            expenses={state.expenses}
            chips={state.quickChips}
            onEdit={openExpenseForEdit}
            onDelete={actions.deleteExpense}
          />
        </NeoSection>

        <NeoSection
          title="DEBT LEDGER"
          caption="UNPAID DEBTS ARE SUBTRACTED FROM SAFE TO SPEND">
          <DebtLedger
            debts={state.debts}
            notificationsEnabled={state.settings.notificationsEnabled}
            onAdd={openDebt}
            onEdit={openDebtForEdit}
            onTogglePaid={(id) => {
              void actions.toggleDebtPaid(id);
            }}
            onDelete={(id) => {
              void actions.deleteDebt(id);
            }}
          />
        </NeoSection>
      </NeoPage>

      <BalanceEditor
        visible={balanceOpen}
        current={summary.startingBalance}
        onClose={() => setBalanceOpen(false)}
        onSave={(amount) => actions.setStartingBalance(amount)}
      />

      <ExpenseComposer
        visible={expenseOpen}
        chips={state.quickChips}
        initialChipId={initialChipId}
        initialExpense={editingExpense}
        onClose={() => {
          setExpenseOpen(false);
          setEditingExpense(null);
        }}
        onSubmit={(draft) => {
          if (editingExpense) {
            actions.updateExpense(editingExpense.id, draft);
          } else {
            actions.addExpense(draft);
          }
          setExpenseOpen(false);
          setEditingExpense(null);
        }}
      />

      <DebtComposer
        visible={debtOpen}
        initialDebt={editingDebt}
        onClose={() => {
          setDebtOpen(false);
          setEditingDebt(null);
        }}
        onSubmit={(draft) => {
          if (editingDebt) {
            void actions.updateDebt(editingDebt.id, draft);
          } else {
            void actions.addDebt(draft);
          }
          setDebtOpen(false);
          setEditingDebt(null);
        }}
      />

      <ChipEditor
        visible={chipsOpen}
        chips={state.quickChips}
        onClose={() => setChipsOpen(false)}
        onAdd={actions.addChip}
        onUpdate={actions.updateChip}
        onDelete={actions.deleteChip}
        onRestoreDefaults={restoreStarterChips}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  dateLine: {
    marginTop: 2,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
    paddingRight: 8,
  },
});
