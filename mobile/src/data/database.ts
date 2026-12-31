import type { SQLiteDatabase } from 'expo-sqlite';
import { starterWorkouts } from './exercises';
import type {
  ActivityLog,
  AppSnapshot,
  CoachMessage,
  GroceryItem,
  MealEntry,
  PlannedExercise,
  Profile,
  ScheduledWorkout,
  WaterEntry,
  Workout,
  WorkoutSession,
} from '../types';

const schemaVersion = 3;

interface ProfileRow {
  display_name: string;
  weekly_workout_goal: number;
  daily_water_goal_ml: number;
  weight_unit: 'lb' | 'kg';
  onboarding_complete: number;
}

interface WorkoutRow {
  id: string;
  name: string;
  focus: Workout['focus'];
  estimated_minutes: number;
  exercises_json: string;
  is_starter: number;
  created_at: string;
}

interface SessionRow {
  id: string;
  workout_id: string | null;
  title: string;
  completed_at: string;
  duration_minutes: number;
  completed_sets: number;
  total_sets: number;
  details_json: string;
}

interface WaterRow {
  id: string;
  amount_ml: number;
  created_at: string;
}

interface ActivityRow {
  id: string;
  category: ActivityLog['category'];
  title: string;
  completed_at: string;
  duration_minutes: number;
  distance_km: number | null;
  effort: number | null;
  notes: string;
}

interface ScheduledWorkoutRow {
  id: string;
  workout_id: string | null;
  title: string;
  scheduled_for: string;
  created_at: string;
  notes: string;
}

interface GroceryRow {
  id: string;
  name: string;
  checked: number;
  source_recipe: string | null;
  created_at: string;
}

interface CoachMessageRow {
  id: string;
  role: CoachMessage['role'];
  content: string;
  created_at: string;
}

interface MealRow {
  id: string;
  name: string;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  created_at: string;
}

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (versionRow === null) {
    throw new Error('Arcform could not read the local database version.');
  }
  if (versionRow.user_version > schemaVersion) {
    throw new Error('This Arcform database was created by a newer app version.');
  }
  if (versionRow.user_version === schemaVersion) {
    return;
  }

  await db.withTransactionAsync(async () => {
    if (versionRow.user_version < 1) {
      await db.execAsync(`
        CREATE TABLE profile (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          display_name TEXT NOT NULL,
          weekly_workout_goal INTEGER NOT NULL,
          daily_water_goal_ml INTEGER NOT NULL,
          weight_unit TEXT NOT NULL
        );
        CREATE TABLE workouts (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          focus TEXT NOT NULL,
          estimated_minutes INTEGER NOT NULL,
          exercises_json TEXT NOT NULL,
          is_starter INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );
        CREATE TABLE workout_sessions (
          id TEXT PRIMARY KEY NOT NULL,
          workout_id TEXT,
          title TEXT NOT NULL,
          completed_at TEXT NOT NULL,
          duration_minutes INTEGER NOT NULL,
          completed_sets INTEGER NOT NULL,
          total_sets INTEGER NOT NULL,
          details_json TEXT NOT NULL
        );
        CREATE TABLE water_entries (
          id TEXT PRIMARY KEY NOT NULL,
          amount_ml INTEGER NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE meals (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          calories INTEGER NOT NULL,
          protein_grams REAL NOT NULL,
          carbs_grams REAL NOT NULL,
          fat_grams REAL NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX workout_sessions_completed_at_idx ON workout_sessions (completed_at);
        CREATE INDEX water_entries_created_at_idx ON water_entries (created_at);
        CREATE INDEX meals_created_at_idx ON meals (created_at);
      `);
      await db.runAsync(
        `INSERT INTO profile (id, display_name, weekly_workout_goal, daily_water_goal_ml, weight_unit)
         VALUES (1, ?, ?, ?, ?)`,
        'Athlete',
        4,
        2000,
        'lb',
      );

      for (const workout of starterWorkouts) {
        await db.runAsync(
          `INSERT INTO workouts
            (id, name, focus, estimated_minutes, exercises_json, is_starter, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?)`,
          workout.id,
          workout.name,
          workout.focus,
          workout.estimatedMinutes,
          JSON.stringify(workout.exercises),
          workout.createdAt,
        );
      }
    }

    if (versionRow.user_version < 2) {
      await db.execAsync(`
        ALTER TABLE profile
          ADD COLUMN onboarding_complete INTEGER NOT NULL DEFAULT 0;
        CREATE TABLE activity_logs (
          id TEXT PRIMARY KEY NOT NULL,
          category TEXT NOT NULL CHECK (category IN ('Cardio', 'Mobility', 'Basketball')),
          title TEXT NOT NULL,
          completed_at TEXT NOT NULL,
          duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
          distance_km REAL,
          effort INTEGER CHECK (effort BETWEEN 1 AND 10),
          notes TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE scheduled_workouts (
          id TEXT PRIMARY KEY NOT NULL,
          workout_id TEXT,
          title TEXT NOT NULL,
          scheduled_for TEXT NOT NULL,
          created_at TEXT NOT NULL,
          notes TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE grocery_items (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL COLLATE NOCASE UNIQUE,
          checked INTEGER NOT NULL DEFAULT 0,
          source_recipe TEXT,
          created_at TEXT NOT NULL
        );
        CREATE TABLE coach_messages (
          id TEXT PRIMARY KEY NOT NULL,
          role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
          content TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX activity_logs_completed_at_idx ON activity_logs (completed_at);
        CREATE INDEX scheduled_workouts_scheduled_for_idx ON scheduled_workouts (scheduled_for);
        CREATE INDEX coach_messages_created_at_idx ON coach_messages (created_at);
      `);
    }

    if (versionRow.user_version < 3) {
      await db.execAsync(`
        CREATE TABLE exercise_favorites (
          exercise_id TEXT PRIMARY KEY NOT NULL,
          created_at TEXT NOT NULL
        );
      `);
    }

    await db.execAsync(`PRAGMA user_version = ${schemaVersion};`);
  });
}

