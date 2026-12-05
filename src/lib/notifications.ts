/**
 * Local-only debt alarms — no push server, works offline.
 *
 * Per unpaid debt we schedule exactly two DATE triggers, both at 8:00 AM local:
 *   • 24 hours before the due date  → "DEBT DUE TOMORROW"
 *   • on the due date               → "DEBT DUE TODAY"
 *
 * Triggers in the past are skipped (iOS would fire them immediately), and the
 * identifiers are returned so the store can persist them and cancel precisely.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { addDaysISO, dateAtTime, formatShortDate } from '@/lib/date';
import { formatPeso } from '@/lib/format';
import type { Debt, ISODate } from '@/types';

export const DEBT_CHANNEL_ID = 'debt-alerts';
export const ALERT_HOUR = 8;
export const ALERT_MINUTE = 0;

/**
 * iOS keeps at most 64 pending local notifications per app. At 2 alerts per
 * debt we cap at 30 debts (60 alerts) and leave headroom for the system.
 */
export const MAX_ALERTED_DEBTS = 30;

/** Notification `data.kind` markers, used to find ours during reconciliation. */
export const KIND_REMINDER = 'debt-reminder';
export const KIND_DUE = 'debt-due';

export type NotificationKind = typeof KIND_REMINDER | typeof KIND_DUE;

export type DebtNotificationUpdate = {
  id: string;
  notifications: Debt['notifications'];
};

/** Show the banner while the app is foregrounded instead of silently dropping it. */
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
    await Notifications.setNotificationChannelAsync(DEBT_CHANNEL_ID, {
      name: 'Debt due dates',
      description: 'Reminders 24 hours before and on the day a debt is due.',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  } catch (error) {
    console.warn('[peso-vault] Could not create the notification channel.', error);
  }
}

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

/** Shows the system prompt once. Returns the final answer. */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await configureNotificationChannel();
    const current = await Notifications.getPermissionsAsync();
    if (isAuthorized(current)) return true;

    const asked = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    return isAuthorized(asked);
  } catch (error) {
    console.warn('[peso-vault] Could not request notification permission.', error);
    return false;
  }
}

/** 8:00 AM the day before, and 8:00 AM on the due date. Past times are dropped. */
export function getAlertDates(
  dueDate: ISODate,
  now: number = Date.now(),
): { reminder: Date | null; dueDay: Date | null } {
  const buffer = now + 60_000; // never schedule within the next minute
  const reminder = dateAtTime(addDaysISO(dueDate, -1), ALERT_HOUR, ALERT_MINUTE);
  const dueDay = dateAtTime(dueDate, ALERT_HOUR, ALERT_MINUTE);

  return {
    reminder: reminder && reminder.getTime() > buffer ? reminder : null,
    dueDay: dueDay && dueDay.getTime() > buffer ? dueDay : null,
  };
}

function buildContent(debt: Debt, kind: NotificationKind) {
  const when = formatShortDate(debt.dueDate);
  return {
    title: kind === KIND_REMINDER ? 'DEBT DUE TOMORROW' : 'DEBT DUE TODAY',
    body:
      kind === KIND_REMINDER
        ? `${debt.person} · ${formatPeso(debt.amount)} is due ${when}.`
        : `${debt.person} · ${formatPeso(debt.amount)} is due today. Pay it or mark it settled.`,
    sound: 'default' as const,
    data: {
      kind,
      debtId: debt.id,
      dueDate: debt.dueDate,
      url: '/planner',
    },
  };
}

async function scheduleOne(debt: Debt, date: Date, kind: NotificationKind): Promise<string | null> {
  try {
    return await Notifications.scheduleNotificationAsync({
      content: buildContent(debt, kind),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: DEBT_CHANNEL_ID,
      },
    });
  } catch (error) {
    console.warn(`[peso-vault] Could not schedule the ${kind} alert.`, error);
    return null;
  }
}

/** Cancels both stored alerts. Unknown/already-fired ids are ignored. */
export async function cancelDebtNotifications(
  notifications: Debt['notifications'] | null | undefined,
): Promise<void> {
  if (!notifications) return;
  const ids = [notifications.reminderId, notifications.dueDayId].filter(
    (id): id is string => typeof id === 'string' && id.length > 0,
  );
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

/**
 * Replaces a single debt's alerts and returns the new identifiers to persist.
 * A paid debt or a missing permission always results in `null` ids.
 */
export async function scheduleDebtNotifications(debt: Debt): Promise<Debt['notifications']> {
  await cancelDebtNotifications(debt.notifications);

  if (debt.paid) {
    return { reminderId: null, dueDayId: null };
  }
  if (!(await hasNotificationPermission())) {
    return { reminderId: null, dueDayId: null };
  }

  const { reminder, dueDay } = getAlertDates(debt.dueDate);
  const reminderId = reminder ? await scheduleOne(debt, reminder, KIND_REMINDER) : null;
  const dueDayId = dueDay ? await scheduleOne(debt, dueDay, KIND_DUE) : null;

  return { reminderId, dueDayId };
}

/** Reads back everything we scheduled so a relaunch can't duplicate alerts. */
async function cancelAllDebtAlerts(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((request) => {
          const kind = request.content.data?.kind;
          return kind === KIND_REMINDER || kind === KIND_DUE;
        })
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
  await cancelAllDebtAlerts();

  if (!options.enabled) {
    return debts
      .filter((debt) => debt.notifications.reminderId || debt.notifications.dueDayId)
      .map((debt) => ({ id: debt.id, notifications: { reminderId: null, dueDayId: null } }));
  }
  if (!(await hasNotificationPermission())) {
    // Permission was revoked after alerts were scheduled: clear the stale ids so
    // the ledger never claims an alarm is armed when the OS has none.
    return debts
      .filter((debt) => debt.notifications.reminderId || debt.notifications.dueDayId)
      .map((debt) => ({ id: debt.id, notifications: { reminderId: null, dueDayId: null } }));
  }

  const upcoming = debts
    .filter((debt) => !debt.paid)
    .filter((debt) => getAlertDates(debt.dueDate).reminder !== null || getAlertDates(debt.dueDate).dueDay !== null)
    .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0))
    .slice(0, MAX_ALERTED_DEBTS);

  const updates: DebtNotificationUpdate[] = [];
  for (const debt of upcoming) {
    const notifications = await scheduleDebtNotifications(debt);
    updates.push({ id: debt.id, notifications });
  }

  // Debts beyond the iOS 64-alert budget were just canceled by the sweep above,
  // so their persisted ids must be cleared too.
  const scheduledIds = new Set(upcoming.map((debt) => debt.id));
  debts.forEach((debt) => {
    const wasScheduled = debt.notifications.reminderId || debt.notifications.dueDayId;
    if (!scheduledIds.has(debt.id) && wasScheduled) {
      updates.push({ id: debt.id, notifications: { reminderId: null, dueDayId: null } });
    }
  });

  return updates;
}

/** Short human summary for the debt form: "ALERTS · DEC 7 + DEC 8, 8:00 AM". */
export function describeAlertPlan(dueDate: ISODate): string {
  const { reminder, dueDay } = getAlertDates(dueDate);
  if (!reminder && !dueDay) return 'NO FUTURE ALERTS FOR THIS DATE';
  const parts: string[] = [];
  if (reminder) parts.push(formatShortDate(addDaysISO(dueDate, -1)));
  if (dueDay) parts.push(formatShortDate(dueDate));
  return `ALERTS · ${parts.join(' + ')} AT 8:00 AM`;
}
