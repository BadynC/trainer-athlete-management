import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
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
} from '../../components/ui';
import { isCoachConfigured } from '../../services/coach';
import { useAppData } from '../../state/AppDataProvider';
import { colors, spacing } from '../../theme';
import type { Profile, WeightUnit } from '../../types';

export default function ProfileScreen() {
  const { snapshot, error, refresh, updateProfile } = useAppData();
  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  return (
    <ProfileSettings
      profile={snapshot.profile}
      error={error}
      refresh={refresh}
      updateProfile={updateProfile}
    />
  );
}

function ProfileSettings({
  profile,
  error,
  refresh,
  updateProfile,
}: {
  profile: Profile;
  error: string | null;
  refresh: () => Promise<void>;
  updateProfile: (profile: Profile) => Promise<boolean>;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [weeklyGoal, setWeeklyGoal] = useState(String(profile.weeklyWorkoutGoal));
  const [waterGoal, setWaterGoal] = useState(String(profile.dailyWaterGoalMl));
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(profile.weightUnit);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  async function saveSettings() {
    const name = displayName.trim();
    const weekly = Number(weeklyGoal);
    const water = Number(waterGoal);
    if (!name) {
      setFormError('Add a name before saving.');
      return;
    }
    if (!Number.isInteger(weekly) || weekly < 1 || weekly > 14) {
      setFormError('Set a weekly workout goal between 1 and 14.');
      return;
    }
    if (!Number.isInteger(water) || water < 500 || water > 8000) {
      setFormError('Set a daily water goal between 500 and 8,000 ml.');
      return;
    }

    setFormError(null);
    setSavedNotice(false);
    const saved = await updateProfile({
      displayName: name,
      weeklyWorkoutGoal: weekly,
      dailyWaterGoalMl: water,
      weightUnit,
      onboardingComplete: profile.onboardingComplete,
    });
    if (saved) setSavedNotice(true);
  }

  return (
    <Page>
      <PageHeader title="Profile" subtitle="Make your training space feel like yours." />
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}
      {formError ? <ErrorNotice message={formError} /> : null}
      {savedNotice ? (
        <Notice tone="success">
          {Platform.OS === 'web'
            ? 'Your settings are saved in this browser.'
            : 'Your settings are saved on this device.'}
        </Notice>
      ) : null}

      <Surface>
        <SectionTitle title="Your details" />
        <TextField
          label="Name"
          value={displayName}
          onChangeText={setDisplayName}
          maxLength={50}
          placeholder="Your name"
          returnKeyType="done"
        />
        <TextField
          label="Weekly workout goal"
          value={weeklyGoal}
          onChangeText={(value) => setWeeklyGoal(value.replace(/[^0-9]/g, '').slice(0, 2))}
          keyboardType="number-pad"
          placeholder="4"
        />
        <TextField
          label="Daily water goal (ml)"
          value={waterGoal}
          onChangeText={(value) => setWaterGoal(value.replace(/[^0-9]/g, '').slice(0, 5))}
          keyboardType="number-pad"
          placeholder="2000"
        />
        <View style={styles.unitBlock}>
          <Text style={styles.fieldLabel}>WEIGHT UNIT</Text>
          <View style={styles.unitRow}>
            {(['lb', 'kg'] as WeightUnit[]).map((unit) => (
              <Chip key={unit} selected={weightUnit === unit} onPress={() => setWeightUnit(unit)}>
                {unit}
              </Chip>
            ))}
          </View>
        </View>
        <AppButton onPress={() => void saveSettings()}>Save settings</AppButton>
      </Surface>

      <View style={styles.section}>
        <SectionTitle title="Connections" />
        <View style={styles.connectionRow}>
          <View style={styles.connectionCopy}>
            <Text style={styles.connectionTitle}>AI Coach</Text>
            <Text style={styles.connectionDetail}>
              {isCoachConfigured
                ? 'Endpoint configured; Arcform checks availability when you send a message.'
                : 'No service URL configured. The coach will not generate local or canned replies.'}
            </Text>
          </View>
          <View
            style={[styles.statusDot, isCoachConfigured && styles.statusConnected]}
            accessibilityLabel={isCoachConfigured ? 'Endpoint configured' : 'Not configured'}
          />
        </View>
        <View style={styles.rule} />
        <View style={styles.connectionRow}>
          <View style={styles.connectionCopy}>
            <Text style={styles.connectionTitle}>Coach and athlete sharing</Text>
            <Text style={styles.connectionDetail}>
              Shared plans, team accounts, and cross-device sync need an account service that is not connected yet.
            </Text>
          </View>
          <Text style={styles.comingSoon}>NOT CONNECTED</Text>
        </View>
      </View>

      <View style={styles.section}>
        <SectionTitle title="Privacy" />
        {Platform.OS === 'web' ? (
          <Notice>
            Workout, hydration, meal, and profile records are stored in this browser&apos;s local storage and
            are not synced to an account. Coach messages are also saved locally; if AI Coach is configured,
            each request sends your recent workout log, upcoming schedule, weekly goal, favorite movements,
            and conversation to your configured server and its selected provider when you tap Send. Voice
            dictation may send audio to your browser&apos;s speech provider; Arcform only sends the reviewed
            transcript when you tap Send.
          </Notice>
        ) : (
          <Notice>
            Workout, hydration, meal, and profile records are stored in the app&apos;s local SQLite database. They
            are not synced to an account. Coach messages are also saved locally; if AI Coach is configured,
            each request sends your recent workout log, upcoming schedule, weekly goal, favorite movements,
            and conversation to your configured server and its selected provider when you send them. Voice
            transcription uses the device or operating system speech service and requires permission.
          </Notice>
        )}
        <Text style={styles.footnote}>
          Nutrition values and starter plans are user-entered or illustrative. Arcform does not verify them
          or provide medical advice.
        </Text>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  unitBlock: {
    gap: spacing.sm,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  unitRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  section: {
    gap: spacing.md,
  },
  connectionRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  connectionCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  connectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  connectionDetail: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.subtle,
  },
  statusConnected: {
    backgroundColor: colors.success,
  },
  comingSoon: {
    color: colors.warning,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
  },
  footnote: {
    color: colors.subtle,
    fontSize: 12,
    lineHeight: 18,
  },
});
