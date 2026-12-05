/**
 * The planner's month grid — a printed wall calendar, not a Google Calendar.
 *
 * A fixed 6x7 matrix means the card never changes height between months, and
 * every cell is a tiny noticeboard: the day number in the top-left, then the
 * unpaid debt tag and up to two task titles as sticker pills. Anything that
 * doesn't fit collapses into a `+N MORE` line so the six rows never stretch.
 */
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { NeoText } from '@/components/neo/neo-text';
import { hardShadow, useTheme } from '@/context/ui-theme';
import { buildMonthMatrix, WEEKDAYS_MINI } from '@/lib/date';
import type { ISODate, Peso } from '@/types';

/** How many previews the planner collects per day; the surplus becomes +N MORE. */
export const DAY_PREVIEW_LIMIT = 4;

/** Task pills printed in a cell. */
const MAX_TASK_PILLS = 2;
/** Debt tags printed in a cell; only the most urgent needs naming. */
const MAX_DEBT_TAGS = 1;
/** Fixed height shared by every cell, so the six rows stay aligned. */
const CELL_HEIGHT = 86;

export type DayTaskPreview = {
  id: string;
  title: string;
  done: boolean;
};

export type DayDebtPreview = {
  id: string;
  person: string;
  amount: Peso;
};

export type DayMark = {
  tasks: number;
  tasksDone: number;
  debts: number;
  /** Optional so a counts-only caller still typechecks. */
  taskPreviews?: DayTaskPreview[];
  debtPreviews?: DayDebtPreview[];
};

export type MonthGridProps = {
  year: number;
  month: number;
  selected: ISODate;
  today: ISODate;
  marks: Record<ISODate, DayMark>;
  onSelect: (date: ISODate) => void;
  /** Wallpaper URI rendered behind the grid, clipped to the inner border radius. */
  wallpaperUri: string | null;
  /** Black scrim opacity over the wallpaper (0 to 0.9). */
  overlay: number;
};

