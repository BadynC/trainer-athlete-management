import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  Chip,
  ErrorNotice,
  LoadingState,
  Notice,
  Page,
  PageHeader,
  SectionTitle,
  Surface,
  TextField,
} from '../components/ui';
import { useAppData } from '../state/AppDataProvider';
import { colors, spacing } from '../theme';
import type { WeightUnit } from '../types';

const weeklyGoals = [2, 3, 4, 5];

export default function OnboardingScreen() {
  const { snapshot, error, refresh, updateProfile } = useAppData();
  const [name, setName] = useState('');
  const [weeklyGoal, setWeeklyGoal] = useState(4);
  const [waterGoal, setWaterGoal] = useState('2000');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('lb');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  if (snapshot.profile.onboardingComplete) {
    return <Redirect href="/(tabs)" />;
  }

  async function finishSetup() {
    const displayName = name.trim();
    const dailyWaterGoalMl = Number(waterGoal);
    if (!displayName) {
      setFormError('Add a name or nickname to continue.');
      return;
    }
    if (!Number.isInteger(dailyWaterGoalMl) || dailyWaterGoalMl < 500 || dailyWaterGoalMl > 8000) {
      setFormError('Choose a water goal between 500 and 8,000 ml.');
      return;
    }
    setFormError(null);
    setSaving(true);
    const saved = await updateProfile({
      displayName,
      weeklyWorkoutGoal: weeklyGoal,
      dailyWaterGoalMl,
      weightUnit,
      onboardingComplete: true,
    });
    setSaving(false);
    if (saved) router.replace('/(tabs)');
  }

  return (
    <Page>
      <PageHeader title="Make Arcform yours" subtitle="A few defaults make your training log easier to use." />
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}
      {formError ? <ErrorNotice message={formError} /> : null}
      <Surface>
        <SectionTitle title="Your profile" />
        <TextField
          label="Name or nickname"
          value={name}
          onChangeText={setName}
          placeholder="What should we call you?"
          autoCapitalize="words"
          maxLength={50}
          returnKeyType="next"
        />
        <View style={styles.group}>
          <Text style={styles.label}>WORKOUT GOAL · SESSIONS PER WEEK</Text>
          <View style={styles.chips}>
            {weeklyGoals.map((goal) => (
              <Chip
                key={goal}
                selected={weeklyGoal === goal}
                onPress={() => setWeeklyGoal(goal)}
              >
                {String(goal)}
              </Chip>
            ))}
          </View>
        </View>
        <TextField
          label="Daily water goal (ml)"
          value={waterGoal}
          onChangeText={(value) => setWaterGoal(value.replace(/[^0-9]/g, '').slice(0, 5))}
          placeholder="2000"
          keyboardType="number-pad"
        />
        <View style={styles.group}>
          <Text style={styles.label}>WEIGHT UNIT</Text>
          <View style={styles.chips}>
            {(['lb', 'kg'] as WeightUnit[]).map((unit) => (
              <Chip key={unit} selected={weightUnit === unit} onPress={() => setWeightUnit(unit)}>
                {unit}
              </Chip>
            ))}
          </View>
        </View>
        <AppButton disabled={saving} onPress={() => void finishSetup()}>
          {saving ? 'Saving…' : 'Save and continue'}
        </AppButton>
      </Surface>
      <Notice>
        These are editable personal defaults, not health recommendations. Arcform currently stores this profile
        on this device only; account sign-in and cloud sync are not connected.
      </Notice>
    </Page>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.sm,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