export async function loadSnapshot(db: SQLiteDatabase): Promise<AppSnapshot> {
  const profileRow = await db.getFirstAsync<ProfileRow>(
    `SELECT display_name, weekly_workout_goal, daily_water_goal_ml, weight_unit, onboarding_complete
     FROM profile WHERE id = 1`,
  );
  if (!profileRow) {
    throw new Error('Your local profile could not be loaded. Try reloading the app.');
  }

  const recentMealsSince = new Date();
  recentMealsSince.setDate(recentMealsSince.getDate() - 7);
  const recentLogsSince = new Date();
  recentLogsSince.setDate(recentLogsSince.getDate() - 84);
  const sinceIso = recentMealsSince.toISOString();
  const recentLogsIso = recentLogsSince.toISOString();

  const [
    workoutRows,
    sessionRows,
    activityRows,
    scheduledRows,
    waterRows,
    mealRows,
    groceryRows,
    favoriteRows,
    coachRows,
  ] = await Promise.all([
    db.getAllAsync<WorkoutRow>('SELECT * FROM workouts ORDER BY is_starter DESC, created_at DESC'),
    db.getAllAsync<SessionRow>(
      'SELECT * FROM workout_sessions ORDER BY completed_at DESC LIMIT 500',
    ),
    db.getAllAsync<ActivityRow>(
      'SELECT * FROM activity_logs WHERE completed_at >= ? ORDER BY completed_at DESC LIMIT 500',
      recentLogsIso,
    ),
    db.getAllAsync<ScheduledWorkoutRow>(
      'SELECT * FROM scheduled_workouts ORDER BY scheduled_for ASC',
    ),
    db.getAllAsync<WaterRow>(
      'SELECT * FROM water_entries WHERE created_at >= ? ORDER BY created_at DESC',
      sinceIso,
    ),
    db.getAllAsync<MealRow>(
      'SELECT * FROM meals WHERE created_at >= ? ORDER BY created_at DESC',
      sinceIso,
    ),
    db.getAllAsync<GroceryRow>(
      'SELECT * FROM grocery_items ORDER BY checked ASC, name COLLATE NOCASE ASC',
    ),
    db.getAllAsync<{ exercise_id: string }>(
      'SELECT exercise_id FROM exercise_favorites ORDER BY created_at ASC',
    ),
    db.getAllAsync<CoachMessageRow>(
      'SELECT * FROM coach_messages ORDER BY created_at DESC LIMIT 40',
    ),
  ]);

  const profile: Profile = {
    displayName: profileRow.display_name,
    weeklyWorkoutGoal: profileRow.weekly_workout_goal,
    dailyWaterGoalMl: profileRow.daily_water_goal_ml,
    weightUnit: profileRow.weight_unit,
    onboardingComplete: profileRow.onboarding_complete === 1,
  };

  return {
    profile,
    workouts: workoutRows.map((row) => ({
      id: row.id,
      name: row.name,
      focus: row.focus,
      estimatedMinutes: row.estimated_minutes,
      exercises: parseJson<PlannedExercise[]>(row.exercises_json, 'workout exercises'),
      isStarter: row.is_starter === 1,
      createdAt: row.created_at,
    })),
    favoriteExerciseIds: favoriteRows.map((row) => row.exercise_id),
    sessions: sessionRows.map((row) => ({
      id: row.id,
      workoutId: row.workout_id,
      title: row.title,
      completedAt: row.completed_at,
      durationMinutes: row.duration_minutes,
      completedSets: row.completed_sets,
      totalSets: row.total_sets,
      details: parseJson<WorkoutSession['details']>(row.details_json, 'session details'),
    })),
    activities: activityRows.map((row) => ({
      id: row.id,
      category: row.category,
      title: row.title,
      completedAt: row.completed_at,
      durationMinutes: row.duration_minutes,
      distanceKm: row.distance_km,
      effort: row.effort,
      notes: row.notes,
    })),
    scheduledWorkouts: scheduledRows.map((row) => ({
      id: row.id,
      workoutId: row.workout_id,
      title: row.title,
      scheduledFor: row.scheduled_for,
      createdAt: row.created_at,
      notes: row.notes,
    })),
    waterEntries: waterRows.map((row) => ({
      id: row.id,
      amountMl: row.amount_ml,
      createdAt: row.created_at,
    })),
    meals: mealRows.map((row) => ({
      id: row.id,
      name: row.name,
      calories: row.calories,
      proteinGrams: row.protein_grams,
      carbsGrams: row.carbs_grams,
      fatGrams: row.fat_grams,
      createdAt: row.created_at,
    })),
    groceryItems: groceryRows.map((row) => ({
      id: row.id,
      name: row.name,
      checked: row.checked === 1,
      sourceRecipe: row.source_recipe,
      createdAt: row.created_at,
    })),
    coachMessages: coachRows.reverse().map((row) => ({
      id: row.id,
      role: row.role,
      content: row.content,
      createdAt: row.created_at,
    })),
  };
}

