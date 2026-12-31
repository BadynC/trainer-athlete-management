import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  ErrorNotice,
  LoadingState,
  Page,
  PageHeader,
  SectionTitle,
  Surface,
  TextField,
} from '../components/ui';
import { createId } from '../data/database';
import { getExerciseGuide } from '../data/exercise-guides';
import { useAppData } from '../state/AppDataProvider';
import { colors, radius, spacing } from '../theme';
import type { LoggedSet, WeightUnit } from '../types';

function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function currentTime(): number {
  return Date.now();
}

export default function WorkoutSessionScreen() {
  const { workoutId: routeWorkoutId } = useLocalSearchParams<{ workoutId?: string | string[] }>();
  const workoutId = Array.isArray(routeWorkoutId) ? routeWorkoutId[0] : routeWorkoutId;
  const { snapshot, error, refresh, recordSession } = useAppData();
  const workout = snapshot?.workouts.find((item) => item.id === workoutId);
  const startedAt = useRef<number | null>(null);
  const [completed, setCompleted] = useState<Record<string, number[]>>({});
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [loggedSets, setLoggedSets] = useState<LoggedSet[]>([]);
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [pausedSeconds, setPausedSeconds] = useState<number | null>(null);
  const [activeGuideExerciseId, setActiveGuideExerciseId] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedSummary, setSavedSummary] = useState<{
    title: string;
    minutes: number;
    completedSets: number;
    totalSets: number;
  } | null>(null);
  const totalSets = useMemo(
    () => workout?.exercises.reduce((total, exercise) => total + exercise.sets, 0) ?? 0,
    [workout],
  );
  const completedSets = Object.values(completed).reduce((total, sets) => total + sets.length, 0);
  const restRemaining =
    restEndsAt === null
      ? pausedSeconds
      : Math.max(0, Math.ceil((restEndsAt - now) / 1000));

  useEffect(() => {
    startedAt.current = currentTime();
  }, []);

  useEffect(() => {
    if (restEndsAt === null) return;
    const interval = setInterval(() => {
      const current = currentTime();
      setNow(current);
      if (restEndsAt <= current) {
        setRestEndsAt(null);
        setPausedSeconds(null);
      }
    }, 250);
    return () => {
      clearInterval(interval);
    };
  }, [restEndsAt]);

  function startRest(seconds: number) {
    setPausedSeconds(null);
    const current = currentTime();
    setNow(current);
    setRestEndsAt(current + seconds * 1000);
  }

  function toggleSet(
    exerciseId: string,
    exerciseName: string,
    reps: number,
    measureUnit: 'reps' | 'sec' | 'min',
    restSeconds: number,
    setNumber: number,
    weightUnit: WeightUnit,
  ) {
    const currentSets = completed[exerciseId] ?? [];
    const wasComplete = currentSets.includes(setNumber);
    if (wasComplete) {
      setCompleted((current) => ({
        ...current,
        [exerciseId]: (current[exerciseId] ?? []).filter((number) => number !== setNumber),
      }));
      setLoggedSets((current) =>
        current.filter(
          (entry) => !(entry.exerciseId === exerciseId && entry.setNumber === setNumber),
        ),
      );
      return;
    }

    setCompleted((current) => ({
      ...current,
      [exerciseId]: [...(current[exerciseId] ?? []), setNumber].sort((a, b) => a - b),
    }));
    const rawWeight = weights[exerciseId]?.trim() ?? '';
    const parsedWeight = rawWeight ? Number(rawWeight) : null;
    setLoggedSets((current) => [
      ...current,
      {
        exerciseId,
        exerciseName,
        setNumber,
        reps,
        measureUnit,
        weight: parsedWeight !== null && Number.isFinite(parsedWeight) && parsedWeight >= 0
          ? parsedWeight
          : null,
        weightUnit:
          parsedWeight !== null && Number.isFinite(parsedWeight) && parsedWeight >= 0
            ? weightUnit
            : null,
      },
    ]);

    if (completedSets + 1 < totalSets) {
      if (restSeconds > 0) startRest(restSeconds);
    }
  }

  function toggleRest() {
    if (restEndsAt !== null) {
      setPausedSeconds(Math.max(0, Math.ceil((restEndsAt - currentTime()) / 1000)));
      setRestEndsAt(null);
    } else if (pausedSeconds !== null) {
      startRest(pausedSeconds);
    }
  }

  function addRestTime() {
    const current = restRemaining ?? 0;
    startRest(current + 15);
  }

  async function finishSession() {
    if (!workout || saving) return;
    setSaving(true);
    const durationMinutes = Math.max(
      1,
      Math.round((currentTime() - (startedAt.current ?? currentTime())) / 60_000),
    );
    const saved = await recordSession({
      id: createId('session'),
      workoutId: workout.id,
      title: workout.name,
      completedAt: new Date().toISOString(),
      durationMinutes,
      completedSets,
      totalSets,
      details: loggedSets,
    });
    setSaving(false);
    if (saved) {
      setRestEndsAt(null);
      setPausedSeconds(null);
      setSavedSummary({
        title: workout.name,
        minutes: durationMinutes,
        completedSets,
        totalSets,
      });
    }
  }

  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  if (!workout) {
    return (
      <Page>
        <PageHeader title="Workout unavailable" trailing={<AppButton variant="quiet" onPress={() => router.back()}>Close</AppButton>} />
        <ErrorNotice
          message={error ?? 'This workout is no longer available. Return to Workouts and choose another plan.'}
          onRetry={() => void refresh()}
        />
      </Page>
    );
  }

  if (savedSummary) {
    return (
      <Page>
        <PageHeader title="Session saved" subtitle="Your log is now part of your training history." />
        <Surface style={styles.summarySurface}>
          <Text style={styles.summaryName}>{savedSummary.title}</Text>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryValue}>{savedSummary.minutes} min</Text>
            <Text style={styles.summaryLabel}>duration</Text>
          </View>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryValue}>
              {savedSummary.completedSets} / {savedSummary.totalSets}
            </Text>
            <Text style={styles.summaryLabel}>sets completed</Text>
          </View>
          {savedSummary.completedSets < savedSummary.totalSets ? (
            <Text style={styles.summaryNote}>Partial sessions are saved as logged.</Text>
          ) : null}
        </Surface>
        <AppButton onPress={() => router.replace('/(tabs)/workouts')}>Done</AppButton>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title={workout.name}
        subtitle={`${completedSets} of ${totalSets} sets logged`}
        trailing={
          <AppButton variant="quiet" onPress={() => router.back()} accessibilityLabel="Leave workout">
            Close
          </AppButton>
        }
      />
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}

      {restRemaining !== null && restRemaining > 0 ? (
        <Surface style={styles.restSurface} accessibilityLiveRegion="polite">
          <View style={styles.restHeader}>
            <View>
              <Text style={styles.restLabel}>REST TIMER</Text>
              <Text style={styles.timer}>{formatClock(restRemaining)}</Text>
            </View>
            <Text style={styles.restInstruction}>Breathe, reset, then continue.</Text>
          </View>
          <View style={styles.restActions}>
            <AppButton variant="secondary" style={styles.timerButton} onPress={toggleRest}>
              {restEndsAt === null ? 'Resume' : 'Pause'}
            </AppButton>
            <AppButton variant="secondary" style={styles.timerButton} onPress={addRestTime}>
              +15 sec
            </AppButton>
            <AppButton variant="quiet" style={styles.timerButton} onPress={() => {
              setRestEndsAt(null);
              setPausedSeconds(null);
            }}>
              Skip
            </AppButton>
          </View>
        </Surface>
      ) : null}

      <View style={styles.exerciseList}>
        <SectionTitle title="Training record" />
        {workout.exercises.map((exercise, exerciseIndex) => {
          const checkedSets = completed[exercise.exerciseId] ?? [];
          const timed = exercise.measureUnit !== 'reps';
          const guide = getExerciseGuide(exercise.exerciseId);
          const guideOpen = activeGuideExerciseId === exercise.exerciseId;
          return (
            <Surface key={`${exercise.exerciseId}-${exerciseIndex}`} style={styles.exerciseSurface}>
              <View style={styles.exerciseHeading}>
                <View style={styles.exerciseCopy}>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <Text style={styles.exerciseMeta}>
                    {exercise.category} · {exercise.sets} sets × {exercise.reps}
                    {timed ? ` ${exercise.measureUnit}` : ' reps'}
                  </Text>
                </View>
                <Text style={styles.exerciseNumber}>{String(exerciseIndex + 1).padStart(2, '0')}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: guideOpen }}
                accessibilityLabel={`${guideOpen ? 'Hide' : 'Show'} ${exercise.name} technique instructions`}
                onPress={() => setActiveGuideExerciseId(guideOpen ? null : exercise.exerciseId)}
                style={styles.guideToggle}
              >
                <Text style={styles.guideToggleText}>
                  {guideOpen ? 'Hide technique ▲' : 'Technique & form ▼'}
                </Text>
              </Pressable>
              {guideOpen && guide ? (
                <View style={styles.guideInline}>
                  <Text style={styles.guideSummary}>{guide.description}</Text>
                  {guide.steps.map((step, index) => (
                    <View key={step} style={styles.guideStep}>
                      <Text style={styles.guideStepNumber}>{index + 1}</Text>
                      <Text style={styles.guideStepText}>{step}</Text>
                    </View>
                  ))}
                  <Text style={styles.guideSafety}>Safety · {guide.safetyNote}</Text>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`Open full guide for ${exercise.name}`}
                    onPress={() =>
                      router.push({ pathname: '/exercise-guide', params: { exerciseId: exercise.exerciseId } })
                    }
                    style={styles.fullGuideLink}
                  >
                    <Text style={styles.fullGuideText}>Full exercise guide →</Text>
                  </Pressable>
                </View>
              ) : guideOpen ? (
                <Text style={styles.guideSafety}>Technique notes are unavailable for this movement.</Text>
              ) : null}
              <TextField
                label={`Load (${snapshot.profile.weightUnit}, optional)`}
                accessibilityLabel={`Load for ${exercise.name} in ${snapshot.profile.weightUnit}`}
                value={weights[exercise.exerciseId] ?? ''}
                onChangeText={(value) => {
                  const normalized = value.replace(/[^0-9.]/g, '').slice(0, 7);
                  setWeights((current) => ({ ...current, [exercise.exerciseId]: normalized }));
                  const parsed = normalized.trim() ? Number(normalized) : null;
                  setLoggedSets((current) =>
                    current.map((entry) =>
                      entry.exerciseId === exercise.exerciseId
                        ? {
                            ...entry,
                            weight:
                              parsed !== null && Number.isFinite(parsed) && parsed >= 0
                                ? parsed
                                : null,
                            weightUnit:
                              parsed !== null && Number.isFinite(parsed) && parsed >= 0
                                ? snapshot.profile.weightUnit
                                : null,
                          }
                        : entry,
                    ),
                  );
                }}
                keyboardType="decimal-pad"
                placeholder="No load"
              />
              <View style={styles.setList}>
                {Array.from({ length: exercise.sets }, (_, index) => {
                  const setNumber = index + 1;
                  const isComplete = checkedSets.includes(setNumber);
                  return (
                    <Pressable
                      key={setNumber}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isComplete }}
                      accessibilityLabel={`${exercise.name}, set ${setNumber}`}
                      onPress={() =>
                        toggleSet(
                          exercise.exerciseId,
                          exercise.name,
                          exercise.reps,
                          exercise.measureUnit,
                          exercise.restSeconds,
                          setNumber,
                          snapshot.profile.weightUnit,
                        )
                      }
                      style={[styles.setRow, isComplete && styles.setRowComplete]}
                    >
                      <View style={[styles.checkMark, isComplete && styles.checkMarkComplete]}>
                        {isComplete ? <Text style={styles.checkGlyph}>✓</Text> : null}
                      </View>
                      <Text style={styles.setName}>Set {setNumber}</Text>
                      <Text style={styles.setDetail}>
                        {exercise.reps} {exercise.measureUnit}
                      </Text>
                      <Text style={styles.setState}>{isComplete ? 'Logged' : 'Mark done'}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Surface>
          );
        })}
      </View>

      <AppButton disabled={saving} onPress={() => void finishSession()}>
        {saving ? 'Saving session…' : 'Finish and save'}
      </AppButton>
      {completedSets < totalSets ? (
        <Text style={styles.partialHint}>You can finish early; completed sets will be saved.</Text>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  exerciseList: {
    gap: spacing.md,
  },
  restSurface: {
    borderColor: '#245A78',
    backgroundColor: '#0E1D28',
  },
  restHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  restLabel: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  timer: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  restInstruction: {
    flex: 1,
    color: colors.muted,
    fontSize: 13,
    textAlign: 'right',
  },
  restActions: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  timerButton: {
    flexGrow: 1,
    minWidth: 76,
    paddingHorizontal: spacing.sm,
  },
  exerciseSurface: {
    padding: spacing.md,
    gap: spacing.md,
  },
  exerciseHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  exerciseCopy: {
    flex: 1,
    gap: 4,
  },
  exerciseName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
  },
  exerciseMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  exerciseNumber: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  guideToggle: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.accentDim,
  },
  guideToggleText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  guideInline: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  guideSummary: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  guideStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  guideStepNumber: {
    width: 20,
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  guideStepText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
  },
  guideSafety: {
    color: colors.warning,
    fontSize: 12,
    lineHeight: 18,
  },
  fullGuideLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
  fullGuideText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  setList: {
    gap: spacing.xs,
  },
  setRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.raised,
  },
  setRowComplete: {
    borderColor: '#245A78',
    backgroundColor: colors.accentDim,
  },
  checkMark: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMarkComplete: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  checkGlyph: {
    color: colors.background,
    fontSize: 14,
    fontWeight: '800',
  },
  setName: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  setDetail: {
    color: colors.muted,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  setState: {
    minWidth: 68,
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
  },
  summarySurface: {
    padding: spacing.lg,
  },
  summaryName: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  summaryLine: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: spacing.md,
    gap: 4,
  },
  summaryValue: {
    color: colors.accent,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 13,
  },
  summaryNote: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  partialHint: {
    color: colors.subtle,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
