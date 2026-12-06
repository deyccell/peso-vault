/**
 * What happens on the selected day: debts that fall due, then the to-do list,
 * then a composer. Debts are read-only here — settling one belongs to the Vault
 * ledger — but they are impossible to miss, which is the point.
 */
import { AlertTriangle, Bell, Check, Plus, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoCard } from '@/components/neo/neo-card';
import { NeoInput } from '@/components/neo/neo-input';
import { NeoReminder } from '@/components/neo/neo-reminder';
import { NeoSegmented } from '@/components/neo/neo-segmented';
import { NeoText } from '@/components/neo/neo-text';
import { NeoToggle } from '@/components/neo/neo-toggle';
import { useTheme } from '@/context/ui-theme';
import {
  DEFAULT_REMINDER_TIME,
  dueLabel,
  formatClockLabel,
  formatFullDate,
  isToday,
  isValidClock,
} from '@/lib/date';
import { formatPeso, pluralize } from '@/lib/format';
import { parseTaskTitle } from '@/lib/validation';
import type { Debt, ISODate, Task } from '@/types';

export type DayAgendaProps = {
  date: ISODate;
  tasks: Task[];
  debts: Debt[];
  /** The planner's day sheet already prints the date in its header. */
  showHeading?: boolean;
  onAddTask: (title: string, reminderTime: string | null, repeatMonthly: boolean) => void;
  onUpdateTask?: (
    id: string,
    input: { title: string; reminderTime: string | null; repeatMonthly: boolean },
  ) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
};

