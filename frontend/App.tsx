import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { UserPreferencesProvider, useUserPreferences } from './src/context/UserPreferencesContext';
import { HealthDataProvider } from './src/context/HealthDataContext';
import { HealthSyncProvider } from './src/context/HealthSyncContext';
import AppNavigator from './src/navigation/AppNavigator';
import { HealthOnboarding } from './src/screens/onboarding';

function AppContent() {
  const { paperTheme, colors, isDark } = useTheme();
  const { preferences, isLoading: prefsLoading } = useUserPreferences();

  if (prefsLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.text} />
      </View>
    );
  }

  return (
    <PaperProvider theme={paperTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {!preferences.healthOnboardingComplete ? (
        <HealthOnboarding />
      ) : (
        <AppNavigator />
      )}
    </PaperProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <UserPreferencesProvider>
          <HealthDataProvider>
            <HealthSyncProvider>
              <AppContent />
            </HealthSyncProvider>
          </HealthDataProvider>
        </UserPreferencesProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
