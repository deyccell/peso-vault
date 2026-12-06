/**
 * The single source of truth.
 *
 * State is a plain serializable object persisted to AsyncStorage (debounced),
 * mutated through an exhaustive reducer, and never trusted from disk without
 * sanitizing (see `lib/storage.ts`).
 *
 * Side effects that touch native APIs (notifications) live in the action layer,
 * not the reducer, so the reducer stays pure and replayable.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';

import { getPalette, INK, MAX_QUICK_CHIPS } from '@/constants/palettes';
import { createId } from '@/lib/id';
import { roundPeso } from '@/lib/format';
import {
  cancelDebtNotifications,
  cancelTaskNotification,
  configureNotificationChannel,
  reconcileDebtNotifications,
  reconcileTaskNotifications,
  requestNotificationPermission,
  scheduleDebtNotifications,
  scheduleTaskNotification,
} from '@/lib/notifications';
import { clearState, createInitialState, loadState, saveState } from '@/lib/storage';
import { addMonths, parseISODate } from '@/lib/date';
import type {
  Debt,
  DebtDirection,
  Expense,
  ISODate,
  MoneySummary,
  PersistedState,
  QuickChip,
  Settings,
  StoreAction,
  Task,
} from '@/types';

export type AddExpenseInput = {
  name: string;
  amount: number;
  date: ISODate;
  chipId?: string;
};

export type AddDebtInput = {
  person: string;
  amount: number;
  dueDate: ISODate;
  note?: string;
  /** `null` = alarms switched off for this debt. */
  reminderTime?: string | null;
  /** 'owe' (default) subtracts from Safe to Spend; 'owed' is money coming to you. */
  direction?: DebtDirection;
  /** When true, marking paid auto-creates next month's copy. */
  repeatMonthly?: boolean;
};

export type AddTaskInput = {
  title: string;
  date: ISODate;
  /** `null` = no reminder. */
  reminderTime?: string | null;
  /** When true, checking done auto-creates next month's copy. */
  repeatMonthly?: boolean;
};

export type AddChipInput = {
  label: string;
  amount: number | null;
};

export type FinanceActions = {
  setStartingBalance: (amount: number) => void;
  addExpense: (input: AddExpenseInput) => void;
  updateExpense: (id: string, input: AddExpenseInput) => void;
  deleteExpense: (id: string) => void;
  addDebt: (input: AddDebtInput) => Promise<void>;
  updateDebt: (id: string, input: AddDebtInput) => Promise<void>;
  toggleDebtPaid: (id: string) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  addTask: (input: AddTaskInput) => Promise<void>;
  updateTask: (id: string, input: AddTaskInput) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addChip: (input: AddChipInput) => void;
  updateChip: (id: string, input: AddChipInput) => void;
  deleteChip: (id: string) => void;
  /** Resolves `false` when the user denied notification permission. */
  updateSettings: (patch: Partial<Settings>) => Promise<boolean>;
  resetAll: () => Promise<void>;
};

