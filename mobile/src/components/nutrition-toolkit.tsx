import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import {
  AppButton,
  Divider,
  EmptyState,
  ErrorNotice,
  Notice,
  SectionTitle,
  Surface,
  TextField,
  formatTime,
} from './ui';
import { learningArticles } from '../data/education';
import { recipes } from '../data/recipes';
import { createId } from '../data/database';
import { useAppData } from '../state/AppDataProvider';
import { colors, spacing } from '../theme';
import type { GroceryItem } from '../types';

export function RecipesPanel({ onUseRecipe }: { onUseRecipe: (name: string) => void }) {
  const { addGroceries } = useAppData();
  const [addingRecipe, setAddingRecipe] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function addIngredients(recipeId: string) {
    const recipe = recipes.find((item) => item.id === recipeId);
    if (!recipe || addingRecipe) return;
    setAddingRecipe(recipeId);
    setNotice(null);
    setError(null);
    try {
      const createdAt = new Date().toISOString();
      const items: GroceryItem[] = recipe.ingredients.map((name) => ({
        id: createId('grocery'),
        name,
        checked: false,
        sourceRecipe: recipe.id,
        createdAt,
      }));
      if (!(await addGroceries(items))) {
        throw new Error('Ingredients could not be saved to your grocery list.');
      }
      setNotice(`${recipe.name} ingredients added to your grocery list.`);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Ingredients could not be saved to your grocery list.',
      );
    } finally {
      setAddingRecipe(null);
    }
  }

  return (
    <View style={styles.section}>
      <SectionTitle title="Recipe ideas" />
      <Notice>
        These are editable meal ideas, not individualized nutrition prescriptions. Check ingredient labels
        and adapt for allergies, dietary needs, and preferences.
      </Notice>
      {error ? <ErrorNotice message={error} /> : null}
      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {recipes.map((recipe) => (
        <Surface key={recipe.id} style={styles.recipe}>
          <Text style={styles.recipeName}>{recipe.name}</Text>
          <Text style={styles.copy}>
            {recipe.description} · about {recipe.prepMinutes} min
          </Text>
          <Text style={styles.subheading}>Ingredients</Text>
          {recipe.ingredients.map((ingredient) => (
            <Text key={ingredient} style={styles.listText}>
              · {ingredient}
            </Text>
          ))}
          <Text style={styles.subheading}>Method</Text>
          {recipe.steps.map((step, index) => (
            <Text key={step} style={styles.listText}>
              {index + 1}. {step}
            </Text>
          ))}
          <View style={styles.buttonRow}>
            <AppButton
              variant="secondary"
              style={styles.rowButton}
              disabled={addingRecipe !== null}
              onPress={() => void addIngredients(recipe.id)}
            >
              {addingRecipe === recipe.id ? 'Adding…' : 'Add ingredients'}
            </AppButton>
            <AppButton
              variant="quiet"
              style={styles.rowButton}
              onPress={() => onUseRecipe(recipe.name)}
            >
              Log nutrition
            </AppButton>
          </View>
        </Surface>
      ))}
    </View>
  );
}

