/**
 * Local-only alarms — no push server, works offline.
 *
 * Debts get up to three DATE triggers:
 *   • 24 hours before the due date  → "DEBT DUE TOMORROW"
 *   • on the due date at the user's time → "DEBT DUE TODAY"
 *   • 5 minutes after the due-day alert → follow-up ping
 * Tasks get one trigger on their own date at their chosen time.
 * Every scheduled identifier is returned so the store can persist it and cancel precisely.
 *
 * All alerts use iOS interruptionLevel 'timeSensitive' so they break through
 * Focus / Do Not Disturb and stay pinned on the lock screen.
 *
 * Triggers in the past are skipped (iOS would fire them immediately).
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  addDaysISO,
  clockParts,
  DEFAULT_REMINDER_TIME,
  formatClockLabel,
  formatShortDate,
  isValidClock,
  dateAtTime,
} from '@/lib/date';
import { formatPeso } from '@/lib/format';
import type { Debt, ISODate, Task } from '@/types';

export const REMINDER_CHANNEL_ID = 'reminder-alerts';
export const ALERT_HOUR = 8;
export const ALERT_MINUTE = 0;

/** Minutes between the due-day alert and its follow-up ping. */
export const DUE_DAY_FOLLOW_UP_MINUTES = 5;

/**
 * iOS keeps at most 64 pending local notifications per app. Debts now need up
 * to three alerts each, so we cap at 16 debts (48 alerts) plus 12 tasks
 * (12 alerts) = 60 total, leaving headroom for the system.
 */
export const MAX_ALERTED_DEBTS = 16;
export const MAX_ALERTED_TASKS = 12;

/** Notification `data.kind` markers, used to find ours during reconciliation. */
export const KIND_REMINDER = 'debt-reminder';
export const KIND_DUE = 'debt-due';
export const KIND_DUE_FOLLOW_UP = 'debt-due-follow-up';
export const KIND_TASK = 'task-reminder';

export type NotificationKind =
  | typeof KIND_REMINDER
  | typeof KIND_DUE
  | typeof KIND_DUE_FOLLOW_UP
  | typeof KIND_TASK;

export type DebtNotificationUpdate = {
  id: string;
  notifications: Debt['notifications'];
};

export type TaskNotificationUpdate = {
  id: string;
  notificationId: string | null;
};

/** iOS content options that make every alert time-sensitive. */
const IOS_TIME_SENSITIVE = {
  interruptionLevel: 'timeSensitive' as const,
} as const;
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Android 13+ will not show the permission prompt until a channel exists. */
export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Reminders',
      description: 'Local alerts for scheduled debts and to-do tasks.',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  } catch (error) {
    console.warn('[peso-vault] Could not create the notification channel.', error);
  }
}

/** Show the banner while the app is foregrounded instead of silently dropping it. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function isAuthorized(status: Notifications.NotificationPermissionsStatus): boolean {
  if (status.granted) return true;
  const iosStatus = status.ios?.status;
  return (
    iosStatus === Notifications.IosAuthorizationStatus.AUTHORIZED ||
    iosStatus === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    iosStatus === Notifications.IosAuthorizationStatus.EPHEMERAL
  );
}

/** Read-only check. Safe to call at launch — never shows a system prompt. */
export async function hasNotificationPermission(): Promise<boolean> {
  try {
    const status = await Notifications.getPermissionsAsync();
    return isAuthorized(status);
  } catch (error) {
    console.warn('[peso-vault] Could not read notification permission.', error);
    return false;
  }
}

/** Shows the system prompt once. Requests time-sensitive + critical alerts. */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await configureNotificationChannel();
    const current = await Notifications.getPermissionsAsync();
    if (isAuthorized(current)) return true;

    const asked = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowCriticalAlerts: true,
      },
    });
    return isAuthorized(asked);
  } catch (error) {
    console.warn('[peso-vault] Could not request notification permission.', error);
    return false;
  }
}

/**
 * Resolves a stored reminder value to an actual clock time.
 * `null` is an explicit "off"; `undefined` or garbage falls back to 8:00 AM so
 * legacy debts keep the alarm they always had.
 */