type StoreContextValue = {
  state: PersistedState;
  hydrated: boolean;
  summary: MoneySummary;
  dispatch: Dispatch<StoreAction>;
  actions: FinanceActions;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function computeSummary(state: PersistedState): MoneySummary {
  const spent = roundPeso(
    state.expenses.reduce((total, expense) => total + expense.amount, 0),
  );
  // Only 'owe' debts reduce Safe to Spend. 'owed' debts are money coming to you.
  const unpaidDebt = roundPeso(
    state.debts.reduce(
      (total, debt) => (debt.paid || debt.direction === 'owed' ? total : total + debt.amount),
      0,
    ),
  );
  const paidDebt = roundPeso(
    state.debts.reduce((total, debt) => (debt.paid ? total + debt.amount : total), 0),
  );
  const moneyLeft = roundPeso(state.startingBalance - spent);

  return {
    startingBalance: state.startingBalance,
    spent,
    moneyLeft,
    unpaidDebt,
    paidDebt,
    // The headline metric: cash actually free to spend, not just cash on hand.
    safeToSpend: roundPeso(moneyLeft - unpaidDebt),
  };
}

export function financeReducer(state: PersistedState, action: StoreAction): PersistedState {
  switch (action.type) {
    case 'hydrate':
      return action.state;

    case 'setStartingBalance':
      return { ...state, startingBalance: Math.max(0, roundPeso(action.amount)) };

    case 'addExpense':
      return { ...state, expenses: [action.expense, ...state.expenses] };

    case 'updateExpense':
      return {
        ...state,
        expenses: state.expenses.map((expense) =>
          expense.id === action.id ? { ...expense, ...action.patch } : expense,
        ),
      };

    case 'deleteExpense':
      return {
        ...state,
        expenses: state.expenses.filter((expense) => expense.id !== action.id),
      };

    case 'addDebt':
      return { ...state, debts: [action.debt, ...state.debts] };

    case 'updateDebt':
      return {
        ...state,
        debts: state.debts.map((debt) =>
          debt.id === action.id ? { ...debt, ...action.patch } : debt,
        ),
      };

    case 'deleteDebt':
      return { ...state, debts: state.debts.filter((debt) => debt.id !== action.id) };

    case 'setDebtNotifications':
      return {
        ...state,
        debts: state.debts.map((debt) =>
          debt.id === action.id ? { ...debt, notifications: action.notifications } : debt,
        ),
      };

    case 'addTask':
      return { ...state, tasks: [action.task, ...state.tasks] };

    case 'updateTask':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.id ? { ...task, ...action.patch } : task,
        ),
      };

    case 'toggleTask':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.id ? { ...task, done: !task.done } : task,
        ),
      };

    case 'deleteTask':
      return { ...state, tasks: state.tasks.filter((task) => task.id !== action.id) };

    case 'setTaskNotification':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.id ? { ...task, notificationId: action.notificationId } : task,
        ),
      };

    case 'addChip':
      if (state.quickChips.length >= MAX_QUICK_CHIPS) return state;
      return { ...state, quickChips: [...state.quickChips, action.chip] };

    case 'updateChip':
      return {
        ...state,
        quickChips: state.quickChips.map((chip) =>
          chip.id === action.id ? { ...chip, ...action.patch } : chip,
        ),
      };

    case 'deleteChip':
      return {
        ...state,
        quickChips: state.quickChips.filter((chip) => chip.id !== action.id),
      };

    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.patch } };

    case 'clearExpenses':
      return { ...state, expenses: [] };

    case 'clearPaidDebts':
      return { ...state, debts: state.debts.filter((debt) => !debt.paid) };

    case 'resetAll':
      return createInitialState();

    default: {
      // Exhaustiveness guard: adding a StoreAction without handling it fails here.
      const never: never = action;
      return never;
    }
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);

  const stateRef = useRef(state);
  const hydratedRef = useRef(false);

  const dispatch = useCallback<Dispatch<StoreAction>>((action) => {
    setState((previous) => financeReducer(previous, action));
  }, []);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // ---------------------------------------------------------------- hydration
  useEffect(() => {
    let alive = true;

    const boot = async () => {
      await configureNotificationChannel();
      const loaded = await loadState();
      if (!alive) return;
      stateRef.current = loaded;
      hydratedRef.current = true;
      setState(loaded);
      setHydrated(true);
    };

    void boot();
    return () => {
      alive = false;
    };
  }, []);

  // ------------------------------------------------------------- auto-persist
  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = setTimeout(() => {
      void saveState(state);
    }, 300);
    return () => clearTimeout(timer);
  }, [state]);

  // Flush immediately when the app leaves the foreground: iOS can suspend a
  // backgrounded process before the debounce fires.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active' && hydratedRef.current) {
        void saveState(stateRef.current);
      }
    });
    return () => subscription.remove();
  }, []);

  // Rebuild native alarms once so the ledger and the OS agree after a relaunch.
  useEffect(() => {
    if (!hydrated) return;
    const current = stateRef.current;
    if (!current) return;

    let alive = true;
    const sync = async () => {
      const debtUpdates = await reconcileDebtNotifications(current.debts, {
        enabled: current.settings.notificationsEnabled,
      });
      const taskUpdates = await reconcileTaskNotifications(current.tasks, {
        enabled: current.settings.notificationsEnabled,
      });
      if (!alive) return;
      debtUpdates.forEach((update) => {
        dispatch({
          type: 'setDebtNotifications',
          id: update.id,
          notifications: update.notifications,
        });
      });
      taskUpdates.forEach((update) => {
        dispatch({
          type: 'setTaskNotification',
          id: update.id,
          notificationId: update.notificationId,
        });
      });
    };

    void sync();
    return () => {
      alive = false;
    };
  }, [hydrated, dispatch]);

  const actions = useMemo<FinanceActions>(() => {
    const read = () => stateRef.current;

    const applyNotifications = (id: string, notifications: Debt['notifications']) => {
      dispatch({ type: 'setDebtNotifications', id, notifications });
    };

    return {
      setStartingBalance: (amount) => {
        dispatch({ type: 'setStartingBalance', amount });
      },

      addExpense: ({ name, amount, date, chipId }) => {
        const expense: Expense = {
          id: createId('exp'),
          name,
          amount: roundPeso(amount),
          date,
          createdAt: Date.now(),
          ...(chipId ? { chipId } : {}),
        };
        dispatch({ type: 'addExpense', expense });
      },

      updateExpense: (id, { name, amount, date, chipId }) => {
        dispatch({
          type: 'updateExpense',
          id,
          patch: {
            name,
            amount: roundPeso(amount),
            date,
            chipId: chipId,
          },
        });
      },

      deleteExpense: (id) => {
        dispatch({ type: 'deleteExpense', id });
      },

      addDebt: async ({ person, amount, dueDate, note, reminderTime, direction, repeatMonthly }) => {
        const debt: Debt = {
          id: createId('debt'),
          person,
          amount: roundPeso(amount),
          dueDate,
          paid: false,
          direction: direction ?? 'owe',
          createdAt: Date.now(),
          reminderTime: reminderTime ?? null,
          ...(repeatMonthly ? { repeatMonthly: true } : {}),
          notifications: { reminderId: null, dueDayId: null, dueDayFollowUpId: null },
          ...(note ? { note } : {}),
        };
        dispatch({ type: 'addDebt', debt });

        const settings = read().settings;
        if (!settings.notificationsEnabled) return;
        if (reminderTime === null) return;

        const granted = await requestNotificationPermission();
        if (!granted) return;

        const notifications = await scheduleDebtNotifications(debt);
        applyNotifications(debt.id, notifications);
      },

      updateDebt: async (
        id,
        { person, amount, dueDate, note, reminderTime, direction, repeatMonthly },
      ) => {
        const existing = read().debts.find((item) => item.id === id);
        if (!existing) return;

        // Cancel the old alarms before changing the due date or reminder time so
        // a stale trigger can never fire against the edited debt.
        await cancelDebtNotifications(existing.notifications);

        const patch: Partial<Omit<Debt, 'id' | 'createdAt'>> = {
          person,
          amount: roundPeso(amount),
          dueDate,
          direction: direction ?? existing.direction,
          reminderTime: reminderTime ?? null,
          repeatMonthly: Boolean(repeatMonthly),
          notifications: { reminderId: null, dueDayId: null, dueDayFollowUpId: null },
          ...(note !== undefined ? { note } : {}),
        };
        const updatedDebt: Debt = { ...existing, ...patch };
        dispatch({ type: 'updateDebt', id, patch });

        const settings = read().settings;
        if (!settings.notificationsEnabled) return;
        if (!reminderTime) return;

        const granted = await requestNotificationPermission();
        if (!granted) return;

        const notifications = await scheduleDebtNotifications(updatedDebt);
        applyNotifications(id, notifications);
      },

      toggleDebtPaid: async (id) => {
        const debt = read().debts.find((item) => item.id === id);
        if (!debt) return;

        const paid = !debt.paid;
        dispatch({ type: 'updateDebt', id, patch: { paid } });

        if (paid) {
          await cancelDebtNotifications(debt.notifications);
          applyNotifications(id, { reminderId: null, dueDayId: null, dueDayFollowUpId: null });

          // If it's a recurring debt, spawn next month's copy on the same day.
          if (debt.repeatMonthly) {
            const base = parseISODate(debt.dueDate) ?? new Date();
            const next = addMonths(base.getFullYear(), base.getMonth(), 1);
            const lastDay = new Date(next.year, next.month + 1, 0).getDate();
            const clampedDay = Math.min(Number(debt.dueDate.slice(8, 10)), lastDay);
            const nextDueDate = `${next.year}-${String(next.month + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;

            const nextDebt: Debt = {
              ...debt,
              id: createId('debt'),
              dueDate: nextDueDate,
              paid: false,
              createdAt: Date.now(),
              notifications: { reminderId: null, dueDayId: null, dueDayFollowUpId: null },
            };
            dispatch({ type: 'addDebt', debt: nextDebt });

            const settings = read().settings;
            if (settings.notificationsEnabled && debt.reminderTime) {
              const granted = await requestNotificationPermission();
              if (granted) {
                const notifications = await scheduleDebtNotifications(nextDebt);
                applyNotifications(nextDebt.id, notifications);
              }
            }
          }
          return;
        }

        if (!read().settings.notificationsEnabled) return;
        const notifications = await scheduleDebtNotifications({ ...debt, paid: false });
        applyNotifications(id, notifications);
      },

      deleteDebt: async (id) => {
        const debt = read().debts.find((item) => item.id === id);
        if (debt) await cancelDebtNotifications(debt.notifications);
        dispatch({ type: 'deleteDebt', id });
      },

      addTask: async ({ title, date, reminderTime, repeatMonthly }) => {
        const task: Task = {
          id: createId('task'),
          title,
          date,
          done: false,
          createdAt: Date.now(),
          reminderTime: reminderTime ?? null,
          notificationId: null,
          ...(repeatMonthly ? { repeatMonthly: true } : {}),
        };
        dispatch({ type: 'addTask', task });

        if (!reminderTime) return;
        if (!read().settings.notificationsEnabled) return;

        const granted = await requestNotificationPermission();
        if (!granted) return;

        const notificationId = await scheduleTaskNotification(task);
        if (notificationId) {
          dispatch({ type: 'setTaskNotification', id: task.id, notificationId });
        }
      },

      updateTask: async (id, { title, date, reminderTime, repeatMonthly }) => {
        const existing = read().tasks.find((item) => item.id === id);
        if (!existing) return;

        // Cancel the old alert before re-scheduling the edited task.
        await cancelTaskNotification(existing.notificationId);

        const patch: Partial<Omit<Task, 'id' | 'createdAt'>> = {
          title,
          date,
          reminderTime: reminderTime ?? null,
          repeatMonthly: Boolean(repeatMonthly),
          notificationId: null,
        };
        const updatedTask: Task = { ...existing, ...patch };
        dispatch({ type: 'updateTask', id, patch });

        if (!reminderTime) return;
        if (!read().settings.notificationsEnabled) return;

        const granted = await requestNotificationPermission();
        if (!granted) return;

        const notificationId = await scheduleTaskNotification(updatedTask);
        if (notificationId) {
          dispatch({ type: 'setTaskNotification', id, notificationId });
        }
      },

      toggleTask: async (id) => {
        const task = read().tasks.find((item) => item.id === id);
        if (!task) return;

        const done = !task.done;
        dispatch({ type: 'toggleTask', id });

        // Completing a task silences its reminder; un-checking it re-arms one.
        if (done) {
          await cancelTaskNotification(task.notificationId);
          dispatch({ type: 'setTaskNotification', id, notificationId: null });

          // If it's a recurring task, spawn next month's copy on the same day.
          if (task.repeatMonthly) {
            const base = parseISODate(task.date) ?? new Date();
            const next = addMonths(base.getFullYear(), base.getMonth(), 1);
            const lastDay = new Date(next.year, next.month + 1, 0).getDate();
            const clampedDay = Math.min(Number(task.date.slice(8, 10)), lastDay);
            const nextDate = `${next.year}-${String(next.month + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;

            const nextTask: Task = {
              ...task,
              id: createId('task'),
              date: nextDate,
              done: false,
              createdAt: Date.now(),
              notificationId: null,
            };
            dispatch({ type: 'addTask', task: nextTask });

            const settings = read().settings;
            if (settings.notificationsEnabled && task.reminderTime) {
              const granted = await requestNotificationPermission();
              if (granted) {
                const notificationId = await scheduleTaskNotification(nextTask);
                if (notificationId) {
                  dispatch({
                    type: 'setTaskNotification',
                    id: nextTask.id,
                    notificationId,
                  });
                }
              }
            }
          }
          return;
        }

        if (!task.reminderTime) return;
        if (!read().settings.notificationsEnabled) return;

        const notificationId = await scheduleTaskNotification({
          ...task,
          done: false,
          notificationId: null,
        });
        dispatch({ type: 'setTaskNotification', id, notificationId });
      },

      deleteTask: async (id) => {
        const task = read().tasks.find((item) => item.id === id);
        if (task) await cancelTaskNotification(task.notificationId);
        dispatch({ type: 'deleteTask', id });
      },

      addChip: ({ label, amount }) => {
        const chip: QuickChip = {
          id: createId('chip'),
          label,
          amount: amount === null ? null : roundPeso(amount),
        };
        // The reducer enforces the 12-chip cap; dispatching unconditionally means
        // a stale stateRef can never silently swallow a legitimate add.
        dispatch({ type: 'addChip', chip });
      },

      updateChip: (id, { label, amount }) => {
        dispatch({
          type: 'updateChip',
          id,
          patch: {
            label,
            amount: amount === null ? null : roundPeso(amount),
          },
        });
      },

      deleteChip: (id) => {
        dispatch({ type: 'deleteChip', id });
      },

      updateSettings: async (patch) => {
        const current = read();
        const enabling = patch.notificationsEnabled === true;
        const disabling = patch.notificationsEnabled === false;

        if (enabling && !current.settings.notificationsEnabled) {
          dispatch({ type: 'updateSettings', patch });
          const granted = await requestNotificationPermission();
          if (!granted) {
            dispatch({ type: 'updateSettings', patch: { notificationsEnabled: false } });
            return false;
          }
          const debtUpdates = await reconcileDebtNotifications(current.debts, { enabled: true });
          debtUpdates.forEach((update) => applyNotifications(update.id, update.notifications));
          const taskUpdates = await reconcileTaskNotifications(current.tasks, { enabled: true });
          taskUpdates.forEach((update) =>
            dispatch({
              type: 'setTaskNotification',
              id: update.id,
              notificationId: update.notificationId,
            }),
          );
          return true;
        }

        dispatch({ type: 'updateSettings', patch });

        if (disabling) {
          const debtUpdates = await reconcileDebtNotifications(current.debts, { enabled: false });
          debtUpdates.forEach((update) => applyNotifications(update.id, update.notifications));
          const taskUpdates = await reconcileTaskNotifications(current.tasks, { enabled: false });
          taskUpdates.forEach((update) =>
            dispatch({
              type: 'setTaskNotification',
              id: update.id,
              notificationId: update.notificationId,
            }),
          );
        }
        return true;
      },

      resetAll: async () => {
        const current = read();
        await reconcileDebtNotifications(current.debts, { enabled: false });
        await reconcileTaskNotifications(current.tasks, { enabled: false });
        await clearState();
        dispatch({ type: 'resetAll' });
      },
    };
  }, [dispatch]);

  const summary = useMemo(() => computeSummary(state), [state]);

  const value = useMemo<StoreContextValue>(
    () => ({ state, hydrated, summary, dispatch, actions }),
    [state, hydrated, summary, dispatch, actions],
  );

  if (!hydrated) {
    return <BootScreen />;
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function BootScreen() {
  const palette = getPalette('retro-cream');
  return (
    <View style={[styles.bootScreen, { backgroundColor: palette.bg }]}>
      <View
        style={[
          styles.bootCard,
          {
            backgroundColor: palette.surface,
            borderColor: INK,
            shadowColor: INK,
            shadowOffset: { width: 6, height: 6 },
            shadowOpacity: 1,
            shadowRadius: 0,
          },
        ]}>
        <Text style={styles.bootTitle}>KATCHING</Text>
        <Text style={styles.bootSubtitle}>LOADING YOUR LEDGER</Text>
        <ActivityIndicator color={INK} />
      </View>
    </View>
  );
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used inside <StoreProvider>.');
  }
  return context;
}

/** Narrow subscription for consumers that only care about Studio settings. */
export function useAppSettings(): Settings {
  return useStore().state.settings;
}

/** Convenience wrapper used by every screen. */
export function useFinance() {
  const { state, summary, actions, hydrated } = useStore();
  return { state, summary, actions, hydrated };
}

const styles = StyleSheet.create({
  bootScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  bootCard: {
    width: '100%',
    maxWidth: 320,
    borderWidth: 3,
    borderRadius: 8,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
  },
  bootTitle: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1,
    color: INK,
  },
  bootSubtitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    color: INK,
    marginBottom: 8,
  },
});
