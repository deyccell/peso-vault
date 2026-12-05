/**
 * The Planner tab.
 *
 * The wallpaper is a real photo the user chose, scrimmed with their own opacity
 * value so the printed grid always stays legible. The grid is custom: fixed
 * 6 weeks, debt tags and task pills inside each cell, selected day in the accent.
 */
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, ImagePlus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoCard } from '@/components/neo/neo-card';
import { NeoText } from '@/components/neo/neo-text';
import { DayAgenda } from '@/components/planner/day-agenda';
import {
  DAY_PREVIEW_LIMIT,
  MonthGrid,
  type DayMark,
} from '@/components/planner/month-grid';
import { useFinance } from '@/context/store';
import { useTheme } from '@/context/ui-theme';
import {
  addMonths,
  formatMonthYear,
  parseISODate,
  toISODate,
  todayISO,
} from '@/lib/date';
import { pluralize } from '@/lib/format';
import type { ISODate } from '@/types';

function monthKey(iso: ISODate): string {
  return iso.slice(0, 7);
}

export default function PlannerScreen() {
  const { state, actions } = useFinance();
  const { palette, borderWidth, ink, radius } = useTheme();

  const today = todayISO();
  const todayDate = parseISODate(today) ?? new Date();
  const [view, setView] = useState({ year: todayDate.getFullYear(), month: todayDate.getMonth() });
  const [selected, setSelected] = useState<ISODate>(today);

  const marks = useMemo(() => {
    const result: Record<ISODate, DayMark> = {};

    const markFor = (date: ISODate): DayMark => {
      const existing = result[date];
      if (existing) return existing;
      const created: DayMark = {
        tasks: 0,
        tasksDone: 0,
        debts: 0,
        taskPreviews: [],
        debtPreviews: [],
      };
      result[date] = created;
      return created;
    };

    // Open tasks first so a cell never spends its two pills on finished work.
    [...state.tasks]
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return a.createdAt - b.createdAt;
      })
      .forEach((task) => {
        const mark = markFor(task.date);
        mark.tasks += 1;
        if (task.done) mark.tasksDone += 1;
        if (mark.taskPreviews && mark.taskPreviews.length < DAY_PREVIEW_LIMIT) {
          mark.taskPreviews.push({ id: task.id, title: task.title, done: task.done });
        }
      });

    // Biggest debt first: the named tag is the one that matters most that day.
    state.debts
      .filter((debt) => !debt.paid)
      .sort((a, b) => b.amount - a.amount)
      .forEach((debt) => {
        const mark = markFor(debt.dueDate);
        mark.debts += 1;
        if (mark.debtPreviews && mark.debtPreviews.length < DAY_PREVIEW_LIMIT) {
          mark.debtPreviews.push({
            id: debt.id,
            person: debt.person,
            amount: debt.amount,
          });
        }
      });

    return result;
  }, [state.tasks, state.debts]);

  const dayTasks = useMemo(
    () =>
      state.tasks
        .filter((task) => task.date === selected)
        .sort((a, b) => {
          if (a.done !== b.done) return a.done ? 1 : -1;
          return a.createdAt - b.createdAt;
        }),
    [state.tasks, selected],
  );

  const dayDebts = useMemo(
    () => state.debts.filter((debt) => !debt.paid && debt.dueDate === selected),
    [state.debts, selected],
  );

  const monthDebts = useMemo(
    () =>
      state.debts.filter((debt) => !debt.paid && monthKey(debt.dueDate) === monthKey(selected))
        .length,
    [state.debts, selected],
  );

  const wallpaper = state.settings.calendarImageUri;
  const overlay = state.settings.calendarOverlay;

  const goToMonth = (delta: number) => {
    const next = addMonths(view.year, view.month, delta);
    setView(next);

    const now = parseISODate(todayISO()) ?? new Date();
    if (next.year === now.getFullYear() && next.month === now.getMonth()) {
      setSelected(todayISO());
      return;
    }
    setSelected(toISODate(new Date(next.year, next.month, 1, 12)));
  };

  const goToday = () => {
    const now = parseISODate(todayISO()) ?? new Date();
    setView({ year: now.getFullYear(), month: now.getMonth() });
    setSelected(todayISO());
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      {wallpaper ? (
        <Image source={{ uri: wallpaper }} style={styles.fill} resizeMode="cover" />
      ) : null}
      {wallpaper ? (
        <View
          pointerEvents="none"
          style={[styles.fill, { backgroundColor: ink, opacity: overlay }]}
        />
      ) : null}

      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView
          style={styles.safe}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}>
          <NeoCard style={styles.headerCard}>
            <View style={styles.headerTop}>
              <View style={styles.flex}>
                <NeoText variant="label" color="#4A4A4A">
                  PLANNER
                </NeoText>
                <NeoText variant="title">{formatMonthYear(view.year, view.month)}</NeoText>
              </View>

              <View style={styles.navGroup}>
                <NeoButton
                  label="Previous month"
                  iconOnly
                  size="sm"
                  variant="surface"
                  onPress={() => goToMonth(-1)}
                  icon={<ChevronLeft size={17} color={ink} strokeWidth={3} />}
                />
                <NeoButton
                  label="Next month"
                  iconOnly
                  size="sm"
                  variant="surface"
                  onPress={() => goToMonth(1)}
                  icon={<ChevronRight size={17} color={ink} strokeWidth={3} />}
                />
              </View>
            </View>

            <View style={styles.headerBottom}>
              <NeoButton label="Today" size="sm" variant="secondary" onPress={goToday} />
              <NeoText variant="caption" color="#3A3A3A">
                {monthDebts === 0
                  ? 'NO DEBTS DUE THIS MONTH'
                  : `${pluralize(monthDebts, 'DEBT')} DUE THIS MONTH`}
              </NeoText>
            </View>
          </NeoCard>

          <MonthGrid
            year={view.year}
            month={view.month}
            selected={selected}
            today={today}
            marks={marks}
            onSelect={setSelected}
          />

          {!wallpaper ? (
            <View
              style={[
                styles.wallpaperHint,
                {
                  borderColor: ink,
                  borderWidth,
                  borderRadius: radius,
                  backgroundColor: palette.surface,
                },
              ]}>
              <View style={styles.flex}>
                <NeoText variant="label">BLANK CANVAS</NeoText>
                <NeoText variant="caption" color="#4A4A4A">
                  SET A PHOTO WALLPAPER BEHIND THIS CALENDAR.
                </NeoText>
              </View>
              <NeoButton
                label="Open studio"
                iconOnly
                size="sm"
                variant="secondary"
                onPress={() => router.push('/studio')}
                icon={<ImagePlus size={16} color={palette.altInk} strokeWidth={3} />}
              />
            </View>
          ) : null}

          <NeoCard style={styles.agendaCard}>
            <DayAgenda
              date={selected}
              tasks={dayTasks}
              debts={dayDebts}
              onAddTask={(title) => actions.addTask({ title, date: selected })}
              onToggleTask={actions.toggleTask}
              onDeleteTask={actions.deleteTask}
            />
          </NeoCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 28,
    gap: 16,
  },
  flex: {
    flex: 1,
  },
  headerCard: {
    gap: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  navGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  headerBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  wallpaperHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  agendaCard: {
    padding: 12,
  },
});
