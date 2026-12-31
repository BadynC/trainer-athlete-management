import { exercises } from './exercises';
import { getMusclesForExercise } from './exercise-guides';
import { colors } from '../theme';
import type {
  AppSnapshot,
  MuscleGroup,
  WeightUnit,
  WorkoutSession,
} from '../types';

export type MuscleTier =
  | 'Beginner'
  | 'Novice'
  | 'Intermediate'
  | 'Advanced'
  | 'Elite'
  | 'World Class';

export interface WeeklyMuscleLoad {
  week: string;
  sets: number;
}

export interface MuscleProgress {
  muscle: MuscleGroup;
  tier: MuscleTier;
  color: string;
  loggedSets: number;
  sessionCount: number;
  activeWeeks: number;
  lastTrainedAt: string | null;
  personalRecord: number | null;
  exercises: string[];
  recentSessions: WorkoutSession[];
  weeklyLoad: WeeklyMuscleLoad[];
  activatedRecently: boolean;
}

export const muscleGroups: MuscleGroup[] = [
  'Chest',
  'Upper back',
  'Lats',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Abs',
  'Obliques',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Hip flexors',
  'Spine',
];

export const muscleTierColors: Record<MuscleTier, string> = {
  Beginner: '#D94D57',
  Novice: '#F19A42',
  Intermediate: '#55C98B',
  Advanced: '#45B7F3',
  Elite: '#A875F2',
  'World Class': '#F05BB5',
};

const tierRequirements: Record<MuscleTier, { sets: number; sessions: number; weeks: number }> = {
  Beginner: { sets: 0, sessions: 0, weeks: 0 },
  Novice: { sets: 6, sessions: 2, weeks: 1 },
  Intermediate: { sets: 20, sessions: 4, weeks: 2 },
  Advanced: { sets: 45, sessions: 8, weeks: 4 },
  Elite: { sets: 90, sessions: 14, weeks: 8 },
  'World Class': { sets: 150, sessions: 24, weeks: 12 },
};

const strengthExerciseIds = new Set(
  exercises
    .filter((exercise) => exercise.category === 'Strength' || exercise.category === 'Core')
    .map((exercise) => exercise.id),
);

function mondayKey(dateString: string): string {
  const date = new Date(dateString);
  if (!Number.isFinite(date.getTime())) return '';
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function meetsTier(
  tier: MuscleTier,
  sets: number,
  sessions: number,
  weeks: number,
): boolean {
  const requirement = tierRequirements[tier];
  return sets >= requirement.sets && sessions >= requirement.sessions && weeks >= requirement.weeks;
}

function getTier(sets: number, sessions: number, weeks: number): MuscleTier {
  const tiers: MuscleTier[] = ['World Class', 'Elite', 'Advanced', 'Intermediate', 'Novice'];
  return tiers.find((tier) => meetsTier(tier, sets, sessions, weeks)) ?? 'Beginner';
}

function sessionsForMuscle(snapshot: AppSnapshot, muscle: MuscleGroup): WorkoutSession[] {
  return snapshot.sessions
    .filter((session) =>
      session.details.some((set) => getMusclesForExercise(set.exerciseId).includes(muscle)),
    )
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export function deriveMuscleProgress(
  snapshot: AppSnapshot,
  muscle: MuscleGroup,
  weightUnit: WeightUnit,
  now = new Date(),
): MuscleProgress {
  const sessions = sessionsForMuscle(snapshot, muscle);
  const tierSets = new Set<string>();
  const trainingWeeks = new Set<string>();
  const exerciseNames = new Set<string>();
  const weeklyCounts = new Map<string, number>();
  let personalRecord: number | null = null;
  let lastTrainedAt: string | null = null;
  const strengthSessions = sessions.filter((session) =>
    session.details.some((set) =>
      strengthExerciseIds.has(set.exerciseId) &&
      getMusclesForExercise(set.exerciseId).includes(muscle),
    ),
  );

  for (const session of sessions) {
    let sessionHasStrengthSet = false;
    for (const set of session.details) {
      if (!getMusclesForExercise(set.exerciseId).includes(muscle)) continue;
      exerciseNames.add(set.exerciseName);
      if (!lastTrainedAt || session.completedAt > lastTrainedAt) {
        lastTrainedAt = session.completedAt;
      }
      if (
        set.weight !== null &&
        set.weight > 0 &&
        set.weightUnit === weightUnit &&
        set.measureUnit === 'reps'
      ) {
        personalRecord = Math.max(personalRecord ?? 0, set.weight);
      }
      if (!strengthExerciseIds.has(set.exerciseId)) continue;
      sessionHasStrengthSet = true;
      tierSets.add(`${session.id}:${set.exerciseId}:${set.setNumber}`);
    }
    if (sessionHasStrengthSet) trainingWeeks.add(mondayKey(session.completedAt));
  }

  for (const session of sessions) {
    const week = mondayKey(session.completedAt);
    if (!week) continue;
    const count = session.details.filter(
      (set) =>
        strengthExerciseIds.has(set.exerciseId) &&
        getMusclesForExercise(set.exerciseId).includes(muscle),
    ).length;
    weeklyCounts.set(week, (weeklyCounts.get(week) ?? 0) + count);
  }

  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 6);
  const activatedRecently = sessions.some((session) => new Date(session.completedAt) >= cutoff);

  const tier = getTier(tierSets.size, strengthSessions.length, trainingWeeks.size);
  return {
    muscle,
    tier,
    color: activatedRecently ? colors.muscleActivation : muscleTierColors[tier],
    loggedSets: tierSets.size,
    sessionCount: strengthSessions.length,
    activeWeeks: trainingWeeks.size,
    lastTrainedAt,
    personalRecord,
    exercises: [...exerciseNames].sort((a, b) => a.localeCompare(b)),
    recentSessions: sessions.slice(0, 5),
    weeklyLoad: [...weeklyCounts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([week, sets]) => ({ week, sets })),
    activatedRecently,
  };
}

export function deriveAllMuscleProgress(
  snapshot: AppSnapshot,
  weightUnit: WeightUnit,
  now = new Date(),
): MuscleProgress[] {
  return muscleGroups.map((muscle) => deriveMuscleProgress(snapshot, muscle, weightUnit, now));
}

export function getTierRequirement(tier: MuscleTier): string {
  if (tier === 'Beginner') return 'Your log is just getting started for this muscle group.';
  const { sets, sessions, weeks } = tierRequirements[tier];
  return `${sets} logged strength sets · ${sessions} sessions · ${weeks} active training weeks`;
}

export function isStrengthExercise(exerciseId: string): boolean {
  return strengthExerciseIds.has(exerciseId);
}