export function resolveReminderTime(value: string | null | undefined): string | null {
  if (value === null) return null;
  return isValidClock(value) ? value : DEFAULT_REMINDER_TIME;
}

/**
 * Day-before and due-day alerts at `reminderTime`. Past times are dropped.
 * Does not include the 5-minute follow-up — that is computed separately.
 */
export function getAlertDates(
  dueDate: ISODate,
  reminderTime: string = DEFAULT_REMINDER_TIME,
  now: number = Date.now(),
): { reminder: Date | null; dueDay: Date | null } {
  const buffer = now + 60_000; // never schedule within the next minute
  const clock = clockParts(reminderTime) ?? { hours: ALERT_HOUR, minutes: ALERT_MINUTE };
  const reminder = dateAtTime(addDaysISO(dueDate, -1), clock.hours, clock.minutes);
  const dueDay = dateAtTime(dueDate, clock.hours, clock.minutes);

  return {
    reminder: reminder && reminder.getTime() > buffer ? reminder : null,
    dueDay: dueDay && dueDay.getTime() > buffer ? dueDay : null,
  };
}

/** The 5-minute follow-up ping after the due-day alert. */
export function getDueDayFollowUpDate(
  dueDate: ISODate,
  reminderTime: string = DEFAULT_REMINDER_TIME,
  now: number = Date.now(),
): Date | null {
  const clock = clockParts(reminderTime) ?? { hours: ALERT_HOUR, minutes: ALERT_MINUTE };
  const dueDay = dateAtTime(dueDate, clock.hours, clock.minutes);
  if (!dueDay) return null;
  // The follow-up is 5 minutes after the due-day time on the same day.
  const followUpActual = new Date(
    dueDay.getFullYear(),
    dueDay.getMonth(),
    dueDay.getDate(),
    dueDay.getHours(),
    dueDay.getMinutes() + DUE_DAY_FOLLOW_UP_MINUTES,
  );
  return followUpActual.getTime() > now + 60_000 ? followUpActual : null;
}

/** A task's single alert, or `null` when it is off / done / already past. */
export function getTaskAlertDate(task: Task, now: number = Date.now()): Date | null {
  if (task.done) return null;
  if (!isValidClock(task.reminderTime)) return null;

  const clock = clockParts(task.reminderTime);
  if (!clock) return null;

  const date = dateAtTime(task.date, clock.hours, clock.minutes);
  if (!date) return null;
  return date.getTime() > now + 60_000 ? date : null;
}

function buildDebtContent(debt: Debt, kind: NotificationKind) {
  const when = formatShortDate(debt.dueDate);
  return {
    title:
      kind === KIND_REMINDER
        ? 'DEBT DUE TOMORROW'
        : kind === KIND_DUE_FOLLOW_UP
          ? 'STILL UNPAID — DEBT DUE TODAY'
          : 'DEBT DUE TODAY',
    body:
      kind === KIND_REMINDER
        ? `${debt.person} · ${formatPeso(debt.amount)} is due ${when}.`
        : `${debt.person} · ${formatPeso(debt.amount)} is due today. Pay it or mark it settled.${
            kind === KIND_DUE_FOLLOW_UP ? ' This is your follow-up ping.' : ''
          }`,
    sound: 'default' as const,
    ...IOS_TIME_SENSITIVE,
    data: {
      kind,
      debtId: debt.id,
      dueDate: debt.dueDate,
      url: '/planner',
    },
  };
}

