import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
} from '../components/ui';
import { createId } from '../data/database';
import { exercises } from '../data/exercises';
import { useAppData } from '../state/AppDataProvider';
import {
  isCoachConfigured,
  requestWorkoutPlan,
  type GeneratedWorkoutPlan,
  type WorkoutGenerationOptions,
} from '../services/coach';
import { colors, spacing } from '../theme';
import type { WorkoutFocus } from '../types';

const focuses: WorkoutFocus[] = ['Strength', 'Cardio', 'Mobility', 'Core'];
const experienceLevels: WorkoutGenerationOptions['experience'][] = [
  'Foundational',
  'Intermediate',
  'Advanced',
];
const times = [20, 30, 45, 60];
const equipmentOptions = [...new Set(exercises.map((exercise) => exercise.equipment))].sort();

export default function WorkoutGeneratorScreen() {
  const { snapshot, error: dataError, refresh, saveWorkoutItem } = useAppData();
  const [focus, setFocus] = useState<WorkoutFocus>('Strength');
  const [experience, setExperience] = useState<WorkoutGenerationOptions['experience']>('Foundational');
  const [availableMinutes, setAvailableMinutes] = useState(30);
  const [equipment, setEquipment] = useState<string[]>(['Bodyweight', 'Dumbbell']);
  const [plan, setPlan] = useState<GeneratedWorkoutPlan | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!snapshot) {
    return dataError ? (
      <Page>
        <ErrorNotice message={dataError} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  function update<T>(setter: (value: T) => void, value: T) {
    setter(value);
    setPlan(null);
    setError(null);
  }

  async function generate() {
    if (!snapshot) return;
    setGenerating(true);
    setError(null);
    setPlan(null);
    try {
      const next = await requestWorkoutPlan(snapshot, {
        focus,
        experience,
        availableMinutes,
        equipment,
      });
      setPlan(next);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The workout service could not generate a plan.',
      );
    } finally {
      setGenerating(false);
    }
  }

  async function saveAndCustomize() {
    if (!plan) return;
    const id = createId('workout');
    const saved = await saveWorkoutItem({
      id,
      name: plan.name,
      focus: plan.focus,
      estimatedMinutes: plan.estimatedMinutes,
      exercises: plan.exercises,
      isStarter: false,
      createdAt: new Date().toISOString(),
    });
    if (saved) router.replace({ pathname: '/workout-builder', params: { workoutId: id } });
  }

  return (
    <Page>
      <PageHeader
        title="AI workout planner"
        subtitle="A real generated draft, grounded in your saved training history."
        trailing={<AppButton variant="quiet" onPress={() => router.back()}>Close</AppButton>}
      />
      {dataError ? <ErrorNotice message={dataError} onRetry={() => void refresh()} /> : null}
      {error ? <ErrorNotice message={error} onRetry={isCoachConfigured ? () => void generate() : undefined} /> : null}
      {!isCoachConfigured ? (
        <Surface style={styles.serviceNote}>
          <Text style={styles.serviceTitle}>AI service not connected</Text>
          <Text style={styles.serviceCopy}>
            Configure EXPO_PUBLIC_COACH_API_URL in the app and OPENAI_API_KEY plus OPENAI_MODEL on the server.
            This planner does not substitute a preset or simulated plan.
          </Text>
        </Surface>
      ) : null}

      <View style={styles.formBlock}>
        <SectionTitle title="Training focus" />
        <View style={styles.chips}>
          {focuses.map((value) => (
            <Chip key={value} selected={focus === value} onPress={() => update(setFocus, value)}>
              {value}
            </Chip>
          ))}
        </View>
      </View>

      <View style={styles.formBlock}>
        <SectionTitle title="Experience" />
        <View style={styles.chips}>
          {experienceLevels.map((value) => (
            <Chip
              key={value}
              selected={experience === value}
              onPress={() => update(setExperience, value)}
            >
              {value}
            </Chip>
          ))}
        </View>
      </View>

      <View style={styles.formBlock}>
        <SectionTitle title="Time available" />
        <View style={styles.chips}>
          {times.map((value) => (
            <Chip
              key={value}
              selected={availableMinutes === value}
              onPress={() => update(setAvailableMinutes, value)}
            >
              {`${value} min`}
            </Chip>
          ))}
        </View>
      </View>

      <View style={styles.formBlock}>
        <SectionTitle title="Equipment you have" />
        <Text style={styles.hint}>Bodyweight movements are always available.</Text>
        <View style={styles.chips}>
          {equipmentOptions.map((value) => {
            const selected = equipment.includes(value);
            return (
              <Chip
                key={value}
                selected={selected}
                onPress={() =>
                  update(
                    setEquipment,
                    selected ? equipment.filter((item) => item !== value) : [...equipment, value],
                  )
                }
              >
                {value}
              </Chip>
            );
          })}
        </View>
      </View>

      <Surface style={styles.historyCard}>
        <Text style={styles.historyTitle}>Training context included</Text>
        <Text style={styles.historyCopy}>
          The planner receives your five latest sessions, upcoming schedule, weekly goal, weight-unit
          preference, and favorite movement names. The result uses exercises from Arcform&apos;s catalog.
        </Text>
      </Surface>

      {plan ? (
        <View style={styles.resultBlock}>
          <SectionTitle title="Generated draft" />
          <Surface style={styles.planCard}>
            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.planMeta}>
              {plan.focus} · about {plan.estimatedMinutes} min · {plan.exercises.length} movements
            </Text>
            <Text style={styles.rationale}>{plan.rationale}</Text>
            <View style={styles.exerciseList}>
              {plan.exercises.map((item, index) => (
                <View key={item.exerciseId} style={styles.exerciseRow}>
                  <Text style={styles.exerciseIndex}>{String(index + 1).padStart(2, '0')}</Text>
                  <View style={styles.exerciseCopy}>
                    <Text style={styles.exerciseName}>{item.name}</Text>
                    <Text style={styles.exerciseMeta}>
                      {item.sets} × {item.reps} {item.measureUnit} · {item.restSeconds}s rest
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            <Text style={styles.reviewNote}>
              Review the exercises and adjust them to your comfort and ability before training.
            </Text>
          </Surface>
          <AppButton onPress={() => void saveAndCustomize()}>Save & customize this plan</AppButton>
          <AppButton
            variant="secondary"
            disabled={generating}
            onPress={() => void generate()}
          >
            Regenerate
          </AppButton>
        </View>
      ) : (
        <EmptyState
          title={isCoachConfigured ? 'Ready when you are.' : 'Connect the AI service to generate a plan.'}
          detail="Generated plans are not saved until you choose to review and customize them."
        />
      )}

      {!plan ? (
        <AppButton disabled={!isCoachConfigured || generating} onPress={() => void generate()}>
          {generating ? 'Generating with AI…' : 'Generate a workout'}
        </AppButton>
      ) : null}
      <Text style={styles.disclaimer}>
        AI-generated training suggestions can be wrong. Arcform does not assess your health or replace
        individualized professional guidance.
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  serviceNote: {
    gap: spacing.xs,
    borderColor: '#59483A',
    backgroundColor: '#1A1714',
  },
  serviceTitle: {
    color: colors.warning,
    fontSize: 14,
    fontWeight: '700',
  },
  serviceCopy: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  formBlock: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  hint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  historyCard: {
    gap: spacing.xs,
    backgroundColor: colors.surface,
  },
  historyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  historyCopy: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  resultBlock: {
    gap: spacing.md,
  },
  planCard: {
    gap: spacing.md,
  },
  planName: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  planMeta: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  rationale: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  exerciseList: {
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  exerciseRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  exerciseIndex: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  exerciseCopy: {
    flex: 1,
    gap: 4,
  },
  exerciseName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  exerciseMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  reviewNote: {
    color: colors.warning,
    fontSize: 12,
    lineHeight: 18,
  },
  disclaimer: {
    color: colors.subtle,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 18,
  },
});
