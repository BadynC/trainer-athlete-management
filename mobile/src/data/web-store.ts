import { starterWorkouts } from './exercises';
import type { AppDataStore } from './store';
import type {
  ActivityLog,
  AppSnapshot,
  CoachMessage,
  GroceryItem,
  MealEntry,
  Profile,
  ScheduledWorkout,
  WaterEntry,
  Workout,
  WorkoutSession,
} from '../types';

const storageKey = 'arcform.web.v1';

interface WebStoreState {
  version: 1;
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

function createInitialState(): WebStoreState {
  return {
    version: 1,
    profile: {
      displayName: 'Athlete',
      weeklyWorkoutGoal: 4,
      dailyWaterGoalMl: 2000,
      weightUnit: 'lb',
      onboardingComplete: false,
    },
    workouts: starterWorkouts,
    favoriteExerciseIds: [],
    sessions: [],
    activities: [],
    scheduledWorkouts: [],
    waterEntries: [],
    meals: [],
    groceryItems: [],
    coachMessages: [],
  };
}

function isWebStoreState(value: unknown): value is WebStoreState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<WebStoreState>;
  return (
    candidate.version === 1 &&
    candidate.profile !== undefined &&
    Array.isArray(candidate.workouts) &&
    (candidate.favoriteExerciseIds === undefined ||
      (Array.isArray(candidate.favoriteExerciseIds) &&
        candidate.favoriteExerciseIds.every((id) => typeof id === 'string'))) &&
    Array.isArray(candidate.sessions) &&
    Array.isArray(candidate.activities) &&
    Array.isArray(candidate.scheduledWorkouts) &&
    Array.isArray(candidate.waterEntries) &&
    Array.isArray(candidate.meals) &&
    Array.isArray(candidate.groceryItems) &&
    Array.isArray(candidate.coachMessages)
  );
}

function withinDays(date: string, days: number): boolean {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return new Date(date) >= cutoff;
}

function newestFirst<T extends { completedAt?: string; createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aDate = a.completedAt ?? a.createdAt ?? '';
    const bDate = b.completedAt ?? b.createdAt ?? '';
    return bDate.localeCompare(aDate);
  });
}

class BrowserDataStore implements AppDataStore {
  private async read(): Promise<WebStoreState> {
    if (typeof window === 'undefined') {
      throw new Error('Browser storage is only available in a web browser.');
    }

    let saved: string | null;
    try {
      saved = window.localStorage.getItem(storageKey);
    } catch {
      throw new Error('Arcform could not access browser storage. Enable site storage and reload.');
    }

    if (saved === null) {
      const initial = createInitialState();
      await this.write(initial);
      return initial;
    }

    try {
      const parsed: unknown = JSON.parse(saved);
      if (!isWebStoreState(parsed)) {
        throw new Error('The saved data format is not supported.');
      }
      if (!parsed.favoriteExerciseIds) {
        const migrated = { ...parsed, favoriteExerciseIds: [] };
        await this.write(migrated);
        return migrated;
      }
      return parsed;
    } catch (error) {
      throw new Error(
        error instanceof SyntaxError
          ? 'Saved Arcform data could not be read. Your browser data has not been changed.'
          : error instanceof Error
            ? error.message
            : 'Saved Arcform data could not be read.',
      );
    }
  }