export function MonthGrid({
  year,
  month,
  selected,
  today,
  marks,
  onSelect,
  wallpaperUri,
  overlay,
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
          {wallpaperUri ? (
            <Image
              source={{ uri: wallpaperUri }}
              style={[
                styles.wallpaperImage,
                { borderRadius: Math.max(0, radius - borderWidth) },
              ]}
              resizeMode="cover"
            />
          ) : null}
          {wallpaperUri ? (
            <View
              style={[
                styles.wallpaperScrim,
                { backgroundColor: ink, opacity: overlay, borderRadius: Math.max(0, radius - borderWidth) },
              ]}
            />
          ) : null}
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

              // Previews are the real titles; the counts keep the overflow honest.
              const debtTags: DayDebtPreview[] = mark?.debtPreviews?.length
                ? mark.debtPreviews.slice(0, MAX_DEBT_TAGS)
                : mark && mark.debts > 0
                  ? [
                      {
                        id: `debt-fallback-${iso}`,
                        person: `${mark.debts} ${mark.debts === 1 ? 'DEBT' : 'DEBTS'} DUE`,
                        amount: 0,
                      },
                    ]
                  : [];

              const taskPills: DayTaskPreview[] = mark?.taskPreviews?.length
                ? mark.taskPreviews.slice(0, MAX_TASK_PILLS)
                : mark && mark.tasks > 0
                  ? [
                      {
                        id: `task-fallback-${iso}`,
                        title: `${mark.tasks} ${mark.tasks === 1 ? 'TASK' : 'TASKS'}`,
                        done: mark.tasksDone >= mark.tasks,
                      },
                    ]
                  : [];

              const totalItems = (mark?.debts ?? 0) + (mark?.tasks ?? 0);
              const hiddenItems = Math.max(
                0,
                totalItems - debtTags.length - taskPills.length,
              );

              const labelParts = [iso];
              if (mark?.debts) {
                labelParts.push(`${mark.debts} ${mark.debts === 1 ? 'debt' : 'debts'} due`);
              }
              if (mark?.tasks) {
                labelParts.push(
                  `${mark.tasks} ${mark.tasks === 1 ? 'task' : 'tasks'}${
                    mark.tasksDone ? `, ${mark.tasksDone} done` : ''
                  }`,
                );
              }

              return (
                <View key={iso} style={[styles.cellWrap, edges]}>
                  <Pressable
                    onPress={() => onSelect(iso)}
                    accessibilityRole="button"
                    accessibilityLabel={labelParts.join(', ')}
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
                    <View
                      style={[
                        styles.dayBadge,
                        isTodayCell
                          ? { backgroundColor: isSelected ? palette.accentInk : ink }
                          : null,
                      ]}>
                      <NeoText
                        variant="mono"
                        color={
                          isTodayCell
                            ? isSelected
                              ? palette.accent
                              : '#FFFFFF'
                            : isSelected
                              ? palette.accentInk
                              : ink
                        }
                        style={styles.dayNumber}>
                        {Number(iso.slice(8, 10))}
                      </NeoText>
                    </View>

                    <View style={styles.items}>
                      {debtTags.map((debt) => (
                        <View
                          key={debt.id}
                          style={[
                            styles.item,
                            { backgroundColor: palette.danger, borderColor: ink },
                          ]}>
                          <NeoText
                            variant="caption"
                            color="#FFFFFF"
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            allowFontScaling={false}
                            style={styles.itemText}>
                            {debt.person}
                          </NeoText>
                        </View>
                      ))}

                      {taskPills.map((task) => (
                        <View
                          key={task.id}
                          style={[
                            styles.item,
                            {
                              backgroundColor: task.done ? palette.inset : palette.highlight,
                              borderColor: ink,
                            },
                          ]}>
                          <NeoText
                            variant="caption"
                            color={ink}
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            allowFontScaling={false}
                            style={[styles.itemText, task.done ? styles.itemDone : null]}>
                            {task.title}
                          </NeoText>
                        </View>
                      ))}
                    </View>

                    {hiddenItems > 0 ? (
                      <NeoText
                        variant="caption"
                        color={isSelected ? palette.accentInk : '#3A3A3A'}
                        numberOfLines={1}
                        allowFontScaling={false}
                        style={styles.more}>
                        +{hiddenItems} MORE
                      </NeoText>
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.legend}>
        <View
          style={[
            styles.legendSwatch,
            { backgroundColor: palette.danger, borderColor: ink },
          ]}
        />
        <NeoText variant="caption" color="#3A3A3A">
          DEBT
        </NeoText>
        <View
          style={[
            styles.legendSwatch,
            { backgroundColor: palette.highlight, borderColor: ink },
          ]}
        />
        <NeoText variant="caption" color="#3A3A3A">
          TASK
        </NeoText>
        <View
          style={[
            styles.legendSwatch,
            { backgroundColor: palette.inset, borderColor: ink },
          ]}
        />
        <NeoText variant="caption" color="#3A3A3A" style={styles.legendStruck}>
          DONE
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
  wallpaperImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  wallpaperScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    width: '14.28%',
    maxWidth: '14.28%',
    paddingVertical: 5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
  },
  cellWrap: {
    width: '14.28%',
    maxWidth: '14.28%',
    minHeight: CELL_HEIGHT,
  },
  cell: {
    flex: 1,
    minHeight: CELL_HEIGHT,
    paddingHorizontal: 3,
    paddingTop: 3,
    paddingBottom: 3,
  },
  dayBadge: {
    alignSelf: 'flex-start',
    minWidth: 18,
    height: 16,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: {
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0,
  },
  items: {
    flex: 1,
    gap: 2,
    marginTop: 2,
  },
  item: {
    borderWidth: 1.5,
    paddingHorizontal: 2,
    paddingVertical: 1,
  },
  itemText: {
    fontSize: 8,
    lineHeight: 10,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  itemDone: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  more: {
    marginTop: 1,
    fontSize: 8,
    lineHeight: 10,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  legendSwatch: {
    width: 12,
    height: 10,
    borderWidth: 1.5,
  },
  legendStruck: {
    textDecorationLine: 'line-through',
  },
});
