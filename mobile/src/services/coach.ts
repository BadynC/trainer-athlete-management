import type { AppSnapshot, CoachMessage, PlannedExercise, WorkoutFocus } from '../types';
import { exercises } from '../data/exercises';
import { getExerciseGuide } from '../data/exercise-guides';

export type CoachRequestMessage = Pick<CoachMessage, 'role' | 'content'>;

const coachUrl = process.env.EXPO_PUBLIC_COACH_API_URL?.trim().replace(/\/+$/, '');

export const isCoachConfigured = Boolean(coachUrl);

export function buildCoachContext(snapshot: AppSnapshot): string {
  const recentSessions = snapshot.sessions.slice(0, 5).map((session) => {
    const movements = new Map<string, number>();
    for (const set of session.details) {
      movements.set(set.exerciseName, (movements.get(set.exerciseName) ?? 0) + 1);
    }
    const summary = [...movements.entries()]
      .slice(0, 5)
      .map(([name, sets]) => `${name} (${sets} logged sets)`)
      .join(', ');
    return `- ${session.completedAt.slice(0, 10)}: ${session.title}; ${session.completedSets}/${session.totalSets} sets${summary ? `; ${summary}` : ''}`;
  });
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = snapshot.scheduledWorkouts
    .filter((workout) => workout.scheduledFor.slice(0, 10) >= today)
    .sort((left, right) => left.scheduledFor.localeCompare(right.scheduledFor))
    .slice(0, 5)
    .map((workout) => `- ${workout.scheduledFor.slice(0, 10)}: ${workout.title}`);
  const favorites = exercises
    .filter((exercise) => snapshot.favoriteExerciseIds.includes(exercise.id))
    .map((exercise) => exercise.name);

  return [
    `Weekly workout goal: ${snapshot.profile.weeklyWorkoutGoal} sessions.`,
    `Weight unit preference: ${snapshot.profile.weightUnit}.`,
    'Recent completed sessions:',
    ...(recentSessions.length > 0 ? recentSessions : ['- No completed sessions logged.']),
    'Upcoming scheduled sessions:',
    ...(upcoming.length > 0 ? upcoming : ['- No upcoming sessions scheduled.']),
    `Saved favorite movements: ${favorites.length > 0 ? favorites.join(', ') : 'none'}.`,
  ].join('\n');
}

export async function requestCoachReply(
  messages: CoachRequestMessage[],
  trainingContext?: string,
): Promise<string> {
  if (!coachUrl) {
    throw new Error('Coach service is not configured. Set EXPO_PUBLIC_COACH_API_URL in the mobile app environment.');
  }

  let response: Response;
  try {
    response = await fetch(`${coachUrl}/v1/coach`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, ...(trainingContext ? { trainingContext } : {}) }),
    });
  } catch {
    throw new Error(
      'Could not connect to the coach server. Check the configured server URL, that the server is running, and that this device can reach it.',
    );
  }

  let payload: { reply?: unknown; error?: unknown } = {};
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    throw new Error('The coach service returned an unreadable response. Check its server logs.');
  }

  if (!response.ok) {
    const message = typeof payload.error === 'string' ? payload.error : 'The coach service could not respond.';
    throw new Error(message);
  }
  if (typeof payload.reply !== 'string' || payload.reply.trim().length === 0) {
    throw new Error('The coach service returned no answer. Try again in a moment.');
  }
  return payload.reply.trim();
}

export interface WorkoutGenerationOptions {
  focus: WorkoutFocus;
  experience: 'Foundational' | 'Intermediate' | 'Advanced';
  availableMinutes: number;
  equipment: string[];
}

export interface GeneratedWorkoutPlan {
  name: string;
  focus: WorkoutFocus;
  estimatedMinutes: number;
  rationale: string;
  exercises: PlannedExercise[];
}

