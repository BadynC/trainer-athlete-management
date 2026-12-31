import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton, Chip, ErrorNotice, LoadingState, Page, PageHeader, SectionTitle, Surface } from '../components/ui';
import { getExerciseGuide } from '../data/exercise-guides';
import { exercises } from '../data/exercises';
import { useAppData } from '../state/AppDataProvider';
import { colors, radius, spacing } from '../theme';

const movementCues = {
  squat: ['↘', '↓', '↑'],
  hinge: ['⇢', '↓', '↑'],
  lunge: ['→', '↓', '↑'],
  push: ['↓', '•', '↑'],
  pull: ['→', '←', '→'],
  press: ['↓', '↑', '↓'],
  brace: ['—', '•', '—'],
  carry: ['⇢', '•', '⇢'],
  cycle: ['⟳', '⟳', '⟳'],
  run: ['↗', '→', '↗'],
  row: ['→', '←', '→'],
  jump: ['↓', '↑', '↓'],
  rotate: ['↻', '•', '↺'],
  stretch: ['↔', '—', '↔'],
} as const;

export default function ExerciseGuideScreen() {
  const { exerciseId: rawId } = useLocalSearchParams<{ exerciseId?: string | string[] }>();
  const exerciseId = Array.isArray(rawId) ? rawId[0] : rawId;
  const { snapshot, error, refresh, setExerciseFavorite } = useAppData();

  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }

  const exercise = exercises.find((item) => item.id === exerciseId);
  const guide = exerciseId ? getExerciseGuide(exerciseId) : undefined;
  if (!exercise || !guide) {
    return (
      <Page>
        <PageHeader title="Exercise unavailable" trailing={<AppButton variant="quiet" onPress={() => router.back()}>Back</AppButton>} />
        <ErrorNotice message="This movement has no guide in the current exercise catalog." />
      </Page>
    );
  }

  const isFavorite = snapshot.favoriteExerciseIds.includes(exercise.id);

  return (
    <Page>
      {error ? <ErrorNotice message={error} onRetry={() => void refresh()} /> : null}
      <PageHeader
        title={exercise.name}
        subtitle={`${exercise.category} · ${guide.difficulty}`}
        trailing={
          <AppButton
            variant={isFavorite ? 'secondary' : 'quiet'}
            accessibilityLabel={isFavorite ? `Remove ${exercise.name} from favorites` : `Save ${exercise.name} as a favorite`}
            onPress={() => void setExerciseFavorite(exercise.id, !isFavorite)}
          >
            {isFavorite ? '★ Saved' : '☆ Save'}
          </AppButton>
        }
      />
      <Text style={styles.description}>{guide.description}</Text>
      <Surface style={styles.demoSurface}>
        <View style={styles.demoHeading}>
          <View>
            <Text style={styles.demoTitle}>Movement sequence</Text>
            <Text style={styles.demoNote}>Technique cue · not a recorded video</Text>
          </View>
          <Text style={styles.patternTag}>{guide.movement.toUpperCase()}</Text>
        </View>
        <View style={styles.motionStrip}>
          {guide.steps.slice(0, 3).map((step, index) => (
            <View key={step} style={styles.motionFrame}>
              <Text style={styles.motionCount}>0{index + 1}</Text>
              <View style={styles.motionArt}>
                <View style={[styles.motionTorso, { transform: [{ rotate: index === 1 ? '8deg' : '0deg' }] }]} />
                <View style={[styles.motionHead, { transform: [{ translateY: index === 1 ? 2 : 0 }] }]} />
                <Text style={styles.motionGlyph}>{movementCues[guide.movement][index]}</Text>
              </View>
              <Text numberOfLines={3} style={styles.motionCaption}>
                {index === 0 ? 'Set up' : index === 1 ? 'Move' : 'Return'}
              </Text>
            </View>
          ))}
        </View>
      </Surface>

      <View style={styles.targets}>
        <SectionTitle title="Muscle targets" />
        <Text style={styles.targetLabel}>Primary</Text>
        <View style={styles.chipRow}>
          {guide.primaryMuscles.map((muscle) => <Chip key={muscle} selected>{muscle}</Chip>)}
        </View>
        {guide.secondaryMuscles.length > 0 ? (
          <>
            <Text style={styles.targetLabel}>Secondary</Text>
            <View style={styles.chipRow}>
              {guide.secondaryMuscles.map((muscle) => <Chip key={muscle}>{muscle}</Chip>)}
            </View>
          </>
        ) : null}
        <View style={styles.metaRow}>
          <Meta label="EQUIPMENT" value={exercise.equipment} />
          <Meta label="CATEGORY" value={exercise.category} />
          <Meta label="LEVEL" value={guide.difficulty} />
        </View>
      </View>

      <View style={styles.instructionBlock}>
        <SectionTitle title="How to perform it" />
        {guide.steps.map((step, index) => (
          <View key={step} style={styles.stepRow}>
            <Text style={styles.stepNumber}>{String(index + 1).padStart(2, '0')}</Text>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>

      <View style={styles.coachingBlock}>
        <SectionTitle title="Technique notes" />
        <Surface style={styles.noteSurface}>
          <Text style={styles.noteTitle}>Common mistakes</Text>
          <Text style={styles.noteBody}>{guide.commonMistakes}</Text>
        </Surface>
        <Surface style={styles.noteSurface}>
          <Text style={styles.noteTitle}>Beginner adjustment</Text>
          <Text style={styles.noteBody}>{guide.beginnerOption}</Text>
        </Surface>
        <Surface style={styles.noteSurface}>
          <Text style={styles.noteTitle}>Safety</Text>
          <Text style={styles.noteBody}>{guide.safetyNote}</Text>
        </Surface>
      </View>

      <AppButton
        onPress={() => router.push({ pathname: '/workout-builder', params: { exerciseId: exercise.id } })}
      >
        Add movement to a workout
      </AppButton>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/(tabs)/body')}
        style={styles.bodyLink}
      >
        <Text style={styles.bodyLinkText}>Explore muscle training history →</Text>
      </Pressable>
    </Page>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  description: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 680,
  },
  demoSurface: {
    gap: spacing.md,
    backgroundColor: '#0D141C',
  },
  demoHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  demoTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  demoNote: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  patternTag: {
    color: colors.accent,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  motionStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  motionFrame: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  motionCount: {
    color: colors.subtle,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  motionArt: {
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  motionTorso: {
    width: 28,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#263746',
    borderWidth: 1,
    borderColor: '#526879',
  },
  motionHead: {
    position: 'absolute',
    top: 17,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#526879',
  },
  motionGlyph: {
    position: 'absolute',
    right: 12,
    bottom: 8,
    color: colors.accent,
    fontSize: 19,
    fontWeight: '700',
  },
  motionCaption: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 15,
  },
  targets: {
    gap: spacing.sm,
  },
  targetLabel: {
    color: colors.subtle,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
  },
  metaItem: {
    flexGrow: 1,
    flexBasis: '28%',
    gap: 4,
  },
  metaLabel: {
    color: colors.subtle,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  metaValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  instructionBlock: {
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepNumber: {
    width: 30,
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  coachingBlock: {
    gap: spacing.sm,
  },
  noteSurface: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  noteTitle: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  noteBody: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  bodyLink: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyLinkText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '600',
  },
});