async function scheduleDebtAlert(
  debt: Debt,
  date: Date,
  kind: NotificationKind,
): Promise<string | null> {
  try {
    return await Notifications.scheduleNotificationAsync({
      content: buildDebtContent(debt, kind),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
  } catch (error) {
    console.warn(`[peso-vault] Could not schedule the ${kind} alert.`, error);
    return null;
  }
}

/** Cancels all stored debt alerts (up to 3). Unknown/already-fired ids are ignored. */
export async function cancelDebtNotifications(
  notifications: Debt['notifications'] | null | undefined,
): Promise<void> {
  if (!notifications) return;
  const ids = [
    notifications.reminderId,
    notifications.dueDayId,
    notifications.dueDayFollowUpId,
  ].filter((id): id is string => typeof id === 'string' && id.length > 0);
  await Promise.all(
    ids.map(async (id) => {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {
        // Already delivered or removed by the OS — nothing to do.
      }
    }),
  );
}

/** Cancels a single task reminder by its persisted id. */
export async function cancelTaskNotification(
  notificationId: string | null | undefined,
): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Already delivered or removed by the OS — nothing to do.
  }
}

/**
 * Replaces a single debt's alerts and returns the new identifiers to persist.
 * A paid debt, a debt with reminders switched off, or a missing permission all
 * result in `null` ids.
 */
export async function scheduleDebtNotifications(debt: Debt): Promise<Debt['notifications']> {
  await cancelDebtNotifications(debt.notifications);

  if (debt.paid) {
    return { reminderId: null, dueDayId: null, dueDayFollowUpId: null };
  }

  const reminderTime = resolveReminderTime(debt.reminderTime);
  if (!reminderTime) {
    return { reminderId: null, dueDayId: null, dueDayFollowUpId: null };
  }
  if (!(await hasNotificationPermission())) {
    return { reminderId: null, dueDayId: null, dueDayFollowUpId: null };
  }

  const { reminder, dueDay } = getAlertDates(debt.dueDate, reminderTime);
  const reminderId = reminder ? await scheduleDebtAlert(debt, reminder, KIND_REMINDER) : null;
  const dueDayId = dueDay ? await scheduleDebtAlert(debt, dueDay, KIND_DUE) : null;

  // 5-minute follow-up ping after the due-day alert.
  let dueDayFollowUpId: string | null = null;
  if (dueDay) {
    const followUpDate = getDueDayFollowUpDate(debt.dueDate, reminderTime);
    dueDayFollowUpId = followUpDate
      ? await scheduleDebtAlert(debt, followUpDate, KIND_DUE_FOLLOW_UP)
      : null;
  }

  return { reminderId, dueDayId, dueDayFollowUpId };
}

/**
 * Schedules (or cancels) a single task reminder and returns the new id.
 * Done tasks, tasks without a time, past times and missing permission all
 * produce `null`.
 */
export async function scheduleTaskNotification(task: Task): Promise<string | null> {
  await cancelTaskNotification(task.notificationId);

  const date = getTaskAlertDate(task);
  if (!date) return null;
  if (!(await hasNotificationPermission())) return null;

  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'TASK REMINDER',
        body: task.title,
        sound: 'default' as const,
        ...IOS_TIME_SENSITIVE,
        data: {
          kind: KIND_TASK,
          taskId: task.id,
          date: task.date,
          url: '/planner',
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
  } catch (error) {
    console.warn('[peso-vault] Could not schedule the task reminder.', error);
    return null;
  }
}

/** Reads back everything of the given kinds so a relaunch can't duplicate alerts. */
async function cancelScheduledKinds(kinds: NotificationKind[]): Promise<void> {
  const wanted = new Set<string>(kinds);
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((request) => wanted.has(String(request.content.data?.kind)))
        .map(async (request) => {
          try {
            await Notifications.cancelScheduledNotificationAsync(request.identifier);
          } catch {
            // Already delivered or removed by the OS.
          }
        }),
    );
  } catch (error) {
    console.warn('[peso-vault] Could not inspect scheduled notifications.', error);
  }
}

/**
 * Rebuilds every debt alarm from scratch. Called once after hydration (and when
 * the user re-enables alerts), which guarantees the schedule matches the ledger
 * even if the app was killed mid-write or the OS dropped triggers.
 *
 * Returns only the records whose identifiers actually changed.
 */
