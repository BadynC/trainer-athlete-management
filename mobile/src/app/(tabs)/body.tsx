import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { AppButton, EmptyState, ErrorNotice, LoadingState, Page, PageHeader, SectionTitle, Surface } from '../../components/ui';
import { MuscleMap } from '../../components/muscle-map';
import { deriveAllMuscleProgress, getTierRequirement, muscleTierColors } from '../../data/muscle-progress';
import { getMusclesForExercise } from '../../data/exercise-guides';
import { exercises } from '../../data/exercises';
import { useAppData } from '../../state/AppDataProvider';
import { colors, radius, spacing } from '../../theme';
import type { MuscleGroup, WorkoutSession } from '../../types';

const tierOrder = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite', 'World Class'] as const;
const achievements = [
  { id: 'first', title: 'First log', description: 'Record a first training session.', unlock: (sessions: WorkoutSession[]) => sessions.length >= 1 },
  { id: 'five', title: 'Five sessions', description: 'Complete five logged sessions.', unlock: (sessions: WorkoutSession[]) => sessions.length >= 5 },
  { id: 'ten', title: 'Ten movements', description: 'Log ten distinct strength movements.', unlock: (_sessions: WorkoutSession[], movements: number) => movements >= 10 },
];

function formatDay(value: string | null): string {
  if (!value) return 'No session logged yet';
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
    : 'Date unavailable';
}

