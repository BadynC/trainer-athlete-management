import { useMemo } from 'react';
import { Stack } from 'expo-router';
import { Platform } from 'react-native';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { AppDataProvider } from '../state/AppDataProvider';
import { initializeDatabase } from '../data/database';
import { createSQLiteStore } from '../data/sqlite-store';
import { browserDataStore } from '../data/web-store';
import { colors } from '../theme';

function AppRoutes() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="exercise-guide" options={{ presentation: 'modal' }} />
        <Stack.Screen name="workout-generator" options={{ presentation: 'modal' }} />
        <Stack.Screen name="workout-builder" options={{ presentation: 'modal' }} />
        <Stack.Screen name="session" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

function NativeRootLayout() {
  const db = useSQLiteContext();
  const store = useMemo(() => createSQLiteStore(db), [db]);
  return (
    <AppDataProvider store={store}>
      <AppRoutes />
    </AppDataProvider>
  );
}

export default function RootLayout() {
  if (Platform.OS === 'web') {
    return (
      <AppDataProvider store={browserDataStore}>
        <AppRoutes />
      </AppDataProvider>
    );
  }

  return (
    <SQLiteProvider databaseName="arcform.db" onInit={initializeDatabase}>
      <NativeRootLayout />
    </SQLiteProvider>
  );
}