  private async write(state: WebStoreState): Promise<void> {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      throw new Error('Arcform could not save to browser storage. Check available storage space.');
    }
  }

  private async update(action: (state: WebStoreState) => void): Promise<void> {
    const current = await this.read();
    const next = structuredClone(current);
    action(next);
    await this.write(next);
  }

  async loadSnapshot(): Promise<AppSnapshot> {
    const state = await this.read();
    const coachMessages = newestFirst(state.coachMessages).slice(0, 40).reverse();
    return {
      profile: state.profile,
      workouts: state.workouts,
      favoriteExerciseIds: state.favoriteExerciseIds,
      sessions: newestFirst(state.sessions).slice(0, 500),
      activities: newestFirst(state.activities)
        .filter((activity) => withinDays(activity.completedAt, 84))
        .slice(0, 500),
      scheduledWorkouts: [...state.scheduledWorkouts].sort((a, b) =>
        a.scheduledFor.localeCompare(b.scheduledFor),
      ),
      waterEntries: newestFirst(state.waterEntries).filter((entry) =>
        withinDays(entry.createdAt, 7),
      ),
      meals: newestFirst(state.meals).filter((meal) => withinDays(meal.createdAt, 7)),
      groceryItems: [...state.groceryItems].sort(
        (a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name),
      ),
      coachMessages,
    };
  }

  saveWorkout(workout: Workout): Promise<void> {
    return this.update((state) => {
      state.workouts = [workout, ...state.workouts.filter((item) => item.id !== workout.id)];
    });
  }

  deleteWorkout(id: string): Promise<void> {
    return this.update((state) => {
      state.workouts = state.workouts.filter((workout) => workout.id !== id || workout.isStarter);
    });
  }

  saveSession(session: WorkoutSession): Promise<void> {
    return this.update((state) => {
      state.sessions = [session, ...state.sessions.filter((item) => item.id !== session.id)];
    });
  }

  addWaterEntry(entry: WaterEntry): Promise<void> {
    return this.update((state) => {
      state.waterEntries.push(entry);
    });
  }

  removeWaterEntry(id: string): Promise<void> {
    return this.update((state) => {
      state.waterEntries = state.waterEntries.filter((entry) => entry.id !== id);
    });
  }

  addMeal(meal: MealEntry): Promise<void> {
    return this.update((state) => {
      state.meals.push(meal);
    });
  }

  removeMeal(id: string): Promise<void> {
    return this.update((state) => {
      state.meals = state.meals.filter((meal) => meal.id !== id);
    });
  }

  saveActivity(activity: ActivityLog): Promise<void> {
    return this.update((state) => {
      state.activities = [
        activity,
        ...state.activities.filter((item) => item.id !== activity.id),
      ];
    });
  }

  removeActivity(id: string): Promise<void> {
    return this.update((state) => {
      state.activities = state.activities.filter((activity) => activity.id !== id);
    });
  }

  saveScheduledWorkout(workout: ScheduledWorkout): Promise<void> {
    return this.update((state) => {
      state.scheduledWorkouts = [
        workout,
        ...state.scheduledWorkouts.filter((item) => item.id !== workout.id),
      ];
    });
  }

  removeScheduledWorkout(id: string): Promise<void> {
    return this.update((state) => {
      state.scheduledWorkouts = state.scheduledWorkouts.filter((workout) => workout.id !== id);
    });
  }

  addGroceryItem(item: GroceryItem): Promise<void> {
    return this.addGroceryItems([item]);
  }

  addGroceryItems(items: GroceryItem[]): Promise<void> {
    return this.update((state) => {
      const existingNames = new Set(state.groceryItems.map((item) => item.name.trim().toLocaleLowerCase()));
      for (const item of items) {
        const name = item.name.trim();
        const key = name.toLocaleLowerCase();
        if (name && !existingNames.has(key)) {
          state.groceryItems.push({ ...item, name });
          existingNames.add(key);
        }
      }
    });
  }

  setGroceryItemChecked(id: string, checked: boolean): Promise<void> {
    return this.update((state) => {
      state.groceryItems = state.groceryItems.map((item) =>
        item.id === id ? { ...item, checked } : item,
      );
    });
  }

  removeGroceryItem(id: string): Promise<void> {
    return this.update((state) => {
      state.groceryItems = state.groceryItems.filter((item) => item.id !== id);
    });
  }

  clearCheckedGroceryItems(): Promise<void> {
    return this.update((state) => {
      state.groceryItems = state.groceryItems.filter((item) => !item.checked);
    });
  }

  setExerciseFavorite(exerciseId: string, favorite: boolean): Promise<void> {
    return this.update((state) => {
      const favorites = new Set(state.favoriteExerciseIds);
      if (favorite) favorites.add(exerciseId);
      else favorites.delete(exerciseId);
      state.favoriteExerciseIds = [...favorites];
    });
  }

  saveCoachMessage(message: CoachMessage): Promise<void> {
    return this.update((state) => {
      state.coachMessages = [
        message,
        ...state.coachMessages.filter((item) => item.id !== message.id),
      ]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 100);
    });
  }

  clearCoachMessages(): Promise<void> {
    return this.update((state) => {
      state.coachMessages = [];
    });
  }

  saveProfile(profile: Profile): Promise<void> {
    return this.update((state) => {
      state.profile = profile;
    });
  }
}

export const browserDataStore = new BrowserDataStore();
