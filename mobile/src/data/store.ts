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

export interface AppDataStore {
  loadSnapshot(): Promise<AppSnapshot>;
  saveWorkout(workout: Workout): Promise<void>;
  deleteWorkout(id: string): Promise<void>;
  saveSession(session: WorkoutSession): Promise<void>;
  addWaterEntry(entry: WaterEntry): Promise<void>;
  removeWaterEntry(id: string): Promise<void>;
  addMeal(meal: MealEntry): Promise<void>;
  removeMeal(id: string): Promise<void>;
  saveActivity(activity: ActivityLog): Promise<void>;
  removeActivity(id: string): Promise<void>;
  saveScheduledWorkout(workout: ScheduledWorkout): Promise<void>;
  removeScheduledWorkout(id: string): Promise<void>;
  addGroceryItem(item: GroceryItem): Promise<void>;
  addGroceryItems(items: GroceryItem[]): Promise<void>;
  setGroceryItemChecked(id: string, checked: boolean): Promise<void>;
  removeGroceryItem(id: string): Promise<void>;
  clearCheckedGroceryItems(): Promise<void>;
  setExerciseFavorite(exerciseId: string, favorite: boolean): Promise<void>;
  saveCoachMessage(message: CoachMessage): Promise<void>;
  clearCoachMessages(): Promise<void>;
  saveProfile(profile: Profile): Promise<void>;
}
