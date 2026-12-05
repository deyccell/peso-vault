/**
 * Reminder control shared by the debt form and the task composer.
 *
 * A switch decides whether an alert exists at all, preset chips cover the
 * common times, and a ±30 minute stepper allows any other time. The value is
 * always a local `HH:MM` string, so the notification scheduler can build an
 * exact DATE trigger without parsing prose.
 */
import { Bell, Minus, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { NeoButton } from '@/components/neo/neo-button';
import { NeoChip } from '@/components/neo/neo-chip';
import { NeoText } from '@/components/neo/neo-text';
import { NeoToggle } from '@/components/neo/neo-toggle';
import { useTheme } from '@/context/ui-theme';
import { REMINDER_PRESETS, formatClockLabel, shiftClock } from '@/lib/date';

export type NeoReminderProps = {
  enabled: boolean;
  /** Local `HH:MM`. */
  time: string;
  onToggle: (enabled: boolean) => void;
  onChangeTime: (time: string) => void;
  label?: string;
  hint?: string;
  accessibilityLabel?: string;
};

export function NeoReminder({
  enabled,
  time,
  onToggle,
  onChangeTime,
  label = 'REMINDER',
  hint,
  accessibilityLabel = 'Reminder',
}: NeoReminderProps) {
  const { palette, borderWidth, radius, ink } = useTheme();

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <View style={styles.titleRow}>
            <Bell size={13} color={ink} strokeWidth={3} />
            <NeoText variant="label">{label}</NeoText>
          </View>
          <NeoText variant="caption" color="#4A4A4A">
            {enabled
              ? `LOCAL ALERT AT ${formatClockLabel(time)}.`
              : 'NO ALERT WILL BE SCHEDULED.'}
          </NeoText>
        </View>
        <NeoToggle
          value={enabled}
          onChange={onToggle}
          accessibilityLabel={accessibilityLabel}
        />
      </View>

      {enabled ? (
        <View
          style={[
            styles.body,
            {
              backgroundColor: palette.inset,
              borderColor: ink,
              borderWidth: 2,
              borderRadius: radius,
            },
          ]}>
          <View style={styles.presets}>
            {REMINDER_PRESETS.map((preset) => (
              <NeoChip
                key={preset}
                label={formatClockLabel(preset)}
                selected={time === preset}
                onPress={() => onChangeTime(preset)}
                accessibilityHint={`Remind me at ${formatClockLabel(preset)}`}
              />
            ))}
          </View>

          <View style={styles.stepperRow}>
            <NeoButton
              label="30 minutes earlier"
              iconOnly
              size="sm"
              variant="surface"
              onPress={() => onChangeTime(shiftClock(time, -30))}
              icon={<Minus size={16} color={ink} strokeWidth={3} />}
            />
            <View style={styles.clockBox}>
              <NeoText variant="heading">{formatClockLabel(time)}</NeoText>
            </View>
            <NeoButton
              label="30 minutes later"
              iconOnly
              size="sm"
              variant="surface"
              onPress={() => onChangeTime(shiftClock(time, 30))}
              icon={<Plus size={16} color={ink} strokeWidth={3} />}
            />
          </View>

          {hint ? (
            <NeoText variant="caption" color="#3A3A3A">
              {hint}
            </NeoText>
          ) : null}
        </View>
      ) : null}

      {!enabled && hint ? (
        <NeoText variant="caption" color="#3A3A3A">
          {hint}
        </NeoText>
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
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  body: {
    padding: 8,
    gap: 8,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  clockBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
