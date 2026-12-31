export type ExerciseCategory = 'Strength' | 'Cardio' | 'Mobility' | 'Core';
export type WorkoutFocus = 'Strength' | 'Cardio' | 'Mobility' | 'Core';
export type WeightUnit = 'lb' | 'kg';
export type MeasureUnit = 'reps' | 'sec' | 'min';
export type MuscleGroup =
  | 'Chest'
  | 'Upper back'
  | 'Lats'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Abs'
  | 'Obliques'
  | 'Quadriceps'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Hip flexors'
  | 'Spine';

export interface ExerciseGuide {
  description: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  difficulty: 'Foundational' | 'Intermediate';
  steps: [string, string, string, string];
  commonMistakes: string;
  beginnerOption: string;
  safetyNote: string;
  movement: 'squat' | 'hinge' | 'lunge' | 'push' | 'pull' | 'press' | 'brace' | 'carry' | 'cycle' | 'run' | 'row' | 'jump' | 'rotate' | 'stretch';
}

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  detail: string;
  equipment: string;
  measureUnit: MeasureUnit;
  defaultSets: number;
  defaultReps: number;
  defaultRestSeconds: number;
}

export interface PlannedExercise {
  exerciseId: string;
  name: string;
  category: ExerciseCategory;
  measureUnit: MeasureUnit;
  sets: number;
  reps: number;
  restSeconds: number;
}

export interface Workout {
  id: string;
  name: string;
  focus: WorkoutFocus;
  estimatedMinutes: number;
  exercises: PlannedExercise[];
  isStarter: boolean;
  createdAt: string;
}

export interface LoggedSet {
  exerciseId: string;
  exerciseName: string;
  setNumber: number;
  reps: number;
  measureUnit: MeasureUnit;
  weight: number | null;
  weightUnit: WeightUnit | null;
}

export interface WorkoutSession {
  id: string;
  workoutId: string | null;
  title: string;
  completedAt: string;
  durationMinutes: number;
  completedSets: number;
  totalSets: number;
  details: LoggedSet[];
}

export interface WaterEntry {
  id: string;
  amountMl: number;
  createdAt: string;
}

export type ActivityCategory = 'Cardio' | 'Mobility' | 'Basketball';

export interface ActivityLog {
  id: string;
  category: ActivityCategory;
  title: string;
  completedAt: string;
  durationMinutes: number;
  distanceKm: number | null;
  effort: number | null;
  notes: string;
}

export interface ScheduledWorkout {
  id: string;
  workoutId: string | null;
  title: string;
  scheduledFor: string;
  createdAt: string;
  notes: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  checked: boolean;
  sourceRecipe: string | null;
  createdAt: string;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface MealEntry {
  id: string;
  name: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  createdAt: string;
}

export interface Profile {
  displayName: string;
  weeklyWorkoutGoal: number;
  dailyWaterGoalMl: number;
  weightUnit: WeightUnit;
  onboardingComplete: boolean;
}

export interface AppSnapshot {
  profile: Profile;
  workouts: Workout[];
  favoriteExerciseIds: string[];
  sessions: WorkoutSession[];
  activities: ActivityLog[];
  scheduledWorkouts: ScheduledWorkout[];
  waterEntries: WaterEntry[];
  meals: MealEntry[];
  groceryItems: GroceryItem[];
  coachMessages: CoachMessage[];
}
