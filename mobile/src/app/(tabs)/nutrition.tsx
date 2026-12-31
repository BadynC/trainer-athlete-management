import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  Chip,
  Divider,
  EmptyState,
  ErrorNotice,
  LoadingState,
  Page,
  PageHeader,
  SectionTitle,
  Surface,
  TextField,
  formatTime,
} from '../../components/ui';
import {
  GroceryPanel,
  LearningPanel,
  NutritionHistoryPanel,
  RecipesPanel,
} from '../../components/nutrition-toolkit';
import { createId } from '../../data/database';
import { useAppData } from '../../state/AppDataProvider';
import { colors, spacing } from '../../theme';

type NutritionMode = 'today' | 'history' | 'recipes' | 'groceries' | 'learn';

function startOfToday(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function parseNonNegative(value: string): number | null {
  if (!value.trim()) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export default function NutritionScreen() {
  const { snapshot, error, refresh, recordWater, removeWater, recordMeal, removeMeal } = useAppData();
  const [mealName, setMealName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [mode, setMode] = useState<NutritionMode>('today');

  const todayEntries = useMemo(() => {
    if (!snapshot) return { water: [], meals: [] };
    const start = startOfToday();
    return {
      water: snapshot.waterEntries.filter((entry) => new Date(entry.createdAt) >= start),
      meals: snapshot.meals.filter((entry) => new Date(entry.createdAt) >= start),
    };
  }, [snapshot]);

  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  const waterTotal = todayEntries.water.reduce((total, entry) => total + entry.amountMl, 0);
  const waterProgress = Math.min(1, waterTotal / snapshot.profile.dailyWaterGoalMl);
  const dailyCalories = todayEntries.meals.reduce((total, meal) => total + meal.calories, 0);
  const dailyProtein = todayEntries.meals.reduce((total, meal) => total + meal.proteinGrams, 0);
  const dailyCarbs = todayEntries.meals.reduce((total, meal) => total + meal.carbsGrams, 0);
  const dailyFat = todayEntries.meals.reduce((total, meal) => total + meal.fatGrams, 0);

  async function submitMeal() {
    const normalizedName = mealName.trim();
    const calorieValue = parseNonNegative(calories);
    const proteinValue = parseNonNegative(protein);
    const carbValue = parseNonNegative(carbs);
    const fatValue = parseNonNegative(fat);
    if (!normalizedName) {
      setFormError('Add a name for this meal.');
      return;
    }
    if (
      calorieValue === null ||
      proteinValue === null ||
      carbValue === null ||
      fatValue === null
    ) {
      setFormError('Enter zero or a positive number for each nutrition value.');
      return;
    }

    setFormError(null);
    const saved = await recordMeal({
      id: createId('meal'),
      name: normalizedName,
      calories: Math.round(calorieValue),
      proteinGrams: proteinValue,
      carbsGrams: carbValue,
      fatGrams: fatValue,
      createdAt: new Date().toISOString(),
    });
    if (saved) {
      setMealName('');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFat('');
    }
  }

  async function addWater(amountMl: number) {
    await recordWater({
      id: createId('water'),
      amountMl,
      createdAt: new Date().toISOString(),
    });
  }

  return (
    <Page>
      <PageHeader title="Nutrition" subtitle="A simple log for food and hydration." />
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}
      {formError ? <ErrorNotice message={formError} /> : null}

      <View style={styles.modeRow} accessibilityRole="tablist">
        {([
          ['today', 'Today'],
          ['history', 'History'],
          ['recipes', 'Recipes'],
          ['groceries', 'Groceries'],
          ['learn', 'Learn'],
        ] as [NutritionMode, string][]).map(([key, label]) => (
          <Chip key={key} selected={mode === key} onPress={() => setMode(key)}>
            {label}
          </Chip>
        ))}
      </View>

      {mode === 'today' ? (
        <>
      <View style={styles.waterSection}>
        <SectionTitle
          title="Water today"
          action={
            <Text style={styles.goalLabel}>
              Goal {snapshot.profile.dailyWaterGoalMl.toLocaleString()} ml
            </Text>
          }
        />
        <View style={styles.waterNumbers}>
          <Text style={styles.waterValue}>{waterTotal.toLocaleString()}</Text>
          <Text style={styles.waterUnit}>ml logged</Text>
        </View>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Hydration goal progress"
          accessibilityValue={{ min: 0, max: snapshot.profile.dailyWaterGoalMl, now: waterTotal }}
          style={styles.progressTrack}
        >
          <View style={[styles.progressFill, { width: `${waterProgress * 100}%` }]} />
        </View>
        <View style={styles.waterActions}>
          <AppButton
            variant="secondary"
            style={styles.waterAction}
            accessibilityLabel="Add 250 milliliters of water"
            onPress={() => void addWater(250)}
          >
            +250 ml
          </AppButton>
          <AppButton
            variant="secondary"
            style={styles.waterAction}
            accessibilityLabel="Add 500 milliliters of water"
            onPress={() => void addWater(500)}
          >
            +500 ml
          </AppButton>
        </View>
        {todayEntries.water.length > 0 ? (
          <Text style={styles.entryNote}>
            {todayEntries.water.length} water {todayEntries.water.length === 1 ? 'entry' : 'entries'} logged today
          </Text>
        ) : (
          <Text style={styles.entryNote}>No water entries yet today.</Text>
        )}
        {todayEntries.water.slice(0, 8).map((entry) => (
          <View key={entry.id} style={styles.waterEntryRow}>
            <Text style={styles.entryNote}>
              {entry.amountMl} ml · {formatTime(entry.createdAt)}
            </Text>
            <AppButton
              variant="quiet"
              style={styles.removeEntry}
              accessibilityLabel={`Remove ${entry.amountMl} milliliter water entry`}
              onPress={() => void removeWater(entry.id)}
            >
              Remove
            </AppButton>
          </View>
        ))}
      </View>

      <View style={styles.mealSection}>
        <SectionTitle title="Today's food log" />
        <Surface style={styles.summarySurface}>
          <Text style={styles.calorieCount}>
            {dailyCalories.toLocaleString()}
            <Text style={styles.calorieUnit}> kcal logged</Text>
          </Text>
          <View style={styles.macroRow}>
            <Macro label="Protein" grams={dailyProtein} />
            <Macro label="Carbs" grams={dailyCarbs} />
            <Macro label="Fat" grams={dailyFat} />
          </View>
          <Text style={styles.disclaimer}>
            Totals come from entries you add. Arcform does not estimate or verify nutrition values.
          </Text>
        </Surface>

        {todayEntries.meals.length === 0 ? (
          <EmptyState
            title="No meals logged yet."
            detail="Add the values from a label or another source you trust."
          />
        ) : (
          <View style={styles.mealList}>
            {todayEntries.meals.map((meal, index) => (
              <View key={meal.id}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.mealRow}>
                  <View style={styles.mealCopy}>
                    <Text style={styles.mealName}>{meal.name}</Text>
                    <Text style={styles.mealMeta}>
                      {meal.calories} kcal · P {meal.proteinGrams}g · C {meal.carbsGrams}g · F {meal.fatGrams}g
                    </Text>
                  </View>
                  <View style={styles.mealActions}>
                    <Text style={styles.mealTime}>{formatTime(meal.createdAt)}</Text>
                    <AppButton
                      variant="quiet"
                      style={styles.removeEntry}
                      accessibilityLabel={`Remove ${meal.name} from today's food log`}
                      onPress={() => void removeMeal(meal.id)}
                    >
                      Remove
                    </AppButton>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.addMeal}>
        <SectionTitle title="Add a meal" />
        <TextField
          label="Name"
          value={mealName}
          onChangeText={setMealName}
          placeholder="e.g. Lunch"
          maxLength={70}
          returnKeyType="next"
        />
        <TextField
          label="Calories (kcal)"
          value={calories}
          onChangeText={(value) => setCalories(value.replace(/[^0-9.]/g, '').slice(0, 7))}
          placeholder="0"
          keyboardType="decimal-pad"
        />
        <View style={styles.macroInputs}>
          <TextField
            label="Protein (g)"
            value={protein}
            onChangeText={(value) => setProtein(value.replace(/[^0-9.]/g, '').slice(0, 7))}
            placeholder="0"
            keyboardType="decimal-pad"
            style={styles.macroInput}
          />
          <TextField
            label="Carbs (g)"
            value={carbs}
            onChangeText={(value) => setCarbs(value.replace(/[^0-9.]/g, '').slice(0, 7))}
            placeholder="0"
            keyboardType="decimal-pad"
            style={styles.macroInput}
          />
          <TextField
            label="Fat (g)"
            value={fat}
            onChangeText={(value) => setFat(value.replace(/[^0-9.]/g, '').slice(0, 7))}
            placeholder="0"
            keyboardType="decimal-pad"
            style={styles.macroInput}
          />
        </View>
        <AppButton onPress={() => void submitMeal()}>Save meal</AppButton>
      </View>
        </>
      ) : mode === 'recipes' ? (
        <RecipesPanel
          onUseRecipe={(name) => {
            setMealName(name);
            setMode('today');
          }}
        />
      ) : mode === 'groceries' ? (
        <GroceryPanel />
      ) : mode === 'history' ? (
        <NutritionHistoryPanel />
      ) : (
        <LearningPanel />
      )}
    </Page>
  );
}

function Macro({ label, grams }: { label: string; grams: number }) {
  return (
    <View style={styles.macroItem}>
      <Text style={styles.macroValue}>{Number(grams.toFixed(1))}g</Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  waterSection: {
    gap: spacing.md,
  },
  goalLabel: {
    color: colors.muted,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  waterNumbers: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  waterValue: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  waterUnit: {
    color: colors.muted,
    fontSize: 14,
  },
  progressTrack: {
    height: 7,
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: colors.raised,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
  waterActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  waterAction: {
    flex: 1,
  },
  entryNote: {
    color: colors.subtle,
    fontSize: 12,
  },
  waterEntryRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  removeEntry: {
    minHeight: 48,
    paddingHorizontal: spacing.xs,
  },
  mealSection: {
    gap: spacing.md,
  },
  summarySurface: {
    gap: spacing.md,
  },
  calorieCount: {
    color: colors.text,
    fontSize: 25,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  calorieUnit: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '500',
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
  },
  macroItem: {
    gap: 4,
  },
  macroValue: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  macroLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  disclaimer: {
    color: colors.subtle,
    fontSize: 12,
    lineHeight: 18,
  },
  mealList: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
  },
  mealRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  mealCopy: {
    flex: 1,
    gap: 4,
  },
  mealName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  mealMeta: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  mealTime: {
    color: colors.subtle,
    fontSize: 11,
  },
  mealActions: {
    alignItems: 'flex-end',
  },
  addMeal: {
    gap: spacing.md,
  },
  macroInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  macroInput: {
    flex: 1,
    minWidth: 0,
  },
});
