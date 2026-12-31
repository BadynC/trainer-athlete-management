import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  Chip,
  EmptyState,
  ErrorNotice,
  LoadingState,
  Page,
  PageHeader,
  SectionTitle,
  Surface,
  TextField,
} from '../components/ui';
import { createId } from '../data/database';
import { exercises } from '../data/exercises';
import { useAppData } from '../state/AppDataProvider';
import { colors, radius, spacing } from '../theme';
import type {
  AppSnapshot,
  Exercise,
  ExerciseCategory,
  PlannedExercise,
  Workout,
  WorkoutFocus,
} from '../types';

type ParamValue = string | string[] | undefined;
type FocusFilter = 'All' | ExerciseCategory;

function firstParam(value: ParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function toPlanned(exercise: Exercise): PlannedExercise {
  return {
    exerciseId: exercise.id,
    name: exercise.name,
    category: exercise.category,
    measureUnit: exercise.measureUnit,
    sets: exercise.defaultSets,
    reps: exercise.defaultReps,
    restSeconds: exercise.defaultRestSeconds,
  };
}

function Stepper({
  label,
  value,
  unit,
  onChange,
  min = 1,
  max = 60,
  step = 1,
}: {
  label: string;
  value: number;
  unit: string;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label.toLowerCase()}`}
          disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - step))}
          style={[styles.stepButton, value <= min && styles.stepDisabled]}
        >
          <Text style={styles.stepButtonText}>−</Text>
        </Pressable>
        <Text style={styles.stepValue}>
          {value}
          <Text style={styles.stepUnit}> {unit}</Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label.toLowerCase()}`}
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + step))}
          style={[styles.stepButton, value >= max && styles.stepDisabled]}
        >
          <Text style={styles.stepButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function WorkoutBuilderScreen() {
  const { workoutId: workoutParam, exerciseId: exerciseParam } = useLocalSearchParams<{
    workoutId?: string | string[];
    exerciseId?: string | string[];
  }>();
  const workoutId = firstParam(workoutParam);
  const exerciseId = firstParam(exerciseParam);
  const { snapshot, error, refresh, saveWorkoutItem } = useAppData();
  if (!snapshot) {
    return error ? (
      <Page>
        <PageHeader title="Workout builder" />
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }
  const existing = workoutId
    ? snapshot.workouts.find((workout) => workout.id === workoutId)
    : undefined;
  const selectedExercise = exerciseId
    ? exercises.find((exercise) => exercise.id === exerciseId)
    : undefined;

  return (
    <WorkoutBuilderForm
      key={workoutId ?? `new-${exerciseId ?? ''}`}
      workoutId={workoutId}
      initialWorkout={existing}
      initialExercise={selectedExercise}
      snapshot={snapshot}
      error={error}
      refresh={refresh}
      saveWorkoutItem={saveWorkoutItem}
    />
  );
}

function WorkoutBuilderForm({
  workoutId,
  initialWorkout,
  initialExercise,
  snapshot,
  error,
  refresh,
  saveWorkoutItem,
}: {
  workoutId?: string;
  initialWorkout?: Workout;
  initialExercise?: Exercise;
  snapshot: AppSnapshot;
  error: string | null;
  refresh: () => Promise<void>;
  saveWorkoutItem: (workout: Workout) => Promise<boolean>;
}) {
  const [name, setName] = useState(() => initialWorkout?.name ?? 'My workout');
  const [focus, setFocus] = useState<WorkoutFocus>(
    () => initialWorkout?.focus ?? initialExercise?.category ?? 'Strength',
  );
  const [selected, setSelected] = useState<PlannedExercise[]>(() =>
    initialWorkout?.exercises ??
    (initialExercise ? [toPlanned(initialExercise)] : []),
  );
  const [filter, setFilter] = useState<FocusFilter>('All');
  const [validationError, setValidationError] = useState<string | null>(null);

  const filteredExercises = useMemo(
    () =>
      exercises.filter((exercise) => filter === 'All' || exercise.category === filter),
    [filter],
  );

  function updatePlan(exerciseIdToUpdate: string, patch: Partial<PlannedExercise>) {
    setSelected((current) =>
      current.map((item) =>
        item.exerciseId === exerciseIdToUpdate ? { ...item, ...patch } : item,
      ),
    );
  }

  function moveExercise(exerciseIdToMove: string, offset: -1 | 1) {
    setSelected((current) => {
      const index = current.findIndex((item) => item.exerciseId === exerciseIdToMove);
      const destination = index + offset;
      if (index < 0 || destination < 0 || destination >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
      return reordered;
    });
  }

  function toggleExercise(exercise: Exercise) {
    setSelected((current) => {
      const existing = current.find((item) => item.exerciseId === exercise.id);
      if (existing) {
        return current.filter((item) => item.exerciseId !== exercise.id);
      }
      return [...current, toPlanned(exercise)];
    });
  }

  async function persistWorkout(startAfterSave: boolean) {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError('Add a name for this workout.');
      return;
    }
    if (selected.length === 0) {
      setValidationError('Add at least one exercise before saving.');
      return;
    }

    setValidationError(null);
    const id = workoutId ?? createId('workout');
    const existing = snapshot.workouts.find((workout) => workout.id === workoutId);
    const saved = await saveWorkoutItem({
      id,
      name: trimmedName,
      focus,
      estimatedMinutes: Math.max(10, selected.reduce((total, item) => total + item.sets * 2, 0)),
      exercises: selected,
      isStarter: false,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    });
    if (!saved) return;

    if (startAfterSave) {
      router.replace({ pathname: '/session', params: { workoutId: id } });
      return;
    }
    router.back();
  }

  return (
    <Page>
      <PageHeader
        title={workoutId ? 'Edit workout' : 'Build a workout'}
        subtitle="Set the plan. Change it whenever you need."
        trailing={
          <AppButton variant="quiet" onPress={() => router.back()} accessibilityLabel="Close builder">
            Close
          </AppButton>
        }
      />
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}
      {validationError ? <ErrorNotice message={validationError} /> : null}

      <Surface style={styles.formSurface}>
        <TextField
          label="Workout name"
          value={name}
          onChangeText={setName}
          placeholder="Give this plan a name"
          maxLength={60}
          returnKeyType="done"
        />
      </Surface>

      <View style={styles.focusBlock}>
        <SectionTitle title="Focus" />
        <View style={styles.chipRow}>
          {(['Strength', 'Cardio', 'Mobility', 'Core'] as WorkoutFocus[]).map((value) => (
            <Chip key={value} selected={focus === value} onPress={() => setFocus(value)}>
              {value}
            </Chip>
          ))}
        </View>
      </View>

      <View style={styles.selectedBlock}>
        <SectionTitle title={`Your plan · ${selected.length}`} />
        {selected.length === 0 ? (
          <EmptyState
            title="Choose your first movement."
            detail="Pick from the library below, then set the number of sets and reps."
          />
        ) : (
          selected.map((item) => {
            const isTimed = item.measureUnit !== 'reps';
            return (
              <Surface key={item.exerciseId} style={styles.exerciseSurface}>
                <View style={styles.exerciseHeader}>
                  <View style={styles.exerciseTitleGroup}>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`View ${item.name} technique guide`}
                      onPress={() =>
                        router.push({ pathname: '/exercise-guide', params: { exerciseId: item.exerciseId } })
                      }
                      style={styles.guideTitle}
                    >
                      <Text style={styles.exerciseName}>{item.name}</Text>
                      <Text style={styles.guideLink}>Technique guide</Text>
                    </Pressable>
                    <Text style={styles.exerciseCategory}>{item.category}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${item.name}`}
                    onPress={() =>
                      setSelected((current) =>
                        current.filter((entry) => entry.exerciseId !== item.exerciseId),
                      )
                    }
                    style={styles.removeButton}
                  >
                    <Text style={styles.removeLabel}>Remove</Text>
                  </Pressable>
                </View>
                <View style={styles.reorderRow}>
                  <Text style={styles.reorderLabel}>Plan order</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${item.name} up`}
                    accessibilityState={{ disabled: selected[0]?.exerciseId === item.exerciseId }}
                    disabled={selected[0]?.exerciseId === item.exerciseId}
                    onPress={() => moveExercise(item.exerciseId, -1)}
                    style={[styles.reorderButton, selected[0]?.exerciseId === item.exerciseId && styles.controlDisabled]}
                  >
                    <Text style={styles.reorderText}>↑ Up</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${item.name} down`}
                    accessibilityState={{ disabled: selected[selected.length - 1]?.exerciseId === item.exerciseId }}
                    disabled={selected[selected.length - 1]?.exerciseId === item.exerciseId}
                    onPress={() => moveExercise(item.exerciseId, 1)}
                    style={[
                      styles.reorderButton,
                      selected[selected.length - 1]?.exerciseId === item.exerciseId && styles.controlDisabled,
                    ]}
                  >
                    <Text style={styles.reorderText}>↓ Down</Text>
                  </Pressable>
                </View>
                <View style={styles.stepperRow}>
                  <Stepper
                    label="Sets"
                    value={item.sets}
                    unit=""
                    onChange={(value) => updatePlan(item.exerciseId, { sets: value })}
                  />
                  <Stepper
                    label={isTimed ? 'Duration' : 'Reps'}
                    value={item.reps}
                    unit={isTimed ? item.measureUnit : ''}
                    onChange={(value) => updatePlan(item.exerciseId, { reps: value })}
                  />
                </View>
                <Stepper
                  label="Rest"
                  value={item.restSeconds}
                  unit="sec"
                  min={0}
                  max={300}
                  step={15}
                  onChange={(value) => updatePlan(item.exerciseId, { restSeconds: value })}
                />
              </Surface>
            );
          })
        )}
      </View>

      <View style={styles.libraryBlock}>
        <SectionTitle title="Add movements" />
        <View style={styles.chipRow}>
          {(['All', 'Strength', 'Cardio', 'Mobility', 'Core'] as FocusFilter[]).map((value) => (
            <Chip key={value} selected={filter === value} onPress={() => setFilter(value)}>
              {value}
            </Chip>
          ))}
        </View>
        {filteredExercises.map((exercise) => {
          const isAdded = selected.some((item) => item.exerciseId === exercise.id);
          return (
            <View key={exercise.id} style={styles.libraryRow}>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`View ${exercise.name} technique guide`}
                onPress={() => router.push({ pathname: '/exercise-guide', params: { exerciseId: exercise.id } })}
                style={styles.libraryCopy}
              >
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseCategory}>
                  {exercise.detail} · {exercise.equipment} · guide
                </Text>
              </Pressable>
              <Chip selected={isAdded} onPress={() => toggleExercise(exercise)}>
                {isAdded ? 'Added' : 'Add'}
              </Chip>
            </View>
          );
        })}
      </View>

      <View style={styles.footerActions}>
        <AppButton onPress={() => void persistWorkout(false)}>Save workout</AppButton>
        <AppButton variant="secondary" onPress={() => void persistWorkout(true)}>
          Save and start
        </AppButton>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  formSurface: {
    gap: spacing.sm,
  },
  focusBlock: {
    gap: spacing.md,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  selectedBlock: {
    gap: spacing.md,
  },
  exerciseSurface: {
    padding: spacing.md,
    gap: spacing.md,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  exerciseTitleGroup: {
    flex: 1,
    gap: 4,
  },
  guideTitle: {
    minHeight: 44,
    justifyContent: 'center',
    gap: 2,
  },
  guideLink: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  exerciseName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  exerciseCategory: {
    color: colors.muted,
    fontSize: 12,
  },
  removeButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  removeLabel: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 13,
  },
  stepperRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    flexWrap: 'wrap',
  },
  reorderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  reorderLabel: {
    flex: 1,
    color: colors.subtle,
    fontSize: 12,
  },
  reorderButton: {
    minWidth: 64,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderColor: colors.line,
    borderWidth: 1,
    backgroundColor: colors.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  controlDisabled: {
    opacity: 0.4,
  },
  stepper: {
    minWidth: 136,
    gap: spacing.xs,
  },
  stepperLabel: {
    color: colors.subtle,
    fontSize: 12,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    borderColor: colors.line,
    borderWidth: 1,
    backgroundColor: colors.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: {
    opacity: 0.4,
  },
  stepButtonText: {
    color: colors.text,
    fontSize: 20,
  },
  stepValue: {
    minWidth: 48,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  stepUnit: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '400',
  },
  libraryBlock: {
    gap: spacing.md,
  },
  libraryRow: {
    minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  libraryCopy: {
    flex: 1,
    gap: 5,
    minHeight: 48,
    justifyContent: 'center',
  },
  footerActions: {
    gap: spacing.sm,
  },
});
