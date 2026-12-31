import { Link, Redirect, Slot, usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ErrorNotice, LoadingState, Page } from '../../components/ui';
import { useAppData } from '../../state/AppDataProvider';
import { colors, spacing } from '../../theme';

export default function TabLayout() {
  const { snapshot, error, refresh } = useAppData();
  const { width } = useWindowDimensions();
  if (!snapshot) {
    return error ? (
      <Page>
        <ErrorNotice message={error} onRetry={() => void refresh()} />
      </Page>
    ) : (
      <LoadingState />
    );
  }
  if (!snapshot.profile.onboardingComplete) return <Redirect href="/onboarding" />;
  if (Platform.OS === 'web') return <WebNavigation wide={width >= 900} />;

  return (
    <NativeTabs tintColor={colors.accent} backgroundColor={colors.surface}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'house', selected: 'house.fill' }}
          md={{ default: 'home', selected: 'home_filled' }}
        />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="workouts">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'figure.strengthtraining.traditional', selected: 'figure.strengthtraining.traditional' }}
          md={{ default: 'fitness_center', selected: 'fitness_center' }}
        />
        <NativeTabs.Trigger.Label>Workouts</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="body">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'figure.mind.and.body', selected: 'figure.mind.and.body' }}
          md={{ default: 'accessibility_new', selected: 'accessibility_new' }}
        />
        <NativeTabs.Trigger.Label>Body</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="nutrition">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'fork.knife', selected: 'fork.knife' }}
          md={{ default: 'restaurant', selected: 'restaurant' }}
        />
        <NativeTabs.Trigger.Label>Nutrition</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="coach">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'bubble.left.and.bubble.right', selected: 'bubble.left.and.bubble.right.fill' }}
          md={{ default: 'forum', selected: 'forum' }}
        />
        <NativeTabs.Trigger.Label>AI Coach</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }}
          md={{ default: 'account_circle', selected: 'account_circle' }}
        />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

const destinations = [
  { href: '/', label: 'Home', icon: '⌂' },
  { href: '/workouts', label: 'Workouts', icon: '↗' },
  { href: '/body', label: 'Body', icon: '◎' },
  { href: '/nutrition', label: 'Nutrition', icon: '◌' },
  { href: '/coach', label: 'AI Coach', icon: '✳' },
] as const;

function WebNavigation({ wide }: { wide: boolean }) {
  const pathname = usePathname();

  return (
    <View style={[styles.webShell, wide && styles.webShellWide]}>
      <View style={[styles.webNavigation, wide && styles.webNavigationWide]}>
        <View style={[styles.brand, !wide && styles.brandCompact]}>
          <Text style={styles.brandName}>
            ARC<Text style={styles.brandAccent}>FORM</Text>
          </Text>
          {wide ? <Text style={styles.brandTagline}>Performance, logged.</Text> : null}
        </View>
        <View style={[styles.destinationList, !wide && styles.destinationListCompact]}>
          {destinations.map(({ href, label }) => {
            const selected = pathname === href || (href !== '/' && pathname.startsWith(href));
            return (
              <Link key={href} href={href} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityState={{ selected }}
                  style={({ hovered, pressed }) => [
                    styles.destination,
                    wide && styles.destinationWide,
                    selected && styles.destinationSelected,
                    hovered && styles.destinationHovered,
                    pressed && styles.destinationPressed,
                  ]}
                >
                  <Text style={[styles.destinationIcon, selected && styles.destinationIconSelected]}>
                    {destinations.find((item) => item.href === href)?.icon}
                  </Text>
                  <Text style={[styles.destinationLabel, selected && styles.destinationLabelSelected]}>
                    {label}
                  </Text>
                </Pressable>
              </Link>
            );
          })}
        </View>
        {wide ? (
          <Link href="/profile" asChild>
            <Pressable accessibilityRole="link" style={styles.profileLink}>
              <View style={styles.profileMark}>
                <Text style={styles.profileMarkText}>P</Text>
              </View>
              <View style={styles.profileCopy}>
                <Text style={styles.profileLabel}>Profile & settings</Text>
                <Text style={styles.profileMeta}>Local account</Text>
              </View>
              <Text style={styles.profileArrow}>↗</Text>
            </Pressable>
          </Link>
        ) : null}
      </View>
      <View style={styles.webContent}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webShell: {
    flex: 1,
    flexDirection: 'column-reverse',
    backgroundColor: colors.background,
  },
  webShellWide: {
    flexDirection: 'row',
  },
  webNavigation: {
    backgroundColor: colors.surface,
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.xs,
    paddingBottom: 8,
  },
  webNavigationWide: {
    flex: 1,
    width: 232,
    borderTopWidth: 0,
    borderRightColor: colors.line,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
  },
  brand: {
    gap: 5,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.sm,
  },
  brandCompact: {
    display: 'none',
  },
  brandName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
  brandAccent: {
    color: colors.accent,
  },
  profileLink: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 'auto',
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
  },
  profileMark: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentDim,
  },
  profileMarkText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  profileCopy: {
    flex: 1,
    gap: 3,
  },
  profileLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  profileMeta: {
    color: colors.subtle,
    fontSize: 10,
  },
  profileArrow: {
    color: colors.muted,
    fontSize: 14,
  },
  brandTagline: {
    color: colors.muted,
    fontSize: 13,
  },
  destinationList: {
    gap: spacing.xs,
  },
  destinationListCompact: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 2,
  },
  destination: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    paddingHorizontal: 2,
    gap: 1,
  },
  destinationWide: {
    flex: 0,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  destinationSelected: {
    backgroundColor: colors.accentDim,
  },
  destinationHovered: {
    backgroundColor: colors.raised,
  },
  destinationPressed: {
    opacity: 0.8,
  },
  destinationLabel: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  destinationIcon: {
    color: colors.subtle,
    fontSize: 18,
    textAlign: 'center',
  },
  destinationIconSelected: {
    color: colors.accent,
  },
  destinationLabelSelected: {
    color: colors.accent,
  },
  webContent: {
    flex: 1,
    minWidth: 0,
  },
});