export async function requestWorkoutPlan(
  snapshot: AppSnapshot,
  options: WorkoutGenerationOptions,
): Promise<GeneratedWorkoutPlan> {
  if (!coachUrl) {
    throw new Error('Workout generation needs a configured coach server. Set EXPO_PUBLIC_COACH_API_URL in the mobile app environment.');
  }

  let response: Response;
  try {
    response = await fetch(`${coachUrl}/v1/workout-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...options,
        trainingContext: buildCoachContext(snapshot),
        exerciseCatalog: exercises.map((exercise) => {
          const guide = getExerciseGuide(exercise.id);
          return {
            id: exercise.id,
            name: exercise.name,
            category: exercise.category,
            equipment: exercise.equipment,
            detail: exercise.detail,
            primaryMuscles: guide?.primaryMuscles ?? [],
            secondaryMuscles: guide?.secondaryMuscles ?? [],
            measureUnit: exercise.measureUnit,
          };
        }),
      }),
    });
  } catch {
    throw new Error(
      'Could not connect to the coach server. Check the configured server URL, that the server is running, and that this device can reach it.',
    );
  }

  let payload: { plan?: unknown; error?: unknown } = {};
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    throw new Error('The workout service returned an unreadable response. Check its server logs.');
  }
  if (!response.ok) {
    throw new Error(
      typeof payload.error === 'string' ? payload.error : 'The workout service could not generate a plan.',
    );
  }

  const value = payload.plan;
  if (!value || typeof value !== 'object') {
    throw new Error('The workout service returned no plan. Try again in a moment.');
  }
  const plan = value as Record<string, unknown>;
  if (
    typeof plan.name !== 'string' ||
    plan.name.trim().length === 0 ||
    plan.name.length > 60 ||
    plan.focus !== options.focus ||
    typeof plan.estimatedMinutes !== 'number' ||
    !Number.isInteger(plan.estimatedMinutes) ||
    plan.estimatedMinutes < 10 ||
    plan.estimatedMinutes > options.availableMinutes + 10 ||
    typeof plan.rationale !== 'string' ||
    plan.rationale.trim().length < 10 ||
    plan.rationale.length > 1000 ||
    !Array.isArray(plan.exercises) ||
    plan.exercises.length < 2 ||
    plan.exercises.length > 10
  ) {
    throw new Error('The workout service returned a plan that did not meet the requested format.');
  }

  const selectedIds = new Set<string>();
  const plannedExercises: PlannedExercise[] = [];
  for (const entry of plan.exercises) {
    if (!entry || typeof entry !== 'object') {
      throw new Error('The workout service returned an invalid movement.');
    }
    const item = entry as Record<string, unknown>;
    const exercise = typeof item.exerciseId === 'string'
      ? exercises.find((candidate) => candidate.id === item.exerciseId)
      : undefined;
    if (
      !exercise ||
      selectedIds.has(exercise.id) ||
      (exercise.equipment !== 'Bodyweight' && !options.equipment.includes(exercise.equipment)) ||
      typeof item.sets !== 'number' ||
      !Number.isInteger(item.sets) ||
      item.sets < 1 ||
      item.sets > 8 ||
      typeof item.reps !== 'number' ||
      !Number.isInteger(item.reps) ||
      item.reps < 1 ||
      item.reps > 180 ||
      typeof item.restSeconds !== 'number' ||
      !Number.isInteger(item.restSeconds) ||
      item.restSeconds < 0 ||
      item.restSeconds > 300
    ) {
      throw new Error('The workout service returned a movement that could not be validated.');
    }
    selectedIds.add(exercise.id);
    plannedExercises.push({
      exerciseId: exercise.id,
      name: exercise.name,
      category: exercise.category,
      measureUnit: exercise.measureUnit,
      sets: item.sets,
      reps: item.reps,
      restSeconds: item.restSeconds,
    });
  }

  return {
    name: plan.name.trim(),
    focus: options.focus,
    estimatedMinutes: plan.estimatedMinutes,
    rationale: plan.rationale.trim(),
    exercises: plannedExercises,
  };
}
