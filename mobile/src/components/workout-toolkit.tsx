import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  Chip,
  Divider,
  EmptyState,
  SectionTitle,
  Surface,
  TextField,
  formatDate,
} from './ui';
import { basketballDrills } from '../data/basketball';
import { createId } from '../data/database';
import { colors, spacing } from '../theme';
import type {
  ActivityCategory,
  ActivityLog,
  ScheduledWorkout,
  Workout,
  WorkoutSession,
  WeightUnit,
} from '../types';

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateFromKey(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
}

function formatDay(value: string): string {
  const date = dateFromKey(value);
  return date
    ? date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
    : formatDate(value);
}

function ScheduleEntry({
  event,
  onRemove,
}: {
  event: ScheduledWorkout;
  onRemove: (id: string) => Promise<boolean>;
}) {
  return (
    <View style={styles.listRow}>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{event.title}</Text>
        <Text style={styles.rowDetail}>{formatDay(event.scheduledFor)}</Text>
      </View>
      <AppButton
        variant="quiet"
        style={styles.removeButton}
        accessibilityLabel={`Remove ${event.title} from schedule`}
        onPress={() => void onRemove(event.id)}
      >
        Remove
      </AppButton>
    </View>
  );
}

export function SchedulePanel({
  workouts,
  scheduledWorkouts,
  onSchedule,
  onRemove,
}: {
  workouts: Workout[];
  scheduledWorkouts: ScheduledWorkout[];
  onSchedule: (item: ScheduledWorkout) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
}) {
  const [workoutId, setWorkoutId] = useState(workouts[0]?.id ?? '');
  const [date, setDate] = useState(localDateKey(new Date()));
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const selectedWorkout = workouts.find((workout) => workout.id === workoutId) ?? workouts[0];
  const events = useMemo(
    () => [...scheduledWorkouts].sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor)),
    [scheduledWorkouts],
  );
  const today = localDateKey(new Date());
  const upcoming = events.filter((event) => event.scheduledFor >= today);
  const previous = events.filter((event) => event.scheduledFor < today);

  async function saveSchedule() {
    if (saving) return;
    if (!selectedWorkout) {
      setFormError('Create a workout plan before scheduling it.');
      return;
    }
    if (!dateFromKey(date)) {
      setFormError('Enter a real date in YYYY-MM-DD format.');
      return;
    }
    if (date < today) {
      setFormError('Choose today or a future date for a scheduled workout.');
      return;
    }
    setFormError(null);
    setNotice(null);
    setSaving(true);
    try {
      const saved = await onSchedule({
        id: createId('schedule'),
        workoutId: selectedWorkout.id,
        title: selectedWorkout.name,
        scheduledFor: date,
        createdAt: new Date().toISOString(),
        notes: '',
      });
      if (saved) setNotice(`${selectedWorkout.name} scheduled for ${formatDay(date)}.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.panel}>
      <SectionTitle title="Plan a session" />
      {workouts.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {workouts.map((workout) => (
            <Chip
              key={workout.id}
              selected={workout.id === (selectedWorkout?.id ?? '')}
              onPress={() => setWorkoutId(workout.id)}
            >
              {workout.name}
            </Chip>
          ))}
        </ScrollView>
      ) : (
        <EmptyState title="No workout plans yet." detail="Create a plan before adding it to your schedule." />
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityLabel="Choose a day for your workout"
      >
        {Array.from({ length: 7 }, (_, index) => {
          const day = new Date();
          day.setDate(day.getDate() + index);
          const key = localDateKey(day);
          return (
            <Chip key={key} selected={date === key} onPress={() => setDate(key)}>
              {`${index === 0 ? 'Today' : day.toLocaleDateString(undefined, { weekday: 'short' })} ${day.getDate()}`}
            </Chip>
          );
        })}
      </ScrollView>
      <TextField
        label="Date"
        accessibilityLabel="Scheduled date in year-month-day format"
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
        maxLength={10}
        autoCapitalize="none"
        returnKeyType="done"
      />
      {formError ? <Text style={styles.error}>{formError}</Text> : null}
      {notice ? <Text style={styles.success}>{notice}</Text> : null}
      <AppButton disabled={!selectedWorkout || saving} onPress={() => void saveSchedule()}>
        {saving ? 'Saving…' : 'Schedule workout'}
      </AppButton>

      <SectionTitle title="Upcoming schedule" />
      {upcoming.length === 0 ? (
        <EmptyState title="Your calendar is clear." detail="Scheduled sessions will be saved on this device." />
      ) : (
        upcoming.map((event, index) => (
          <View key={event.id}>
            {index > 0 ? <Divider /> : null}
            <ScheduleEntry event={event} onRemove={onRemove} />
          </View>
        ))
      )}
      {previous.length > 0 ? (
        <>
          <SectionTitle title="Earlier schedule" />
          {previous.map((event, index) => (
            <View key={event.id}>
              {index > 0 ? <Divider /> : null}
              <ScheduleEntry event={event} onRemove={onRemove} />
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

function getWeekStart(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

export function ProgressPanel({
  sessions,
  activities,
  weeklyGoal,
  weightUnit,
}: {
  sessions: WorkoutSession[];
  activities: ActivityLog[];
  weeklyGoal: number;
  weightUnit: WeightUnit;
}) {
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const weeks = useMemo(() => {
    const currentStart = getWeekStart(new Date());
    return Array.from({ length: 6 }, (_, index) => {
      const start = new Date(currentStart);
      start.setDate(start.getDate() - (5 - index) * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      const count = sessions.filter((session) => {
        const completedAt = new Date(session.completedAt);
        return completedAt >= start && completedAt < end;
      }).length;
      return {
        key: localDateKey(start),
        label: index === 5 ? 'This week' : start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        count,
      };
    });
  }, [sessions]);
  const maxCount = Math.max(weeklyGoal, ...weeks.map((week) => week.count), 1);
  const totalSets = sessions.reduce((total, session) => total + session.completedSets, 0);
  const activeMinutes = sessions.reduce((total, session) => total + session.durationMinutes, 0) +
    activities.reduce((total, activity) => total + activity.durationMinutes, 0);
  const exerciseNames = Array.from(
    new Map(
      sessions.flatMap((session) =>
        session.details
          .filter((set) => set.weight !== null && set.weight > 0 && set.weightUnit === weightUnit && set.measureUnit === 'reps')
          .map((set) => [set.exerciseId, set.exerciseName] as const),
      ),
    ),
  );
  const selectedId = exerciseNames.find(([id]) => id === selectedExerciseId)?.[0] ?? exerciseNames[0]?.[0];
  const exercisePoints = sessions
    .map((session) => {
      const weights = session.details.flatMap((set) =>
        set.exerciseId === selectedId &&
        set.weight !== null &&
        set.weight > 0 &&
        set.weightUnit === weightUnit &&
        set.measureUnit === 'reps'
          ? [set.weight]
          : [],
      );
      return weights.length > 0
        ? { date: session.completedAt, value: Math.max(...weights) }
        : null;
    })
    .filter((point): point is { date: string; value: number } => point !== null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-6);
  const maxExerciseLoad = Math.max(...exercisePoints.map((point) => point.value), 1);

  return (
    <View style={styles.panel}>
      <SectionTitle title="Training trend" />
      <Surface style={styles.chartSurface}>
        <Text style={styles.chartTitle}>Completed workouts · last 6 weeks</Text>
        <View accessibilityLabel="Weekly completed workout counts" style={styles.chart}>
          {weeks.map((week) => (
            <View key={week.key} style={styles.barColumn}>
              <Text style={styles.barValue}>{week.count}</Text>
              <View style={styles.barTrack}>
                <View
                  accessibilityLabel={`${week.label}: ${week.count} workouts`}
                  style={[
                    styles.barFill,
                    { height: `${Math.max(week.count > 0 ? 8 : 0, (week.count / maxCount) * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.barLabel}>{week.label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.chartHint}>
          Weekly target: {weeklyGoal}. Each bar shows saved workout sessions; unfinished plans are not counted.
        </Text>
      </Surface>
        <SectionTitle title="Strength progression" />
        {exerciseNames.length === 0 ? (
          <EmptyState
            title="No loaded sets for this unit yet."
            detail={`Log a weight in ${weightUnit} during a strength session to see a per-exercise trend.`}
          />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {exerciseNames.map(([id, name]) => (
                <Chip
                  key={id}
                  selected={id === selectedId}
                  onPress={() => setSelectedExerciseId(id)}
                >
                  {name}
                </Chip>
              ))}
            </ScrollView>
            <Surface style={styles.chartSurface}>
              <Text style={styles.chartTitle}>Best logged set · {exerciseNames.find(([id]) => id === selectedId)?.[1]}</Text>
              <Text style={styles.chartHint}>
                Weight {weightUnit} · highest set load in each saved session
              </Text>
              <View style={styles.chart} accessibilityLabel="Recent per-session strength loads">
                {exercisePoints.map((point) => (
                  <View key={point.date} style={styles.barColumn}>
                    <Text style={styles.barValue}>{Number(point.value.toFixed(1))}</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { height: `${(point.value / maxExerciseLoad) * 100}%` }]} />
                    </View>
                    <Text style={styles.barLabel}>
                      {new Date(point.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </Text>
                  </View>
                ))}
              </View>
              {exercisePoints.length < 2 ? (
                <Text style={styles.chartHint}>Log another session with this movement to compare loads over time.</Text>
              ) : null}
            </Surface>
          </>
        )}
      <View style={styles.statRow}>
        <Surface style={styles.statCard}>
          <Text style={styles.statValue}>{totalSets}</Text>
          <Text style={styles.statLabel}>SETS LOGGED</Text>
        </Surface>
        <Surface style={styles.statCard}>
          <Text style={styles.statValue}>{activeMinutes}</Text>
          <Text style={styles.statLabel}>ACTIVE MINUTES</Text>
        </Surface>
      </View>
      <Text style={styles.chartHint}>
        Progress is calculated from your locally saved workout and activity logs. Only the most recent 500 workouts and 12 weeks of activities are loaded.
      </Text>
    </View>
  );
}

const activityCategories: ActivityCategory[] = ['Cardio', 'Mobility', 'Basketball'];

export function ActivityPanel({
  activities,
  onSave,
  onRemove,
}: {
  activities: ActivityLog[];
  onSave: (activity: ActivityLog) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
}) {
  const [category, setCategory] = useState<ActivityCategory>('Cardio');
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState('');
  const [distance, setDistance] = useState('');
  const [effort, setEffort] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function saveActivity(
    details: { category?: ActivityCategory; title?: string; durationMinutes?: number } = {},
  ) {
    if (saving) return;
    const activityTitle = (details.title ?? title).trim();
    const duration = details.durationMinutes ?? Number(minutes);
    const activityCategory = details.category ?? category;
    const distanceValue =
      activityCategory === 'Cardio' && distance.trim() ? Number(distance) : null;
    const effortValue = effort.trim() ? Number(effort) : null;
    if (!activityTitle) {
      setFormError('Name the completed activity.');
      return;
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 600) {
      setFormError('Duration must be a whole number from 1 to 600 minutes.');
      return;
    }
    if (distanceValue !== null && (!Number.isFinite(distanceValue) || distanceValue <= 0)) {
      setFormError('Distance must be greater than zero, or leave it blank.');
      return;
    }
    if (effortValue !== null && (!Number.isInteger(effortValue) || effortValue < 1 || effortValue > 10)) {
      setFormError('Effort must be from 1 to 10, or leave it blank.');
      return;
    }
    setFormError(null);
    setNotice(null);
    setSaving(true);
    try {
      const saved = await onSave({
        id: createId('activity'),
        category: activityCategory,
        title: activityTitle,
        completedAt: new Date().toISOString(),
        durationMinutes: duration,
        distanceKm: distanceValue,
        effort: effortValue,
        notes: '',
      });
      if (saved) {
        setNotice(`${activityTitle} added to your activity log.`);
        if (!details.title) {
          setTitle('');
          setMinutes('');
          setDistance('');
          setEffort('');
        }
      }
    } finally {
      setSaving(false);
    }
  }

  const recent = activities.slice(0, 20);
  return (
    <View style={styles.panel}>
      <SectionTitle title="Cardio, mobility & activity" />
      <Text style={styles.chartHint}>
        Log completed activities separately from strength sessions. Duration and optional effort are your own entries.
      </Text>
      <View style={styles.chips}>
        {activityCategories.map((item) => (
          <Chip key={item} selected={category === item} onPress={() => setCategory(item)}>
            {item}
          </Chip>
        ))}
      </View>
      <TextField label="Activity" value={title} onChangeText={setTitle} placeholder="e.g. Easy bike ride" maxLength={70} />
      <TextField
        label="Duration (minutes)"
        value={minutes}
        onChangeText={(value) => setMinutes(value.replace(/[^0-9]/g, '').slice(0, 3))}
        placeholder="20"
        keyboardType="number-pad"
      />
      {category === 'Cardio' ? (
        <TextField
          label="Distance (km, optional)"
          value={distance}
          onChangeText={(value) => setDistance(value.replace(/[^0-9.]/g, '').slice(0, 7))}
          placeholder="Leave blank if not applicable"
          keyboardType="decimal-pad"
        />
      ) : null}
      <TextField
        label="Effort (1–10, optional)"
        value={effort}
        onChangeText={(value) => setEffort(value.replace(/[^0-9]/g, '').slice(0, 2))}
        placeholder="Leave blank"
        keyboardType="number-pad"
      />
      {formError ? <Text style={styles.error}>{formError}</Text> : null}
      {notice ? <Text style={styles.success}>{notice}</Text> : null}
      <AppButton disabled={saving} onPress={() => void saveActivity()}>
        {saving ? 'Saving…' : 'Save activity'}
      </AppButton>

      <SectionTitle title="Basketball skill work" />
      <Text style={styles.chartHint}>
        Short optional drills. Choose a comfortable pace and stop if you feel pain or unwell.
      </Text>
      {basketballDrills.map((drill, index) => (
        <View key={drill.id}>
          {index > 0 ? <Divider /> : null}
          <View style={styles.drillRow}>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{drill.name}</Text>
              <Text style={styles.rowDetail}>
                {drill.focus} · {drill.durationMinutes} min
              </Text>
              <Text style={styles.drillInstructions}>{drill.instructions}</Text>
            </View>
            <AppButton
              variant="secondary"
              disabled={saving}
              style={styles.logButton}
              onPress={() =>
                void saveActivity({
                  category: 'Basketball',
                  title: drill.name,
                  durationMinutes: drill.durationMinutes,
                })
              }
              accessibilityLabel={`Log completed ${drill.name}`}
            >
              Log
            </AppButton>
          </View>
        </View>
      ))}

      <SectionTitle title="Recent activity" />
      {recent.length === 0 ? (
        <EmptyState title="No activities logged yet." detail="Cardio, mobility, and basketball logs will appear here." />
      ) : (
        recent.map((activity, index) => (
          <View key={activity.id}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.listRow}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowTitle}>{activity.title}</Text>
                <Text style={styles.rowDetail}>
                  {activity.category} · {activity.durationMinutes} min
                  {activity.distanceKm ? ` · ${activity.distanceKm} km` : ''}
                </Text>
              </View>
              <View style={styles.activityActions}>
                <Text style={styles.rowDetail}>{formatDate(activity.completedAt)}</Text>
                <AppButton
                  variant="quiet"
                  style={styles.removeButton}
                  accessibilityLabel={`Remove ${activity.title} from activity log`}
                  onPress={() => void onRemove(activity.id)}
                >
                  Remove
                </AppButton>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chartSurface: {
    gap: spacing.md,
    backgroundColor: '#0E151D',
  },
  chartTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  chart: {
    minHeight: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  barValue: {
    minHeight: 18,
    color: colors.muted,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    width: '100%',
    height: 96,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    backgroundColor: colors.raised,
    borderRadius: 5,
  },
  barFill: {
    width: '100%',
    backgroundColor: colors.accent,
    borderRadius: 5,
  },
  barLabel: {
    color: colors.subtle,
    fontSize: 10,
    textAlign: 'center',
  },
  chartHint: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
  },
  statValue: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  listRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowCopy: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  rowDetail: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  removeButton: {
    minWidth: 76,
  },
  activityActions: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  success: {
    color: colors.success,
    fontSize: 13,
  },
  drillRow: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  drillInstructions: {
    color: colors.subtle,
    fontSize: 12,
    lineHeight: 18,
  },
  logButton: {
    minWidth: 64,
  },
});