export function DayAgenda({
  date,
  tasks,
  debts,
  showHeading = true,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
}: DayAgendaProps) {
  const { palette, radius, borderWidth, ink } = useTheme();
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [reminderOn, setReminderOn] = useState(false);
  const [reminderTime, setReminderTime] = useState(DEFAULT_REMINDER_TIME);
  const [repeatMonthly, setRepeatMonthly] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const resetComposer = () => {
    setEditingTaskId(null);
    setTitle('');
    setError(undefined);
    setReminderOn(false);
    setReminderTime(DEFAULT_REMINDER_TIME);
    setRepeatMonthly(false);
  };

  const submit = () => {
    const parsed = parseTaskTitle(title);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const reminder = reminderOn ? reminderTime : null;
    if (editingTaskId && onUpdateTask) {
      onUpdateTask(editingTaskId, {
        title: parsed.value,
        reminderTime: reminder,
        repeatMonthly,
      });
    } else {
      onAddTask(parsed.value, reminder, repeatMonthly);
    }
    resetComposer();
  };

  const startEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setError(undefined);
    const hasReminder = isValidClock(task.reminderTime);
    setReminderOn(hasReminder);
    setReminderTime(
      hasReminder && task.reminderTime ? task.reminderTime : DEFAULT_REMINDER_TIME,
    );
    setRepeatMonthly(Boolean(task.repeatMonthly));
  };

  // Switching to another day must not leave a task edit armed against it.
  useEffect(() => {
    resetComposer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const remaining = tasks.filter((task) => !task.done).length;

  return (
    <View style={styles.wrap}>
      {showHeading ? (
        <View style={styles.heading}>
          <View style={styles.flex}>
            <NeoText variant="title">{formatFullDate(date)}</NeoText>
            <NeoText variant="caption" color="#4A4A4A">
              {isToday(date) ? 'TODAY' : 'SELECTED DAY'} · {pluralize(tasks.length, 'TASK')} ·{' '}
              {pluralize(debts.length, 'DEBT')}
            </NeoText>
          </View>
        </View>
      ) : null}

      {debts.map((debt) => (
        <View
          key={debt.id}
          style={[
            styles.warning,
            {
              backgroundColor: palette.highlight,
              borderColor: ink,
              borderWidth,
              borderRadius: radius,
            },
          ]}>
          <View style={styles.warningTop}>
            <View
              style={[
                styles.warningBadge,
                { backgroundColor: palette.danger, borderColor: ink, borderWidth: 2 },
              ]}>
              <AlertTriangle size={11} color="#FFFFFF" strokeWidth={3} />
              <NeoText variant="caption" color="#FFFFFF">
                MONEY OWED
              </NeoText>
            </View>
            <NeoText variant="caption" color={palette.highlightInk}>
              {dueLabel(debt.dueDate, debt.paid)}
            </NeoText>
          </View>

          <NeoText variant="heading" color={palette.highlightInk} numberOfLines={2}>
            {debt.person.toUpperCase()}
          </NeoText>
          <NeoText variant="title" color={palette.highlightInk}>
            {formatPeso(debt.amount)}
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
          <NeoText variant="caption" color={palette.highlightInk}>
            ALREADY RESERVED — SAFE TO SPEND EXCLUDES THIS.
          </NeoText>
        </View>
      ))}

      <NeoCard padded={false} radius={radius} shadowDepth={3}>
        <View
          style={[
            styles.cardHeader,
            {
              backgroundColor: palette.inset,
              borderBottomColor: ink,
              borderBottomWidth: borderWidth,
              borderTopLeftRadius: Math.max(0, radius - borderWidth),
              borderTopRightRadius: Math.max(0, radius - borderWidth),
            },
          ]}>
          <NeoText variant="label">TO-DO</NeoText>
          <NeoText variant="caption" color="#3A3A3A">
            {tasks.length === 0
              ? 'NOTHING PLANNED'
              : remaining === 0
                ? 'ALL DONE'
                : `${remaining} LEFT`}
          </NeoText>
        </View>

        {tasks.length === 0 ? (
          <View style={styles.emptyTasks}>
            <NeoText variant="body" color="#4A4A4A" align="center">
              No tasks for this day yet. Add one below — it stays tied to this date.
            </NeoText>
          </View>
        ) : (
          tasks.map((task, index) => (
            <View
              key={task.id}
              style={[
                styles.taskRow,
                index > 0 ? { borderTopColor: ink, borderTopWidth: 2 } : null,
              ]}>
              <Pressable
                onPress={() => onToggleTask(task.id)}
                accessibilityRole="checkbox"
                accessibilityLabel={task.title}
                accessibilityState={{ checked: task.done }}
                style={[
                  styles.checkbox,
                  {
                    borderColor: ink,
                    borderWidth,
                    backgroundColor: task.done ? palette.success : palette.surface,
                  },
                ]}>
                {task.done ? <Check size={14} color={ink} strokeWidth={4} /> : null}
              </Pressable>

              <Pressable
                onPress={() => startEditTask(task)}
                accessibilityRole="button"
                accessibilityLabel={`Edit task ${task.title}`}
                style={styles.taskText}>
                <NeoText
                  variant="body"
                  numberOfLines={3}
                  style={[
                    styles.taskTitle,
                    task.done ? styles.taskDone : null,
                  ]}>
                  {task.title}
                </NeoText>

                {isValidClock(task.reminderTime) ? (
                  <View style={styles.taskReminder}>
                    <Bell size={10} color="#4A4A4A" strokeWidth={3} />
                    <NeoText variant="caption" color="#4A4A4A">
                      {formatClockLabel(task.reminderTime)}
                    </NeoText>
                  </View>
                ) : null}
              </Pressable>

              <Pressable
                onPress={() => onDeleteTask(task.id)}
                accessibilityRole="button"
                accessibilityLabel={`Delete task ${task.title}`}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.trash,
                  {
                    borderColor: ink,
                    borderWidth: 2,
                    backgroundColor: pressed ? palette.danger : palette.surface,
                  },
                ]}>
                <Trash2 size={12} color={ink} strokeWidth={3} />
              </Pressable>
            </View>
          ))
        )}
      </NeoCard>

      <View style={styles.composer}>
        {editingTaskId ? (
          <View
            style={[
              styles.editingBanner,
              {
                backgroundColor: palette.highlight,
                borderColor: ink,
                borderWidth,
                borderRadius: radius,
              },
            ]}>
            <NeoText variant="caption" color={palette.highlightInk}>
              EDITING TASK — CHANGE IT BELOW OR CANCEL.
            </NeoText>
          </View>
        ) : null}

        <NeoInput
          label={editingTaskId ? 'EDIT TO-DO' : 'NEW TO-DO'}
          value={title}
          onChangeText={(next) => {
            setTitle(next);
            if (error) setError(undefined);
          }}
          placeholder="Pay Meralco, buy rice, submit form…"
          maxLength={80}
          error={error}
          returnKeyType="done"
        />

        <NeoReminder
          label="TASK REMINDER"
          enabled={reminderOn}
          time={reminderTime}
          onToggle={setReminderOn}
          onChangeTime={setReminderTime}
          hint="ONE ALERT ON THIS TASK'S DATE."
          accessibilityLabel="Task reminder"
        />

        <View
          style={[
            styles.toggleRow,
            { backgroundColor: palette.inset, borderColor: ink },
          ]}>
          <NeoText variant="caption" color="#4A4A4A" style={styles.toggleLabel}>
            REPEAT MONTHLY
          </NeoText>
          <NeoToggle
            value={repeatMonthly}
            onChange={setRepeatMonthly}
            labelOn="YES"
            labelOff="NO"
            accessibilityLabel="Repeat monthly"
          />
        </View>

        <NeoButton
          label={editingTaskId ? 'Update task' : 'Add task'}
          onPress={submit}
          fullWidth
          icon={<Plus size={16} color={palette.accentInk} strokeWidth={3} />}
        />

        {editingTaskId ? (
          <NeoButton
            label="Cancel edit"
            variant="surface"
            size="sm"
            fullWidth
            onPress={resetComposer}
          />
        ) : null}
      </View>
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
  heading: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  warning: {
    padding: 12,
    gap: 4,
  },
  warningTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  warningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  emptyTasks: {
    padding: 16,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  checkbox: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskTitle: {
    flexGrow: 0,
  },
  taskText: {
    flex: 1,
    gap: 3,
  },
  taskReminder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  taskDone: {
    textDecorationLine: 'line-through',
    opacity: 0.55,
  },
  owedBadge: {
    marginTop: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1.5,
    borderRadius: 3,
    alignSelf: 'flex-start',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 3,
    borderRadius: 6,
  },
  toggleLabel: {
    flex: 1,
  },
  trash: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composer: {
    gap: 10,
  },
  editingBanner: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