export function GroceryPanel() {
  const { snapshot, addGrocery, setGroceryChecked, removeGrocery, clearCheckedGroceries } = useAppData();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  async function addItem() {
    const normalized = name.trim();
    if (!normalized) {
      setError('Enter an item name first.');
      return;
    }
    setError(null);
    const saved = await addGrocery({
      id: createId('grocery'),
      name: normalized,
      checked: false,
      sourceRecipe: null,
      createdAt: new Date().toISOString(),
    });
    if (saved) setName('');
  }

  if (!snapshot) return null;
  const uncheckedCount = snapshot.groceryItems.filter((item) => !item.checked).length;
  const checkedCount = snapshot.groceryItems.length - uncheckedCount;

  return (
    <View style={styles.section}>
      <SectionTitle
        title="Grocery list"
      />
      <View style={styles.inputRow}>
        <TextField
          accessibilityLabel="New grocery item"
          value={name}
          onChangeText={setName}
          placeholder="Add an item"
          maxLength={80}
          returnKeyType="done"
          onSubmitEditing={() => void addItem()}
          style={styles.input}
        />
        <AppButton style={styles.addButton} onPress={() => void addItem()}>
          Add
        </AppButton>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.copy}>{uncheckedCount} to get · {checkedCount} bought</Text>
      {checkedCount > 0 ? (
        confirmClear ? (
          <View style={styles.confirmClear}>
            <Text style={styles.copy}>Remove {checkedCount} bought items from this list?</Text>
            <View style={styles.buttonRow}>
              <AppButton variant="secondary" style={styles.rowButton} onPress={() => setConfirmClear(false)}>
                Keep them
              </AppButton>
              <AppButton
                variant="danger"
                style={styles.rowButton}
                onPress={() =>
                  void clearCheckedGroceries().then((cleared) => {
                    if (cleared) setConfirmClear(false);
                  })
                }
              >
                Remove bought
              </AppButton>
            </View>
          </View>
        ) : (
          <AppButton
            variant="quiet"
            style={styles.sourceButton}
            onPress={() => setConfirmClear(true)}
          >
            Clear bought items
          </AppButton>
        )
      ) : null}
      {snapshot.groceryItems.length === 0 ? (
        <EmptyState title="Your list is empty." detail="Add items here or bring ingredients over from a recipe." />
      ) : (
        snapshot.groceryItems.map((item, index) => (
          <View key={item.id}>
            {index > 0 ? <Divider /> : null}
            <View style={styles.groceryRow}>
              <View style={styles.rowText}>
                <Text style={[styles.groceryName, item.checked && styles.checkedName]}>{item.name}</Text>
                {item.sourceRecipe ? <Text style={styles.sourceLabel}>FROM A RECIPE</Text> : null}
              </View>
              <AppButton
                variant="secondary"
                style={styles.smallButton}
                accessibilityLabel={item.checked ? `Mark ${item.name} as needed` : `Mark ${item.name} as bought`}
                onPress={() => void setGroceryChecked(item.id, !item.checked)}
              >
                {item.checked ? 'Bought' : 'Need'}
              </AppButton>
              <AppButton
                variant="quiet"
                style={styles.removeButton}
                accessibilityLabel={`Remove ${item.name}`}
                onPress={() => void removeGrocery(item.id)}
              >
                Remove
              </AppButton>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function NutritionHistoryPanel() {
  const { snapshot, removeMeal, removeWater } = useAppData();
  if (!snapshot) return null;

  const today = new Date();
  const todayKey = localDayKey(today);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - index);
    const key = localDayKey(date);
    const meals = snapshot.meals.filter((meal) => localDayKey(new Date(meal.createdAt)) === key);
    const water = snapshot.waterEntries.filter(
      (entry) => localDayKey(new Date(entry.createdAt)) === key,
    );
    return { date, key, meals, water };
  }).filter((day) => day.meals.length > 0 || day.water.length > 0);

  if (days.length === 0) {
    return (
      <View style={styles.section}>
        <SectionTitle title="Recent nutrition history" />
        <EmptyState title="No recent entries." detail="Meals and hydration you log will be summarized here for seven days." />
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <SectionTitle title="Recent nutrition history" />
      {days.map((day) => {
        const calories = day.meals.reduce((total, meal) => total + meal.calories, 0);
        const protein = day.meals.reduce((total, meal) => total + meal.proteinGrams, 0);
        const carbs = day.meals.reduce((total, meal) => total + meal.carbsGrams, 0);
        const fat = day.meals.reduce((total, meal) => total + meal.fatGrams, 0);
        const waterMl = day.water.reduce((total, entry) => total + entry.amountMl, 0);
        const label = day.date.toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        });
        return (
          <Surface key={day.key} style={styles.historyDay}>
            <Text style={styles.recipeName}>{day.key === todayKey ? `Today · ${label}` : label}</Text>
            <Text style={styles.copy}>
              {calories.toLocaleString()} kcal · P {Number(protein.toFixed(1))}g · C {Number(carbs.toFixed(1))}g · F {Number(fat.toFixed(1))}g
            </Text>
            <Text style={styles.copy}>{waterMl.toLocaleString()} ml water · {day.meals.length} meals · {day.water.length} water entries</Text>
            {day.meals.map((meal) => (
              <View key={meal.id} style={styles.historyRow}>
                <View style={styles.rowText}>
                  <Text style={styles.groceryName}>{meal.name}</Text>
                  <Text style={styles.rowDetail}>
                    {meal.calories} kcal · P {meal.proteinGrams}g · C {meal.carbsGrams}g · F {meal.fatGrams}g · {formatTime(meal.createdAt)}
                  </Text>
                </View>
                <AppButton
                  variant="quiet"
                  style={styles.removeButton}
                  accessibilityLabel={`Remove ${meal.name} from nutrition history`}
                  onPress={() => void removeMeal(meal.id)}
                >
                  Remove
                </AppButton>
              </View>
            ))}
            {day.water.map((entry) => (
              <View key={entry.id} style={styles.historyRow}>
                <Text style={styles.rowDetail}>{entry.amountMl} ml · {formatTime(entry.createdAt)}</Text>
                <AppButton
                  variant="quiet"
                  style={styles.removeButton}
                  accessibilityLabel={`Remove ${entry.amountMl} milliliter water entry from history`}
                  onPress={() => void removeWater(entry.id)}
                >
                  Remove
                </AppButton>
              </View>
            ))}
          </Surface>
        );
      })}
    </View>
  );
}

export function LearningPanel() {
  const [linkError, setLinkError] = useState<string | null>(null);

  async function openSource(url: string) {
    setLinkError(null);
    try {
      await Linking.openURL(url);
    } catch {
      setLinkError('The source link could not be opened on this device.');
    }
  }

  return (
    <View style={styles.section}>
      <SectionTitle title="Nutrition & recovery notes" />
      <Notice>
        General education only. This is not medical advice or an individualized target. Consult a qualified
        clinician or registered dietitian for personal needs.
      </Notice>
      {linkError ? <ErrorNotice message={linkError} /> : null}
      {learningArticles.map((article) => (
        <Surface key={article.id} style={styles.article}>
          <Text style={styles.articleCategory}>{article.category}</Text>
          <Text style={styles.recipeName}>{article.title}</Text>
          <Text style={styles.copy}>{article.summary}</Text>
          <AppButton
            variant="quiet"
            style={styles.sourceButton}
            onPress={() => void openSource(article.sourceUrl)}
            accessibilityLabel={`Open source: ${article.sourceLabel}`}
          >
            {article.sourceLabel}
          </AppButton>
        </Surface>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  recipe: {
    gap: spacing.sm,
  },
  recipeName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  copy: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  subheading: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  listText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  rowButton: {
    flexGrow: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
  },
  addButton: {
    minWidth: 72,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  groceryRow: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  rowDetail: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  groceryName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  checkedName: {
    color: colors.subtle,
    textDecorationLine: 'line-through',
  },
  sourceLabel: {
    color: colors.subtle,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  smallButton: {
    minWidth: 66,
    paddingHorizontal: spacing.sm,
  },
  removeButton: {
    minWidth: 72,
    paddingHorizontal: spacing.xs,
  },
  article: {
    gap: spacing.sm,
  },
  historyDay: {
    gap: spacing.sm,
  },
  historyRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.xs,
  },
  articleCategory: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  sourceButton: {
    alignSelf: 'flex-start',
    minHeight: 48,
    paddingHorizontal: 0,
  },
  confirmClear: {
    gap: spacing.sm,
  },
});