export default function BodyScreen() {
  const { snapshot, error, refresh } = useAppData();
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<MuscleGroup>('Chest');
  const allProgress = useMemo(
    () =>
      snapshot
        ? deriveAllMuscleProgress(snapshot, snapshot.profile.weightUnit)
        : [],
    [snapshot],
  );

  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  const selectedProgress = allProgress.find((item) => item.muscle === selected);
  const nextTier = selectedProgress
    ? tierOrder[tierOrder.indexOf(selectedProgress.tier) + 1]
    : undefined;
  const selectedExercises = exercises.filter((exercise) =>
    getMusclesForExercise(exercise.id).includes(selected),
  );
  const exerciseIds = new Set(
    snapshot.sessions.flatMap((session) =>
      session.details
        .filter((set) => getMusclesForExercise(set.exerciseId).includes(selected))
        .map((set) => set.exerciseId),
    ),
  );
  const strengthMovementIds = new Set(
    snapshot.sessions.flatMap((session) =>
      session.details
        .filter((set) => ['Strength', 'Core'].includes(exercises.find((exercise) => exercise.id === set.exerciseId)?.category ?? ''))
        .map((set) => set.exerciseId),
    ),
  );
  const strengthSessions = snapshot.sessions.filter((session) =>
    session.details.some((set) =>
      ['Strength', 'Core'].includes(exercises.find((exercise) => exercise.id === set.exerciseId)?.category ?? ''),
    ),
  );
  const trainingDays = selectedProgress?.weeklyLoad ?? [];
  const bars = trainingDays.slice(-6);
  const maxBar = Math.max(1, ...bars.map((week) => week.sets));
  const achieved = achievements.map((achievement) => ({
    ...achievement,
    unlocked: achievement.unlock(snapshot.sessions, strengthMovementIds.size),
  }));
  const worldClassCount = allProgress.filter((item) => item.tier === 'World Class').length;

  return (
    <Page>
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}
      <PageHeader
        title="Body"
        subtitle="A training map built from the sets you actually log."
        trailing={
          <AppButton variant="quiet" accessibilityLabel="Open profile settings" onPress={() => router.push('/profile')}>
            Profile
          </AppButton>
        }
      />
      <View style={styles.heroLine}>
        <Text style={styles.heroMetric}>{allProgress.filter((item) => item.loggedSets > 0).length}</Text>
        <Text style={styles.heroCopy}>muscle groups with logged training</Text>
        <Text style={styles.tierCount}>{worldClassCount} WORLD CLASS</Text>
      </View>
      <View style={[styles.primaryLayout, width >= 980 && styles.primaryLayoutWide]}>
        <View style={[styles.mapColumn, width >= 980 && styles.mapColumnWide]}>
          <MuscleMap
            progress={allProgress}
            selected={selected}
            onSelect={setSelected}
          />
        </View>
        <View style={styles.detailColumn}>
          {selectedProgress ? (
            <>
              <Surface style={styles.detailSurface}>
                <View style={styles.detailHeading}>
                  <View style={styles.headingCopy}>
                    <Text style={styles.muscleName}>{selectedProgress.muscle}</Text>
                    <Text style={styles.detailSubhead}>
                      {selectedProgress.activatedRecently
                        ? 'Trained within the last 7 days'
                        : formatDay(selectedProgress.lastTrainedAt)}
                    </Text>
                  </View>
                  <View style={[styles.tierBadge, { borderColor: muscleTierColors[selectedProgress.tier] }]}>
                    <View style={[styles.tierDot, { backgroundColor: muscleTierColors[selectedProgress.tier] }]} />
                    <Text style={[styles.tierName, { color: muscleTierColors[selectedProgress.tier] }]}>
                      {selectedProgress.tier}
                    </Text>
                  </View>
                </View>
                <View style={styles.metricsRow}>
                  <Metric value={String(selectedProgress.loggedSets)} label="logged sets" />
                  <Metric value={String(selectedProgress.sessionCount)} label="sessions" />
                  <Metric value={String(selectedProgress.activeWeeks)} label="distinct weeks" />
                </View>
                <Text style={styles.requirement}>
                  {nextTier
                    ? `Next tier · ${nextTier} needs ${getTierRequirement(nextTier)}.`
                    : 'World Class is the highest logging milestone.'}
                </Text>
                <Text style={styles.metricFootnote}>
                  These are playful logging milestones, not a measure of muscle size, strength, or health.
                </Text>
                <Text style={styles.prLine}>
                  Personal record ·{' '}
                  {selectedProgress.personalRecord === null
                    ? 'No loaded reps logged'
                    : `${selectedProgress.personalRecord} ${snapshot.profile.weightUnit}`}
                </Text>
              </Surface>

              <Surface style={styles.trendSurface}>
                <SectionTitle title="Logged set trend" />
                {bars.length === 0 || bars.every((item) => item.sets === 0) ? (
                  <EmptyState title="No strength sets yet." detail="Log a set for this group to build a real trend." />
                ) : (
                  <View style={styles.chart}>
                    {bars.map((week) => (
                      <View key={week.week} style={styles.chartColumn}>
                        <Text style={styles.chartValue}>{week.sets || ''}</Text>
                        <View style={styles.barTrack}>
                          <View
                            style={[
                              styles.barFill,
                              { height: `${Math.max(6, (week.sets / maxBar) * 100)}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.chartLabel}>
                          {week.week.slice(5)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
                <Text style={styles.metricFootnote}>Actual logged sets for this muscle group by week.</Text>
              </Surface>

              <View style={styles.recentBlock}>
                <SectionTitle title="Recent training" />
                {selectedProgress.recentSessions.length === 0 ? (
                  <EmptyState title="No training history yet." detail="Your sessions appear here after you log them." />
                ) : (
                  selectedProgress.recentSessions.map((session) => {
                    const matchedSets = session.details.filter((set) =>
                      getMusclesForExercise(set.exerciseId).includes(selected),
                    );
                    return (
                      <View key={session.id} style={styles.historyRow}>
                        <View style={styles.historyCopy}>
                          <Text style={styles.historyTitle}>{session.title}</Text>
                          <Text style={styles.historyMeta}>
                            {matchedSets.length} sets · {formatDay(session.completedAt)}
                          </Text>
                        </View>
                        <Text style={styles.historyArrow}>↗</Text>
                      </View>
                    );
                  })
                )}
              </View>
              <View style={styles.recentBlock}>
                <SectionTitle title="Movements for this group" />
                <View style={styles.exerciseLinks}>
                  {selectedExercises.map((exercise) => (
                    <Pressable
                      key={exercise.id}
                      accessibilityRole="link"
                      onPress={() => router.push({ pathname: '/exercise-guide', params: { exerciseId: exercise.id } })}
                      style={styles.exerciseLink}
                    >
                      <Text style={styles.exerciseLinkName}>{exercise.name}</Text>
                      <Text style={styles.exerciseLinkMeta}>{exercise.equipment}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </>
          ) : null}
        </View>
      </View>

      <View style={styles.gamification}>
        <View style={styles.achievementHeader}>
          <View>
            <Text style={styles.challengeTitle}>Your training milestones</Text>
            <Text style={styles.challengeCopy}>
              {strengthSessions.length} logged sessions · {strengthMovementIds.size} movements explored · {exerciseIds.size} movements for {selected.toLowerCase()}
            </Text>
          </View>
          <Text style={styles.challengeProgress}>{selectedProgress?.activeWeeks ?? 0} WKS</Text>
        </View>
        <View style={styles.achievementList}>
          {achieved.map((badge) => (
            <View key={badge.id} style={[styles.achievement, !badge.unlocked && styles.achievementLocked]}>
              <View style={[styles.achievementMark, badge.unlocked && styles.achievementMarkUnlocked]}>
                <Text style={[styles.achievementMarkText, badge.unlocked && styles.achievementMarkTextUnlocked]}>
                  {badge.unlocked ? '✓' : '·'}
                </Text>
              </View>
              <View style={styles.achievementCopy}>
                <Text style={styles.achievementTitle}>{badge.title}</Text>
                <Text style={styles.achievementDetail}>{badge.description}</Text>
              </View>
              <Text style={styles.achievementState}>{badge.unlocked ? 'EARNED' : 'LOCKED'}</Text>
            </View>
          ))}
        </View>
      </View>

      <Surface style={styles.methodSurface}>
        <Text style={styles.methodTitle}>How muscle tiers work</Text>
        <Text style={styles.methodCopy}>
          Tier progress counts logged sets from strength and core exercises, the number of distinct sessions,
          and the number of weeks with those sessions. It excludes cardio and mobility from tier totals.
          Secondary muscles count as trained when their exercise guide lists them. The thresholds are{' '}
          {getTierRequirement('Novice')}; Intermediate 20 sets / 4 sessions / 2 weeks; Advanced 45 / 8 / 4;
          Elite 90 / 14 / 8; World Class 150 / 24 / 12. This is a game-like history summary, not a validated
          development or performance score.
        </Text>
      </Surface>
    </Page>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heroLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    flexWrap: 'wrap',
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
    paddingBottom: spacing.md,
  },
  heroMetric: {
    color: colors.accent,
    fontSize: 32,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroCopy: {
    flex: 1,
    color: colors.muted,
    fontSize: 14,
  },
  tierCount: {
    color: colors.warning,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  primaryLayout: {
    gap: spacing.lg,
  },
  primaryLayoutWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  mapColumn: {
    width: '100%',
  },
  mapColumnWide: {
    width: '52%',
  },
  detailColumn: {
    flex: 1,
    gap: spacing.md,
    minWidth: 0,
  },
  detailSurface: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  detailHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headingCopy: {
    flex: 1,
    gap: 4,
  },
  muscleName: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  detailSubhead: {
    color: colors.muted,
    fontSize: 12,
  },
  tierBadge: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  tierDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tierName: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: spacing.md,
  },
  metric: {
    flex: 1,
    gap: 3,
  },
  metricValue: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 10,
  },
  requirement: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  metricFootnote: {
    color: colors.subtle,
    fontSize: 11,
    lineHeight: 16,
  },
  prLine: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  trendSurface: {
    gap: spacing.md,
  },
  chart: {
    height: 142,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    gap: spacing.sm,
  },
  chartColumn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  chartValue: {
    height: 15,
    color: colors.muted,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    width: '100%',
    height: 100,
    justifyContent: 'flex-end',
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.raised,
  },
  barFill: {
    width: '100%',
    minHeight: 3,
    backgroundColor: colors.accent,
    borderRadius: 5,
  },
  chartLabel: {
    color: colors.subtle,
    fontSize: 9,
  },
  recentBlock: {
    gap: spacing.sm,
  },
  historyRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  historyCopy: {
    flex: 1,
    gap: 4,
  },
  historyTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  historyMeta: {
    color: colors.muted,
    fontSize: 11,
  },
  historyArrow: {
    color: colors.accent,
    fontSize: 19,
  },
  exerciseLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  exerciseLink: {
    flexBasis: '47%',
    minHeight: 56,
    justifyContent: 'center',
    gap: 3,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  exerciseLinkName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  exerciseLinkMeta: {
    color: colors.subtle,
    fontSize: 10,
  },
  gamification: {
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  achievementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  challengeTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  challengeCopy: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  challengeProgress: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  achievementList: {
    gap: spacing.xs,
  },
  achievement: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  achievementLocked: {
    opacity: 0.56,
  },
  achievementMark: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  achievementMarkUnlocked: {
    backgroundColor: colors.accentDim,
    borderColor: colors.accent,
  },
  achievementMarkText: {
    color: colors.subtle,
    fontSize: 18,
  },
  achievementMarkTextUnlocked: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
  },
  achievementCopy: {
    flex: 1,
    gap: 3,
  },
  achievementTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  achievementDetail: {
    color: colors.muted,
    fontSize: 11,
  },
  achievementState: {
    color: colors.subtle,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  methodSurface: {
    gap: spacing.sm,
    backgroundColor: '#0D141C',
  },
  methodTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  methodCopy: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  tierLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  legendTier: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendTierLabel: {
    color: colors.muted,
    fontSize: 10,
  },
});
