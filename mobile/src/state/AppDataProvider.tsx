import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AppDataStore } from '../data/store';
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

interface AppDataContextValue {
  snapshot: AppSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  clearError: () => void;
  saveWorkoutItem: (workout: Workout) => Promise<boolean>;
  removeWorkout: (id: string) => Promise<boolean>;
  recordSession: (session: WorkoutSession) => Promise<boolean>;
  recordWater: (entry: WaterEntry) => Promise<boolean>;
  removeWater: (id: string) => Promise<boolean>;
  recordMeal: (meal: MealEntry) => Promise<boolean>;
  removeMeal: (id: string) => Promise<boolean>;
  recordActivity: (activity: ActivityLog) => Promise<boolean>;
  removeActivity: (id: string) => Promise<boolean>;
  scheduleWorkout: (workout: ScheduledWorkout) => Promise<boolean>;
  removeSchedule: (id: string) => Promise<boolean>;
  addGrocery: (item: GroceryItem) => Promise<boolean>;
  addGroceries: (items: GroceryItem[]) => Promise<boolean>;
  setGroceryChecked: (id: string, checked: boolean) => Promise<boolean>;
  removeGrocery: (id: string) => Promise<boolean>;
  clearCheckedGroceries: () => Promise<boolean>;
  setExerciseFavorite: (exerciseId: string, favorite: boolean) => Promise<boolean>;
  saveCoachMessage: (message: CoachMessage) => Promise<boolean>;
  clearCoachHistory: () => Promise<boolean>;
  updateProfile: (profile: Profile) => Promise<boolean>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong while saving your data.';
}

export function AppDataProvider({
  children,
  store,
}: PropsWithChildren<{ store: AppDataStore }>) {
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const next = await store.loadSnapshot();
      setSnapshot(next);
      setError(null);
    } catch (loadError) {
      setError(messageFrom(loadError));
    } finally {
      setLoading(false);
    }
  }, [store]);

  useEffect(() => {
    let active = true;
    store.loadSnapshot()
      .then((next) => {
        if (!active) return;
        setSnapshot(next);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (active) setError(messageFrom(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [store]);

  const perform = useCallback(
    (action: () => Promise<void>): Promise<boolean> => {
      const task = writeQueue.current.then(async () => {
        await action();
        const next = await store.loadSnapshot();
        setSnapshot(next);
        setError(null);
      });
      writeQueue.current = task.then(
        () => undefined,
        () => undefined,
      );
      return task.then(
        () => true,
        (actionError: unknown) => {
          setError(messageFrom(actionError));
          return false;
        },
      );
    },
    [store],
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      snapshot,
      loading,
      error,
      refresh,
      clearError: () => setError(null),
      saveWorkoutItem: (workout) => perform(() => store.saveWorkout(workout)),
      removeWorkout: (id) => perform(() => store.deleteWorkout(id)),
      recordSession: (session) => perform(() => store.saveSession(session)),
      recordWater: (entry) => perform(() => store.addWaterEntry(entry)),
      removeWater: (id) => perform(() => store.removeWaterEntry(id)),
      recordMeal: (meal) => perform(() => store.addMeal(meal)),
      removeMeal: (id) => perform(() => store.removeMeal(id)),
      recordActivity: (activity) => perform(() => store.saveActivity(activity)),
      removeActivity: (id) => perform(() => store.removeActivity(id)),
      scheduleWorkout: (workout) => perform(() => store.saveScheduledWorkout(workout)),
      removeSchedule: (id) => perform(() => store.removeScheduledWorkout(id)),
      addGrocery: (item) => perform(() => store.addGroceryItem(item)),
      addGroceries: (items) => perform(() => store.addGroceryItems(items)),
      setGroceryChecked: (id, checked) =>
        perform(() => store.setGroceryItemChecked(id, checked)),
      removeGrocery: (id) => perform(() => store.removeGroceryItem(id)),
      clearCheckedGroceries: () => perform(() => store.clearCheckedGroceryItems()),
      setExerciseFavorite: (exerciseId, favorite) =>
        perform(() => store.setExerciseFavorite(exerciseId, favorite)),
      saveCoachMessage: (message) => perform(() => store.saveCoachMessage(message)),
      clearCoachHistory: () => perform(() => store.clearCoachMessages()),
      updateProfile: (profile) => perform(() => store.saveProfile(profile)),
    }),
    [error, loading, perform, refresh, snapshot, store],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error('useAppData must be used inside AppDataProvider.');
  }
  return context;
}
