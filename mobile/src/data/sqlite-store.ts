import type { SQLiteDatabase } from 'expo-sqlite';
import {
  addGroceryItem,
  addGroceryItems,
  addMeal,
  addWaterEntry,
  clearCheckedGroceryItems,
  clearCoachMessages,
  deleteWorkout,
  loadSnapshot,
  removeActivity,
  removeGroceryItem,
  removeMeal,
  removeScheduledWorkout,
  removeWaterEntry,
  saveActivity,
  saveCoachMessage,
  saveProfile,
  saveScheduledWorkout,
  saveSession,
  saveWorkout,
  setExerciseFavorite,
  setGroceryItemChecked,
} from './database';
import type { AppDataStore } from './store';

export function createSQLiteStore(db: SQLiteDatabase): AppDataStore {
  return {
    loadSnapshot: () => loadSnapshot(db),
    saveWorkout: (workout) => saveWorkout(db, workout),
    deleteWorkout: (id) => deleteWorkout(db, id),
    saveSession: (session) => saveSession(db, session),
    addWaterEntry: (entry) => addWaterEntry(db, entry),
    removeWaterEntry: (id) => removeWaterEntry(db, id),
    addMeal: (meal) => addMeal(db, meal),
    removeMeal: (id) => removeMeal(db, id),
    saveActivity: (activity) => saveActivity(db, activity),
    removeActivity: (id) => removeActivity(db, id),
    saveScheduledWorkout: (workout) => saveScheduledWorkout(db, workout),
    removeScheduledWorkout: (id) => removeScheduledWorkout(db, id),
    addGroceryItem: (item) => addGroceryItem(db, item),
    addGroceryItems: (items) => addGroceryItems(db, items),
    setGroceryItemChecked: (id, checked) => setGroceryItemChecked(db, id, checked),
    removeGroceryItem: (id) => removeGroceryItem(db, id),
    clearCheckedGroceryItems: () => clearCheckedGroceryItems(db),
    setExerciseFavorite: (exerciseId, favorite) =>
      setExerciseFavorite(db, exerciseId, favorite),
    saveCoachMessage: (message) => saveCoachMessage(db, message),
    clearCoachMessages: () => clearCoachMessages(db),
    saveProfile: (profile) => saveProfile(db, profile),
  };
}
