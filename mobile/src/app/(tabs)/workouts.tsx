import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
} from '../../components/ui';
import { exercises } from '../../data/exercises';
import { getExerciseGuide } from '../../data/exercise-guides';
import { createId } from '../../data/database';
import { useAppData } from '../../state/AppDataProvider';
import { ActivityPanel, ProgressPanel, SchedulePanel } from '../../components/workout-toolkit';
import { colors, spacing } from '../../theme';
import type { ExerciseCategory, Workout } from '../../types';

type ViewMode = 'plans' | 'library' | 'schedule' | 'progress' | 'activity';
type FilterCategory = 'All' | ExerciseCategory;

const categories: FilterCategory[] = ['All', 'Strength', 'Cardio', 'Mobility', 'Core'];

function openBuilder(workoutId?: string, exerciseId?: string) {
  router.push({
    pathname: '/workout-builder',
    params: {
      ...(workoutId ? { workoutId } : {}),
      ...(exerciseId ? { exerciseId } : {}),
    },
  });
}

function openSession(workoutId: string) {
  router.push({ pathname: '/session', params: { workoutId } });
}

function PlanRow({
  workout,
  onRemove,
  onDuplicate,
}: {
  workout: Workout;
  onRemove: (id: string) => Promise<boolean>;
  onDuplicate: (workout: Workout) => Promise<boolean>;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const totalSets = workout.exercises.reduce((total, exercise) => total + exercise.sets, 0);
  return (
    <Surface style={styles.plan}>
      <View style={styles.planHeader}>
        <View style={styles.planTitleGroup}>
          <Text style={styles.planName}>{workout.name}</Text>
          <Text style={styles.planMeta}>
            {workout.focus} · {workout.exercises.length} exercises · about {workout.estimatedMinutes} min
          </Text>
        </View>
        <Text style={styles.planCount}>{String(totalSets).padStart(2, '0')}</Text>
      </View>
      <View style={styles.exercisePreview}>
        {workout.exercises.slice(0, 3).map((exercise) => (
          <Text key={exercise.exerciseId} style={styles.previewLine}>
            {exercise.name}
            <Text style={styles.previewSets}>
              {'  '}· {exercise.sets} × {exercise.reps}
            {exercise.measureUnit !== 'reps' ? ` ${exercise.measureUnit}` : ''}
            </Text>
          </Text>
        ))}
        {workout.exercises.length > 3 ? (
          <Text style={styles.moreLine}>+ {workout.exercises.length - 3} more</Text>
        ) : null}
      </View>
      {workout.isStarter ? <Text style={styles.starterLabel}>STARTER PLAN · EDIT BEFORE USE</Text> : null}
      <View style={styles.planActions}>
        <AppButton
          variant="quiet"
          style={styles.secondaryAction}
          accessibilityLabel={`Duplicate ${workout.name}`}
          onPress={() => void onDuplicate(workout)}
        >
          Duplicate
        </AppButton>
        <AppButton
          variant="secondary"
          style={styles.secondaryAction}
          onPress={() => openBuilder(workout.id)}
          accessibilityLabel={`Edit ${workout.name}`}
        >
          Edit
        </AppButton>
        <AppButton
          style={styles.primaryAction}
          onPress={() => openSession(workout.id)}
          accessibilityLabel={`Start ${workout.name}`}
        >
          Start session
        </AppButton>
      </View>
      {!workout.isStarter ? (
        confirmDelete ? (
          <View style={styles.deletePrompt}>
            <Text style={styles.deleteText}>Delete this saved plan?</Text>
            <View style={styles.planActions}>
              <AppButton
                variant="secondary"
                style={styles.secondaryAction}
                onPress={() => setConfirmDelete(false)}
              >
                Keep plan
              </AppButton>
              <AppButton
                variant="danger"
                style={styles.primaryAction}
                onPress={async () => {
                  if (await onRemove(workout.id)) setConfirmDelete(false);
                }}
              >
                Delete plan
              </AppButton>
            </View>
          </View>
        ) : (
          <AppButton
            variant="quiet"
            style={styles.deleteLink}
            accessibilityLabel={`Delete ${workout.name}`}
            onPress={() => setConfirmDelete(true)}
          >
            Delete plan
          </AppButton>
        )
      ) : null}
    </Surface>
  );
}

export default function WorkoutsScreen() {
  const {
    snapshot,
    error,
    refresh,
    scheduleWorkout,
    removeSchedule,
    recordActivity,
    removeActivity,
    removeWorkout,
    saveWorkoutItem,
    setExerciseFavorite,
  } = useAppData();
  const [mode, setMode] = useState<ViewMode>('plans');
  const [category, setCategory] = useState<FilterCategory>('All');
  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const workouts = useMemo(() => {
    if (!snapshot) return [];
    const search = query.trim().toLowerCase();
    return snapshot.workouts.filter((workout) => {
      const matchesCategory = category === 'All' || workout.focus === category;
      const matchesSearch =
        !search ||
        workout.name.toLowerCase().includes(search) ||
        workout.exercises.some((exercise) => exercise.name.toLowerCase().includes(search));
      return matchesCategory && matchesSearch;
    });
  }, [category, query, snapshot]);

  const libraryExercises = useMemo(() => {
    const search = query.trim().toLowerCase();
    return exercises.filter((exercise) => {
      const matchesCategory = category === 'All' || exercise.category === category;
      const matchesSearch =
        !search ||
        exercise.name.toLowerCase().includes(search) ||
        exercise.detail.toLowerCase().includes(search) ||
        exercise.equipment.toLowerCase().includes(search) ||
        getExerciseGuide(exercise.id)?.description.toLowerCase().includes(search) ||
        getExerciseGuide(exercise.id)?.primaryMuscles.some((muscle) => muscle.toLowerCase().includes(search)) ||
        getExerciseGuide(exercise.id)?.secondaryMuscles.some((muscle) => muscle.toLowerCase().includes(search));
      return matchesCategory && matchesSearch;
    });
  }, [category, query]);
  const visibleLibraryExercises = libraryExercises.filter(
    (exercise) => !favoritesOnly || snapshot?.favoriteExerciseIds.includes(exercise.id),
  );

  async function duplicateWorkout(workout: Workout): Promise<boolean> {
    return saveWorkoutItem({
      ...workout,
      id: createId('workout'),
      name: `${workout.name} copy`,
      isStarter: false,
      createdAt: new Date().toISOString(),
    });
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

  return (
    <Page>
      <PageHeader
        title="Workouts"
        subtitle="Plan with intent. Log what you actually did."
        trailing={
          <AppButton
            variant="secondary"
            style={styles.newButton}
            onPress={() => openBuilder()}
            accessibilityLabel="Create a workout"
          >
            + New
          </AppButton>
        }
      />
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}

      {mode === 'plans' || mode === 'library' ? (
        <TextField
          accessibilityLabel={mode === 'plans' ? 'Search workouts' : 'Search exercises'}
          value={query}
          onChangeText={setQuery}
          placeholder={mode === 'plans' ? 'Search plans or exercises' : 'Search exercise library'}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      ) : null}

      <View style={styles.modeRow} accessibilityRole="tablist">
        {([
          ['plans', 'Plans'],
          ['library', 'Library'],
          ['schedule', 'Schedule'],
          ['progress', 'Progress'],
          ['activity', 'Activity'],
        ] as [ViewMode, string][]).map(([key, label]) => (
          <Chip key={key} selected={mode === key} onPress={() => setMode(key)}>
            {label}
          </Chip>
        ))}
      </View>

      {mode === 'plans' || mode === 'library' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
          accessibilityLabel="Filter by workout type"
        >
          {categories.map((item) => (
            <Chip key={item} selected={category === item} onPress={() => setCategory(item)}>
              {item}
            </Chip>
          ))}
        </ScrollView>
      ) : null}

      {mode === 'plans' ? (
        <View style={styles.content}>
          <SectionTitle title="Plans" />
          <Surface style={styles.generatorCard}>
            <View style={styles.generatorCopy}>
              <Text style={styles.generatorTitle}>Build around your training</Text>
              <Text style={styles.generatorNote}>
                Generate a draft from your goal, equipment, time, experience, and saved workout history.
              </Text>
            </View>
            <AppButton
              variant="secondary"
              onPress={() => router.push('/workout-generator')}
              accessibilityLabel="Generate a workout plan with AI"
            >
              Generate with AI
            </AppButton>
          </Surface>
          {workouts.length > 0 ? (
            workouts.map((workout) => (
              <PlanRow
                key={workout.id}
                workout={workout}
                onRemove={removeWorkout}
                onDuplicate={duplicateWorkout}
              />
            ))
          ) : (
            <EmptyState
              title="No plans match that search."
              detail="Try another exercise or clear the type filter."
              action={
                <AppButton
                  variant="quiet"
                  style={styles.clearButton}
                  onPress={() => {
                    setQuery('');
                    setCategory('All');
                  }}
                >
                  Clear filters
                </AppButton>
              }
            />
          )}
        </View>
      ) : mode === 'library' ? (
        <View style={styles.content}>
          <SectionTitle title="Exercise library" />
          <Text style={styles.libraryNote}>
            Open any movement for a full technique guide, then save favorites or add it to a custom plan.
          </Text>
          <AppButton
            variant={favoritesOnly ? 'secondary' : 'quiet'}
            style={styles.favoriteFilter}
            accessibilityState={{ selected: favoritesOnly }}
            onPress={() => setFavoritesOnly((current) => !current)}
          >
            {favoritesOnly ? '★ Favorites only' : `☆ Favorites (${snapshot.favoriteExerciseIds.length})`}
          </AppButton>
          {visibleLibraryExercises.length > 0 ? (
            visibleLibraryExercises.map((exercise, index) => (
              <View key={exercise.id}>
                {index > 0 ? <View style={styles.rule} /> : null}
                <View style={styles.exerciseRow}>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`View ${exercise.name} exercise guide`}
                    onPress={() => router.push({ pathname: '/exercise-guide', params: { exerciseId: exercise.id } })}
                    style={styles.exerciseCopy}
                  >
                    <Text style={styles.exerciseName}>{exercise.name}</Text>
                    <Text style={styles.exerciseMeta}>
                      {exercise.detail} · {exercise.equipment}
                    </Text>
                  </Pressable>
                  <AppButton
                    variant="quiet"
                    style={styles.favoriteButton}
                    accessibilityLabel={
                      snapshot.favoriteExerciseIds.includes(exercise.id)
                        ? `Remove ${exercise.name} from favorites`
                        : `Save ${exercise.name} as a favorite`
                    }
                    onPress={() =>
                      void setExerciseFavorite(
                        exercise.id,
                        !snapshot.favoriteExerciseIds.includes(exercise.id),
                      )
                    }
                  >
                    {snapshot.favoriteExerciseIds.includes(exercise.id) ? '★' : '☆'}
                  </AppButton>
                  <AppButton
                    variant="secondary"
                    style={styles.addButton}
                    onPress={() => openBuilder(undefined, exercise.id)}
                    accessibilityLabel={`Add ${exercise.name} to a workout`}
                  >
                    Add
                  </AppButton>
                </View>
              </View>
            ))
          ) : (
            <EmptyState
              title={favoritesOnly ? 'No saved favorites in this view.' : 'No exercises match that search.'}
              detail={favoritesOnly
                ? 'Save movements with the star beside them to build a quick personal list.'
                : 'Search by movement, muscle group, equipment, or another category.'}
            />
          )}
        </View>
      ) : mode === 'schedule' ? (
        <SchedulePanel
          workouts={snapshot.workouts}
          scheduledWorkouts={snapshot.scheduledWorkouts}
          onSchedule={scheduleWorkout}
          onRemove={removeSchedule}
        />
      ) : mode === 'progress' ? (
        <ProgressPanel
          sessions={snapshot.sessions}
          activities={snapshot.activities}
          weeklyGoal={snapshot.profile.weeklyWorkoutGoal}
          weightUnit={snapshot.profile.weightUnit}
        />
      ) : (
        <ActivityPanel
          activities={snapshot.activities}
          onSave={recordActivity}
          onRemove={removeActivity}
        />
      )}
      <Text style={styles.disclaimer}>
        Starter plans are editable examples. Choose movements and loads that suit your experience.
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  newButton: {
    minWidth: 88,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  categoryRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  content: {
    gap: spacing.md,
  },
  generatorCard: {
    gap: spacing.md,
    backgroundColor: '#0E151D',
    borderColor: '#245A78',
  },
  generatorCopy: {
    gap: spacing.xs,
  },
  generatorTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  generatorNote: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  plan: {
    padding: spacing.md,
    gap: spacing.md,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  planTitleGroup: {
    flex: 1,
    gap: spacing.xs,
  },
  planName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  planMeta: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  planCount: {
    color: colors.accent,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  exercisePreview: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  previewLine: {
    color: colors.text,
    fontSize: 14,
  },
  previewSets: {
    color: colors.muted,
    fontVariant: ['tabular-nums'],
  },
  moreLine: {
    color: colors.subtle,
    fontSize: 13,
    marginTop: 2,
  },
  starterLabel: {
    color: colors.warning,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  planActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  deletePrompt: {
    gap: spacing.sm,
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  deleteText: {
    color: colors.muted,
    fontSize: 13,
  },
  deleteLink: {
    minHeight: 48,
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  secondaryAction: {
    minWidth: 80,
  },
  primaryAction: {
    flex: 1,
  },
  clearButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  libraryNote: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  favoriteFilter: {
    minHeight: 44,
    alignSelf: 'flex-start',
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
  },
  exerciseRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  exerciseCopy: {
    flex: 1,
    gap: 5,
    minHeight: 48,
    justifyContent: 'center',
  },
  favoriteButton: {
    minWidth: 44,
    paddingHorizontal: spacing.sm,
  },
  exerciseName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  exerciseMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  addButton: {
    minWidth: 64,
  },
  disclaimer: {
    color: colors.subtle,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
  },
});
