/**
 * The shared printed date picker used by both composers.
 *
 * The collapsed field shows the chosen day; tapping it opens a month grid with
 * the same Sunday-first geometry as the planner. Quick chips sit above the grid
 * so the two most common answers (today, yesterday / next week) are one tap.
 *
 * Columns use `14.28%` with `maxWidth` so seven days always fit on one row and
 * never wrap the last column out of the card.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoChip } from '@/components/neo/neo-chip';
import { NeoText } from '@/components/neo/neo-text';
import { useTheme } from '@/context/ui-theme';
import {
  addMonths,
  buildMonthMatrix,
  dueLabel,
  formatDayLabel,
  formatMonthYear,
  parseISODate,
  todayISO,
  WEEKDAYS_MINI,
} from '@/lib/date';
import type { ISODate } from '@/types';

export type DatePreset = {
  label: string;
  date: ISODate;
};

export type DatePickerFieldProps = {
  label: string;
  value: ISODate;
  onChange: (iso: ISODate) => void;
  presets?: DatePreset[];
  /** Overrides the right-hand caption (debts use the due-date wording). */
  describeDate?: (iso: ISODate) => string;
};

type MonthView = { year: number; month: number };

function monthOf(iso: ISODate): MonthView {
  const date = parseISODate(iso) ?? new Date();
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function DatePickerField({
  label,
  value,
  onChange,
  presets = [],
  describeDate,
}: DatePickerFieldProps) {
  const { palette, radius, borderWidth, ink } = useTheme();
  const [view, setView] = useState<MonthView>(() => monthOf(value));
  const [gridOpen, setGridOpen] = useState(false);

  // Follow the value when a preset (or the parent's reset) moves it.
  useEffect(() => {
    setView(monthOf(value));
  }, [value]);

  const pick = (iso: ISODate) => {
    onChange(iso);
    setGridOpen(false);
  };

  const cells = buildMonthMatrix(view.year, view.month);
  const today = todayISO();
  const year = parseISODate(value)?.getFullYear();
  const currentYear = new Date().getFullYear();

  return (
    <View style={styles.wrap}>
      <View style={styles.sectionHead}>
        <NeoText variant="label" color="#4A4A4A">
          {label}
        </NeoText>
        <NeoText variant="caption" color="#4A4A4A">
          {describeDate ? describeDate(value) : dueLabel(value)}
        </NeoText>
      </View>

      <Pressable
        onPress={() => setGridOpen((open) => !open)}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${formatDayLabel(value)}`}
        accessibilityHint="Opens the month calendar"
        style={[
          styles.dateField,
          {
            backgroundColor: palette.surface,
            borderColor: ink,
            borderWidth,
            borderRadius: radius,
          },
        ]}>
        <View style={styles.flex}>
          <NeoText variant="heading">
            {formatDayLabel(value)}
            {year && year !== currentYear ? ` ${year}` : ''}
          </NeoText>
          <NeoText variant="caption" color="#4A4A4A">
            {gridOpen ? 'TAP A DAY BELOW' : 'TAP TO CHANGE'}
          </NeoText>
        </View>
        <ChevronRight
          size={18}
          color={ink}
          strokeWidth={3}
          style={gridOpen ? styles.chevronOpen : undefined}
        />
      </Pressable>

      {presets.length > 0 ? (
        <View style={styles.presets}>
          {presets.map((preset) => (
            <NeoChip
              key={`${preset.label}-${preset.date}`}
              label={preset.label}
              selected={preset.date === value}
              onPress={() => pick(preset.date)}
            />
          ))}
        </View>
      ) : null}

      {gridOpen ? (
        <View
          style={[
            styles.calendar,
            {
              backgroundColor: palette.inset,
              borderColor: ink,
              borderWidth,
              borderRadius: radius,
            },
          ]}>
          <View style={styles.monthRow}>
            <NeoButton
              label="Previous month"
              iconOnly
              size="sm"
              variant="surface"
              onPress={() => setView((current) => addMonths(current.year, current.month, -1))}
              icon={<ChevronLeft size={16} color={ink} strokeWidth={3} />}
            />
            <NeoText variant="label" numberOfLines={1} adjustsFontSizeToFit>
              {formatMonthYear(view.year, view.month)}
            </NeoText>
            <NeoButton
              label="Next month"
              iconOnly
              size="sm"
              variant="surface"
              onPress={() => setView((current) => addMonths(current.year, current.month, 1))}
              icon={<ChevronRight size={16} color={ink} strokeWidth={3} />}
            />
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS_MINI.map((day, index) => (
              <View key={`${day}-${index}`} style={styles.cellWrap}>
                <NeoText variant="caption" align="center" color="#4A4A4A">
                  {day}
                </NeoText>
              </View>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((iso, index) => {
              if (!iso) {
                return <View key={`blank-${index}`} style={styles.cellWrap} />;
              }
              const selected = iso === value;
              const isTodayCell = iso === today;

              return (
                <View key={iso} style={styles.cellWrap}>
                  <Pressable
                    onPress={() => pick(iso)}
                    accessibilityRole="button"
                    accessibilityLabel={formatDayLabel(iso)}
                    accessibilityState={{ selected }}
                    style={[
                      styles.cell,
                      {
                        backgroundColor: selected ? palette.accent : palette.surface,
                        borderColor: ink,
                        borderWidth: isTodayCell || selected ? 2 : 1,
                      },
                    ]}>
                    <NeoText
                      variant="mono"
                      color={selected ? palette.accentInk : ink}
                      align="center">
                      {Number(iso.slice(8, 10))}
                    </NeoText>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  flex: {
    flex: 1,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  chevronOpen: {
    transform: [{ rotate: '90deg' }],
  },
  presets: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  calendar: {
    padding: 8,
    gap: 4,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
    paddingBottom: 4,
  },
  weekRow: {
    flexDirection: 'row',
    paddingHorizontal: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 1,
  },
  cellWrap: {
    width: '14.28%',
    maxWidth: '14.28%',
    padding: 2,
  },
  cell: {
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