export async function reconcileDebtNotifications(
  debts: Debt[],
  options: { enabled: boolean },
): Promise<DebtNotificationUpdate[]> {
  await cancelScheduledKinds([KIND_REMINDER, KIND_DUE, KIND_DUE_FOLLOW_UP]);

  if (!options.enabled || !(await hasNotificationPermission())) {
    // Alerts are off, or permission was revoked after they were scheduled:
    // clear the stale ids so the ledger never claims an alarm is armed.
    return debts
      .filter(
        (debt) =>
          debt.notifications.reminderId ||
          debt.notifications.dueDayId ||
          debt.notifications.dueDayFollowUpId,
      )
      .map((debt) => ({
        id: debt.id,
        notifications: { reminderId: null, dueDayId: null, dueDayFollowUpId: null },
      }));
  }

  const upcoming = debts
    .filter((debt) => !debt.paid)
    .filter((debt) => {
      const reminderTime = resolveReminderTime(debt.reminderTime);
      if (!reminderTime) return false;
      const { reminder, dueDay } = getAlertDates(debt.dueDate, reminderTime);
      return reminder !== null || dueDay !== null;
    })
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0))
    .slice(0, MAX_ALERTED_DEBTS);

  const updates: DebtNotificationUpdate[] = [];
  for (const debt of upcoming) {
    const notifications = await scheduleDebtNotifications(debt);
    updates.push({ id: debt.id, notifications });
  }

  // Debts beyond the iOS alert budget were just canceled by the sweep above,
  // so their persisted ids must be cleared too.
  const scheduledIds = new Set(upcoming.map((debt) => debt.id));
  debts.forEach((debt) => {
    const wasScheduled =
      debt.notifications.reminderId ||
      debt.notifications.dueDayId ||
      debt.notifications.dueDayFollowUpId;
    if (!scheduledIds.has(debt.id) && wasScheduled) {
      updates.push({
        id: debt.id,
        notifications: { reminderId: null, dueDayId: null, dueDayFollowUpId: null },
      });
    }
  });

  return updates;
}

/**
 * Rebuilds every task reminder from scratch, mirroring the debt reconcile.
 * Only task-kind notifications are touched, so running this next to the debt
 * reconcile can never cancel the alarms the other one just scheduled.
 */
export async function reconcileTaskNotifications(
  tasks: Task[],
  options: { enabled: boolean },
): Promise<TaskNotificationUpdate[]> {
  await cancelScheduledKinds([KIND_TASK]);

  if (!options.enabled || !(await hasNotificationPermission())) {
    return tasks
      .filter((task) => task.notificationId)
      .map((task) => ({ id: task.id, notificationId: null }));
  }

  const upcoming = tasks
    .filter((task) => getTaskAlertDate(task) !== null)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, MAX_ALERTED_TASKS);

  const updates: TaskNotificationUpdate[] = [];
  for (const task of upcoming) {
    const notificationId = await scheduleTaskNotification(task);
    updates.push({ id: task.id, notificationId });
  }

  const scheduledIds = new Set(upcoming.map((task) => task.id));
  tasks.forEach((task) => {
    if (!scheduledIds.has(task.id) && task.notificationId) {
      updates.push({ id: task.id, notificationId: null });
    }
  });

  return updates;
}

/** Short human summary for the debt form: "ALERTS · DEC 7 + DEC 8 AT 8:00 AM". */
export function describeAlertPlan(
  dueDate: ISODate,
  reminderTime: string | null = DEFAULT_REMINDER_TIME,
): string {
  if (reminderTime === null) return 'REMINDERS OFF FOR THIS DEBT';

  const clock = resolveReminderTime(reminderTime) ?? DEFAULT_REMINDER_TIME;
  const { reminder, dueDay } = getAlertDates(dueDate, clock);
  if (!reminder && !dueDay) return 'NO FUTURE ALERTS FOR THIS DATE';
  const parts: string[] = [];
  if (reminder) parts.push(formatShortDate(addDaysISO(dueDate, -1)));
  if (dueDay) parts.push(formatShortDate(dueDate));
  return `ALERTS · ${parts.join(' + ')} AT ${formatClockLabel(clock)} + 5 MIN FOLLOW-UP`;
}
