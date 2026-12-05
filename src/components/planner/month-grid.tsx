/**
 * The planner's month grid — a printed wall calendar, not a Google Calendar.
 *
 * A fixed 6x7 matrix means the card never changes height between months, and
 * every cell carries its own state: selected (accent fill), today (underline
 * bar), unpaid debts (red count), tasks (ink square).
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { hardShadow, useTheme } from '@/context/ui-theme';
import { buildMonthMatrix, WEEKDAYS_MINI } from '@/lib/date';
import type { ISODate } from '@/types';

export type DayMark = {
  tasks: number;
  tasksDone: number;
  debts: number;
};

export type MonthGridProps = {
  year: number;
  month: number;
  selected: ISODate;
  today: ISODate;
  marks: Record<ISODate, DayMark>;
  onSelect: (date: ISODate) => void;
};

export function MonthGrid({
  year,
  month,
  selected,
  today,
  marks,
  onSelect,
}: MonthGridProps) {
  const { palette, radius, borderWidth, ink, shadow } = useTheme();
  const cells = buildMonthMatrix(year, month);

  return (
    <View style={styles.wrap}>
      <View style={hardShadow(shadow)}>
        <View
          style={[
            styles.frame,
            {
              backgroundColor: palette.surface,
              borderColor: ink,
              borderWidth,
              borderRadius: radius,
            },
          ]}>
        <View
          style={[
            styles.weekRow,
            {
              backgroundColor: palette.inset,
              borderBottomColor: ink,
              borderBottomWidth: 2,
              borderTopLeftRadius: Math.max(0, radius - borderWidth),
              borderTopRightRadius: Math.max(0, radius - borderWidth),
            },
          ]}>
          {WEEKDAYS_MINI.map((day, index) => (
            <View key={`${day}-${index}`} style={styles.weekCell}>
              <NeoText variant="caption" align="center" color="#3A3A3A">
                {day}
              </NeoText>
            </View>
          ))}
        </View>

        <View style={styles.grid}>
          {cells.map((iso, index) => {
            const column = index % 7;
            const row = Math.floor(index / 7);
            const edges = {
              borderRightColor: ink,
              borderBottomColor: ink,
              borderRightWidth: column === 6 ? 0 : 2,
              borderBottomWidth: row === 5 ? 0 : 2,
            };

            if (!iso) {
              return (
                <View
                  key={`blank-${index}`}
                  style={[styles.cellWrap, edges, { backgroundColor: palette.inset }]}
                />
              );
            }

            const mark = marks[iso];
            const isSelected = iso === selected;
            const isTodayCell = iso === today;

            return (
              <View key={iso} style={[styles.cellWrap, edges]}>
                <Pressable
                  onPress={() => onSelect(iso)}
                  accessibilityRole="button"
                  accessibilityLabel={`${iso}${mark?.debts ? `, ${mark.debts} debts due` : ''}${
                    mark?.tasks ? `, ${mark.tasks} tasks` : ''
                  }`}
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [
                    styles.cell,
                    {
                      backgroundColor: isSelected
                        ? palette.accent
                        : pressed
                          ? palette.inset
                          : 'transparent',
                    },
                  ]}>
                  <NeoText
                    variant="mono"
                    color={isSelected ? palette.accentInk : ink}
                    style={styles.dayNumber}>
                    {Number(iso.slice(8, 10))}
                  </NeoText>

                  <View style={styles.marks}>
                    {mark && mark.debts > 0 ? (
                      <View
                        style={[
                          styles.debtMark,
                          {
                            backgroundColor: isSelected ? palette.accentInk : palette.danger,
                          },
                        ]}>
                        <NeoText
                          variant="caption"
                          color={isSelected ? palette.accent : '#FFFFFF'}
                          style={styles.debtCount}>
                          {mark.debts}
                        </NeoText>
                      </View>
                    ) : null}

                    {mark && mark.tasks > 0 ? (
                      <View
                        style={[
                          styles.taskMark,
                          {
                            backgroundColor:
                              mark.tasksDone >= mark.tasks
                                ? palette.success
                                : isSelected
                                  ? palette.accentInk
                                  : ink,
                          },
                        ]}
                      />
                    ) : null}
                  </View>

                  {isTodayCell ? (
                    <View
                      style={[
                        styles.todayBar,
                        { backgroundColor: isSelected ? palette.accentInk : ink },
                      ]}
                    />
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>
      </View>

      <View style={styles.legend}>
        <View style={[styles.legendDot, { backgroundColor: palette.danger }]} />
        <NeoText variant="caption" color="#3A3A3A">
          DEBT DUE
        </NeoText>
        <View style={[styles.legendSquare, { backgroundColor: ink }]} />
        <NeoText variant="caption" color="#3A3A3A">
          TASK
        </NeoText>
        <View style={[styles.legendDot, { backgroundColor: palette.success }]} />
        <NeoText variant="caption" color="#3A3A3A">
          TASKS DONE
        </NeoText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  frame: {
    overflow: 'hidden',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    width: `${100 / 7}%`,
    paddingVertical: 5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellWrap: {
    width: `${100 / 7}%`,
  },
  cell: {
    minHeight: 48,
    paddingHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 6,
    justifyContent: 'space-between',
  },
  dayNumber: {
    fontSize: 13,
  },
  marks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
  },
  debtMark: {
    minWidth: 14,
    height: 14,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  debtCount: {
    fontSize: 9,
    lineHeight: 11,
    letterSpacing: 0,
  },
  taskMark: {
    width: 8,
    height: 8,
  },
  todayBar: {
    position: 'absolute',
    left: 4,
    right: 4,
    bottom: 3,
    height: 3,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  legendDot: {
    width: 10,
    height: 10,
  },
  legendSquare: {
    width: 8,
    height: 8,
    marginLeft: 6,
  },
});
