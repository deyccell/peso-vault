/**
 * Domain model for Peso Vault.
 *
 * Dates are ALWAYS stored as local calendar days in the form `YYYY-MM-DD`.
 * Never store `Date` objects or `toISOString()` output in state: the ISO string
 * is UTC, which silently shifts a debt due "today" to yesterday for GMT+8 users.
 */

/** Local calendar day, `YYYY-MM-DD`. Use helpers in `lib/date.ts`, never `toISOString()`. */
export type ISODate = string;

/** A single peso amount. Always stored as a positive number; the sign lives in the UI. */
export type Peso = number;

export type Expense = {
  id: string;
  name: string;
  amount: Peso;
  /** The day the money left your wallet. */
  date: ISODate;
  createdAt: number;
  /** Set when the expense was created from a quick-add chip. */
  chipId?: string;
};

export type DebtDirection = 'owe' | 'owed';

export type Debt = {
  id: string;
  /** Who you owe money to, or who owes you money. */
  person: string;
  amount: Peso;
  dueDate: ISODate;
  paid: boolean;
  createdAt: number;
  note?: string;
  /**
   * 'owe' = you owe them (subtracted from Safe to Spend). 'owed' = they owe you.
   * Defaults to 'owe' for legacy records.
   */
  direction: DebtDirection;
  /**
   * Local `HH:MM` time for the day-before and due-day alerts.
   * `null` = alarms switched off for this debt; `undefined` = legacy record,
   * which keeps the 8:00 AM default.
   */
  reminderTime?: string | null;
  /** When true, marking this paid auto-creates next month's copy. */
  repeatMonthly?: boolean;
  /**
   * Native notification identifiers returned by `expo-notifications`.
   * Persisted so we can cancel them the moment a debt is marked paid or deleted.
   */
  notifications: {
    reminderId: string | null;
    dueDayId: string | null;
    /** 5-minute follow-up ping after the due-day alert. */
    dueDayFollowUpId: string | null;
  };
};

export type Task = {
  id: string;
  title: string;
  date: ISODate;
  done: boolean;
  createdAt: number;
  /** Local `HH:MM` alert time on the task's own date. `null` = no reminder. */
  reminderTime?: string | null;
  /** Native notification id, persisted so it can be cancelled precisely. */
  notificationId?: string | null;
  /** When true, checking this done auto-creates next month's copy. */
  repeatMonthly?: boolean;
};

export type QuickChip = {
  id: string;
  label: string;
  /** Optional pre-filled amount, e.g. "Fare" ₱60. `null` means "ask me". */
  amount: Peso | null;
};

export type PaletteId =
  | 'retro-cream'
  | 'cyber-pop'
  | 'mint-acid'
  | 'warm-peach'
  | 'lavender-pop'
  | 'matcha-latte'
  | 'bubblegum-pop'
  | 'paper-ink'
  | 'custom';

/** Hard shadow depth in px. Neo-brutalism uses hard offsets, never blur. */
export type ShadowToken = 2 | 4 | 6;

/** Card corner radius in px. */
export type RadiusToken = 0 | 8 | 20;

export type Settings = {
  paletteId: PaletteId;
  radius: RadiusToken;
  shadow: ShadowToken;
  /** Local file URI of the calendar wallpaper, from expo-image-picker. */
  calendarImageUri: string | null;
  /** Black scrim over the wallpaper, 0 (clear) to 0.9 (almost opaque). */
  calendarOverlay: number;
  hapticsEnabled: boolean;
  /** Master switch for the 24h-before and due-day alarms. */
  notificationsEnabled: boolean;
  /** User-defined colors when paletteId === 'custom'. */
  customColors?: {
    /** Screen canvas behind the cards. */
    bg: string;
    /** Card / sheet fill. */
    card: string;
    /** Primary action / header color. */
    primary: string;
    /** Secondary / accent color. */
    alt: string;
  };
};

export type PersistedState = {
  /** Bumped whenever the shape changes, so `lib/storage.ts` can migrate. */
  version: number;
  /** Total cash + bank money the user says they have. */
  startingBalance: Peso;
  expenses: Expense[];
  debts: Debt[];
  tasks: Task[];
  quickChips: QuickChip[];
  settings: Settings;
};

/** Everything the Vault hero card needs, derived — never stored. */
export type MoneySummary = {
  startingBalance: Peso;
  spent: Peso;
  moneyLeft: Peso;
  unpaidDebt: Peso;
  /** moneyLeft - unpaidDebt. May be negative. */
  safeToSpend: Peso;
  paidDebt: Peso;
};

/** Cross-tree theme tokens resolved from the user's palette + shape settings. */
export type Palette = {
  id: PaletteId;
  name: string;
  tagline: string;
  /** Screen canvas behind the cards. */
  bg: string;
  /** Card / sheet fill. */
  surface: string;
  /** Secondary fill for insets, inputs, empty states. */
  inset: string;
  /** Border, hard shadow and body text. */
  ink: string;
  /** Primary action fill. */
  accent: string;
  /** Text on top of `accent`. */
  accentInk: string;
  /** Secondary action / informational fill. */
  alt: string;
  /** Text on top of `alt`. */
  altInk: string;
  /** Warning badge fill (unpaid debt, overdue). */
  highlight: string;
  /** Text on top of `highlight`. */
  highlightInk: string;
  success: string;
  danger: string;
  /** Three colors shown in the Studio palette swatch. */
  swatch: [string, string, string];
};

/**
 * All state transitions live in one union so the reducer in `context/store.tsx`
 * is exhaustively checked by TypeScript.
 */
export type StoreAction =
  | { type: 'hydrate'; state: PersistedState }
  | { type: 'setStartingBalance'; amount: Peso }
  | { type: 'addExpense'; expense: Expense }
  | { type: 'updateExpense'; id: string; patch: Partial<Omit<Expense, 'id' | 'createdAt'>> }
  | { type: 'deleteExpense'; id: string }
  | { type: 'addDebt'; debt: Debt }
  | { type: 'updateDebt'; id: string; patch: Partial<Omit<Debt, 'id' | 'createdAt'>> }
  | { type: 'deleteDebt'; id: string }
  | { type: 'setDebtNotifications'; id: string; notifications: Debt['notifications'] }
  | { type: 'addTask'; task: Task }
  | { type: 'updateTask'; id: string; patch: Partial<Omit<Task, 'id' | 'createdAt'>> }
  | { type: 'toggleTask'; id: string }
  | { type: 'deleteTask'; id: string }
  | { type: 'setTaskNotification'; id: string; notificationId: string | null }
  | { type: 'addChip'; chip: QuickChip }
  | { type: 'updateChip'; id: string; patch: Partial<Omit<QuickChip, 'id'>> }
  | { type: 'deleteChip'; id: string }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'clearExpenses' }
  | { type: 'clearPaidDebts' }
  | { type: 'resetAll' };