function parseJson<T>(value: string, field: string): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`Saved ${field} could not be read. Your local data has not been changed.`);
  }
}

export async function saveWorkout(db: SQLiteDatabase, workout: Workout): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO workouts
      (id, name, focus, estimated_minutes, exercises_json, is_starter, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    workout.id,
    workout.name,
    workout.focus,
    workout.estimatedMinutes,
    JSON.stringify(workout.exercises),
    workout.isStarter ? 1 : 0,
    workout.createdAt,
  );
}

export async function deleteWorkout(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM workouts WHERE id = ? AND is_starter = 0', id);
}

export async function saveSession(db: SQLiteDatabase, session: WorkoutSession): Promise<void> {
  await db.runAsync(
    `INSERT INTO workout_sessions
      (id, workout_id, title, completed_at, duration_minutes, completed_sets, total_sets, details_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    session.id,
    session.workoutId,
    session.title,
    session.completedAt,
    session.durationMinutes,
    session.completedSets,
    session.totalSets,
    JSON.stringify(session.details),
  );
}

export async function addWaterEntry(db: SQLiteDatabase, entry: WaterEntry): Promise<void> {
  await db.runAsync(
    'INSERT INTO water_entries (id, amount_ml, created_at) VALUES (?, ?, ?)',
    entry.id,
    entry.amountMl,
    entry.createdAt,
  );
}

export async function removeWaterEntry(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM water_entries WHERE id = ?', id);
}

export async function addMeal(db: SQLiteDatabase, meal: MealEntry): Promise<void> {
  await db.runAsync(
    `INSERT INTO meals
      (id, name, calories, protein_grams, carbs_grams, fat_grams, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    meal.id,
    meal.name,
    meal.calories,
    meal.proteinGrams,
    meal.carbsGrams,
    meal.fatGrams,
    meal.createdAt,
  );
}

export async function removeMeal(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM meals WHERE id = ?', id);
}

export async function saveActivity(db: SQLiteDatabase, activity: ActivityLog): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO activity_logs
      (id, category, title, completed_at, duration_minutes, distance_km, effort, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    activity.id,
    activity.category,
    activity.title,
    activity.completedAt,
    activity.durationMinutes,
    activity.distanceKm,
    activity.effort,
    activity.notes,
  );
}

