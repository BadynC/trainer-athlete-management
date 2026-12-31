import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton, Divider, EmptyState, ErrorNotice, LoadingState, Page, PageHeader, SectionTitle, Surface, formatDate } from '../../components/ui';
import { useAppData } from '../../state/AppDataProvider';
import { colors, radius, spacing } from '../../theme';

/*
THESIS: Arcform turns a planned session into a record of what was actually completed, not a chart-first dashboard.
OWN-WORLD: Carbon-dark training record sheets, aligned set data, and electric blue reserved for actions and measured state.
STORY: See this week's logged sessions, choose a plan, train, and record the work.
FIRST VIEWPORT: Greeting and date, real weekly session count, one workout action, hydration progress, then recent saved sessions.
FORM: Seed 20e5dc55, assigned darkroom exposure-record world; adjust / launch / trace staging adapted to plan / train / log, without predicting outcomes.
*/

function localDayStart(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export default function HomeScreen() {
  const { snapshot, loading, error, refresh, clearError, recordWater } = useAppData();
  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  const now = new Date();
  const dayStart = localDayStart();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  const weekSessions = snapshot.sessions.filter(
    (session) => new Date(session.completedAt) >= weekStart,
  );
  const waterToday = snapshot.waterEntries
    .filter((entry) => new Date(entry.createdAt) >= dayStart)
    .reduce((total, entry) => total + entry.amountMl, 0);
  const firstName =
    snapshot.profile.displayName.trim().toLowerCase() === 'athlete'
      ? ''
      : snapshot.profile.displayName.trim().split(/\s+/)[0];
  const greeting =
    now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const waterProgress = Math.min(1, waterToday / snapshot.profile.dailyWaterGoalMl);

  return (
    <Page>
      <View style={styles.brandRow}>
        <Text style={styles.wordmark} accessibilityLabel="Arcform">
          ARC<Text style={styles.wordmarkAccent}>FORM</Text>
        </Text>
        <Text style={styles.dateText}>
          {now.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
        </Text>
      </View>

      <PageHeader
        title={`${greeting}${firstName ? `, ${firstName}` : ''}.`}
        subtitle="Your training, in one clear rhythm."
        trailing={
          <AppButton
            variant="secondary"
            accessibilityLabel="Open profile and settings"
            onPress={() => router.push('/profile')}
          >
            Profile
          </AppButton>
        }
      />

      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}
      {loading ? <Text style={styles.syncStatus}>Refreshing your records…</Text> : null}

      <Surface style={styles.weekSurface}>
        <View style={styles.weekTop}>
          <View>
            <Text style={styles.fieldLabel}>THIS WEEK</Text>
            <Text style={styles.weekCount}>
              {weekSessions.length}
              <Text style={styles.weekGoal}> / {snapshot.profile.weeklyWorkoutGoal} sessions</Text>
            </Text>
          </View>
          <View style={styles.zoneMark} accessibilityLabel="Weekly session count">
            <Text style={styles.zoneMarkText}>{String(weekSessions.length).padStart(2, '0')}</Text>
          </View>
        </View>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Weekly workout goal"
          accessibilityValue={{ min: 0, max: snapshot.profile.weeklyWorkoutGoal, now: weekSessions.length }}
          style={styles.progressTrack}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, (weekSessions.length / snapshot.profile.weeklyWorkoutGoal) * 100)}%`,
              },
            ]}
          />
        </View>
        <Text style={styles.weekNote}>
          {weekSessions.length >= snapshot.profile.weeklyWorkoutGoal
            ? 'Goal reached. Keep your next session at your own pace.'
            : `${snapshot.profile.weeklyWorkoutGoal - weekSessions.length} more to reach your weekly goal.`}
        </Text>
        <AppButton
          variant="secondary"
          onPress={() => router.navigate('/(tabs)/workouts')}
          accessibilityLabel="Open workouts"
        >
          Find your next session
        </AppButton>
      </Surface>

      <View style={styles.wellnessBlock}>
        <SectionTitle
          title="Daily rhythm"
          action={
            <Text style={styles.smallLabel}>
              {waterToday.toLocaleString()} / {snapshot.profile.dailyWaterGoalMl.toLocaleString()} ml
            </Text>
          }
        />
        <View style={styles.waterRow}>
          <View style={styles.waterTrack}>
            <View style={[styles.waterFill, { width: `${waterProgress * 100}%` }]} />
          </View>
          <AppButton
            variant="secondary"
            style={styles.waterButton}
            accessibilityLabel="Log 250 milliliters of water"
            onPress={() => {
              clearError();
              void recordWater({
                id: `water-${Date.now().toString(36)}`,
                amountMl: 250,
                createdAt: new Date().toISOString(),
              });
            }}
          >
            +250 ml
          </AppButton>
        </View>
        <Text style={styles.hint}>A simple hydration log. Your goal is editable in Profile.</Text>
      </View>

      <View style={styles.logBlock}>
        <SectionTitle
          title="Recent sessions"
          action={
            <AppButton
              variant="quiet"
              style={styles.viewAll}
              onPress={() => router.navigate('/(tabs)/workouts')}
              accessibilityLabel="Go to workouts"
            >
              Workouts
            </AppButton>
          }
        />
        {snapshot.sessions.length === 0 ? (
          <EmptyState
            title="Your first session starts here."
            detail="Choose a starter plan or build a session that fits today."
            action={
              <AppButton
                variant="quiet"
                style={styles.emptyAction}
                onPress={() => router.navigate('/(tabs)/workouts')}
              >
                Browse starter plans
              </AppButton>
            }
          />
        ) : (
          <View style={styles.sessionList}>
            {snapshot.sessions.slice(0, 3).map((session, index) => (
              <View key={session.id}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.sessionRow}>
                  <View style={styles.sessionMark}>
                    <Text style={styles.sessionMarkText}>↗</Text>
                  </View>
                  <View style={styles.sessionCopy}>
                    <Text style={styles.sessionName}>{session.title}</Text>
                    <Text style={styles.sessionMeta}>
                      {formatDate(session.completedAt)} · {session.completedSets}/{session.totalSets} sets
                    </Text>
                  </View>
                  <Text style={styles.sessionMinutes}>{session.durationMinutes}m</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <Text style={styles.footnote}>Starter workouts are examples, not personal training advice.</Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 34,
  },
  wordmark: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2.3,
  },
  wordmarkAccent: {
    color: colors.accent,
  },
  dateText: {
    color: colors.muted,
    fontSize: 13,
  },
  weekSurface: {
    padding: spacing.lg,
    backgroundColor: '#0E151D',
  },
  weekTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  weekCount: {
    color: colors.text,
    fontSize: 29,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: spacing.xs,
  },
  weekGoal: {
    color: colors.muted,
    fontSize: 17,
    fontWeight: '500',
    letterSpacing: 0,
  },
  zoneMark: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentDim,
    borderColor: '#21506D',
    borderWidth: 1,
  },
  zoneMarkText: {
    color: colors.accent,
    fontSize: 21,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 5,
    backgroundColor: colors.raised,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginTop: spacing.md,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
  },
  weekNote: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  wellnessBlock: {
    gap: spacing.md,
  },
  smallLabel: {
    color: colors.muted,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  waterRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  waterTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.raised,
  },
  waterFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  waterButton: {
    minWidth: 92,
  },
  hint: {
    color: colors.subtle,
    fontSize: 13,
    lineHeight: 19,
  },
  logBlock: {
    gap: spacing.md,
  },
  viewAll: {
    minHeight: 48,
    paddingHorizontal: spacing.xs,
  },
  sessionList: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 70,
  },
  sessionMark: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.raised,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sessionMarkText: {
    color: colors.accent,
    fontSize: 18,
  },
  sessionCopy: {
    flex: 1,
    gap: 4,
  },
  sessionName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  sessionMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  sessionMinutes: {
    color: colors.muted,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  emptyAction: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  footnote: {
    color: colors.subtle,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  syncStatus: {
    color: colors.subtle,
    fontSize: 12,
    marginTop: -spacing.md,
  },
});