export async function removeActivity(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM activity_logs WHERE id = ?', id);
}

export async function saveScheduledWorkout(
  db: SQLiteDatabase,
  scheduledWorkout: ScheduledWorkout,
): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO scheduled_workouts
      (id, workout_id, title, scheduled_for, created_at, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    scheduledWorkout.id,
    scheduledWorkout.workoutId,
    scheduledWorkout.title,
    scheduledWorkout.scheduledFor,
    scheduledWorkout.createdAt,
    scheduledWorkout.notes,
  );
}

export async function removeScheduledWorkout(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM scheduled_workouts WHERE id = ?', id);
}

export async function addGroceryItem(db: SQLiteDatabase, item: GroceryItem): Promise<void> {
  await addGroceryItems(db, [item]);
}

export async function addGroceryItems(db: SQLiteDatabase, items: GroceryItem[]): Promise<void> {
  await db.withExclusiveTransactionAsync(async (transaction) => {
    for (const item of items) {
      await transaction.runAsync(
        `INSERT OR IGNORE INTO grocery_items
          (id, name, checked, source_recipe, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        item.id,
        item.name.trim(),
        item.checked ? 1 : 0,
        item.sourceRecipe,
        item.createdAt,
      );
    }
  });
}

export async function setGroceryItemChecked(
  db: SQLiteDatabase,
  id: string,
  checked: boolean,
): Promise<void> {
  await db.runAsync('UPDATE grocery_items SET checked = ? WHERE id = ?', checked ? 1 : 0, id);
}

export async function removeGroceryItem(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM grocery_items WHERE id = ?', id);
}

export async function clearCheckedGroceryItems(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM grocery_items WHERE checked = 1');
}

export async function setExerciseFavorite(
  db: SQLiteDatabase,
  exerciseId: string,
  favorite: boolean,
): Promise<void> {
  if (favorite) {
    await db.runAsync(
      'INSERT OR IGNORE INTO exercise_favorites (exercise_id, created_at) VALUES (?, ?)',
      exerciseId,
      new Date().toISOString(),
    );
    return;
  }
  await db.runAsync('DELETE FROM exercise_favorites WHERE exercise_id = ?', exerciseId);
}

export async function saveCoachMessage(db: SQLiteDatabase, message: CoachMessage): Promise<void> {
  await db.runAsync(
    'INSERT OR REPLACE INTO coach_messages (id, role, content, created_at) VALUES (?, ?, ?, ?)',
    message.id,
    message.role,
    message.content,
    message.createdAt,
  );
  await db.runAsync(`
    DELETE FROM coach_messages
    WHERE id NOT IN (
      SELECT id FROM coach_messages ORDER BY created_at DESC LIMIT 100
    )
  `);
}

export async function clearCoachMessages(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM coach_messages');
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile): Promise<void> {
  await db.runAsync(
    `UPDATE profile
     SET display_name = ?, weekly_workout_goal = ?, daily_water_goal_ml = ?, weight_unit = ?,
         onboarding_complete = ?
     WHERE id = 1`,
    profile.displayName,
    profile.weeklyWorkoutGoal,
    profile.dailyWaterGoalMl,
    profile.weightUnit,
    profile.onboardingComplete ? 1 : 0,
  );
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
