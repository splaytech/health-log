import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { HelperText, TextInput, Button, Text, List, Divider, Switch } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useUserPreferences, HEALTH_GOALS } from '../context/UserPreferencesContext';
import { useHealthSync } from '../context/HealthSyncContext';
import { database } from '../database';
import { EXPORT_FILE_NAME, exportData } from '../export/exportData';
import { LIMITS, parseNumber } from '../utils/validation';

export default function Settings() {
  const navigation = useNavigation<any>();
  const { colors, isDark, toggleTheme } = useTheme();
  const { preferences, updatePreferences, resetPreferences } = useUserPreferences();

  const { status, enabled: syncing } = useHealthSync();

  // Goal editing
  const [editingGoals, setEditingGoals] = useState(false);
  const [goalError, setGoalError] = useState<string>();
  const [dailySteps, setDailySteps] = useState(preferences.activityGoals.dailySteps.toString());
  const [dailyActiveMinutes, setDailyActiveMinutes] = useState(preferences.activityGoals.dailyActiveMinutes.toString());
  const [dailyCalories, setDailyCalories] = useState(preferences.activityGoals.dailyCalories.toString());
  const [dailyWater, setDailyWater] = useState(preferences.activityGoals.dailyWaterMl.toString());

  const startEditingGoals = () => {
    const goals = preferences.activityGoals;
    setDailySteps(goals.dailySteps.toString());
    setDailyActiveMinutes(goals.dailyActiveMinutes.toString());
    setDailyCalories(goals.dailyCalories.toString());
    setDailyWater(goals.dailyWaterMl.toString());
    setGoalError(undefined);
    setEditingGoals(true);
  };

  const saveActivityGoals = async () => {
    const steps = parseNumber(dailySteps, LIMITS.steps);
    const minutes = parseNumber(dailyActiveMinutes, LIMITS.activeMinutes);
    const calories = parseNumber(dailyCalories, LIMITS.calories);
    const water = parseNumber(dailyWater, LIMITS.waterMl);
    if (
      steps.error !== undefined ||
      minutes.error !== undefined ||
      calories.error !== undefined ||
      water.error !== undefined
    ) {
      setGoalError(steps.error ?? minutes.error ?? calories.error ?? water.error);
      return;
    }

    try {
      await updatePreferences({
        activityGoals: {
          dailySteps: steps.value,
          dailyActiveMinutes: minutes.value,
          dailyCalories: calories.value,
          dailyWaterMl: water.value,
        },
      });
      setEditingGoals(false);
    } catch (error) {
      console.error('Failed to save goals:', error);
      setGoalError('Could not save. Please try again.');
    }
  };

  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      if (await exportData(database)) {
        Alert.alert(
          'Data exported',
          'Your entries and settings were saved. The file is not locked, so anyone who can open it can read your health data.'
        );
      }
    } catch (error) {
      console.error('Export failed:', error);
      Alert.alert('Could not export', 'The export did not finish. Try again, or choose another location.');
    } finally {
      setExporting(false);
    }
  };

  const handleResetPreferences = () => {
    Alert.alert(
      'Reset Preferences',
      'This will reset all your preferences and goals to default values. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetPreferences();
          },
        },
      ]
    );
  };

  const selectedGoalLabels = preferences.healthGoals
    .map((goalId) => HEALTH_GOALS.find((g) => g.id === goalId)?.label)
    .filter(Boolean)
    .join(', ');

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Appearance Section */}
      <List.Section>
        <List.Subheader style={{ color: colors.textSecondary }}>
          Appearance
        </List.Subheader>

        <View style={[styles.listItem, { backgroundColor: colors.card }]}>
          <List.Item
            title="Dark Mode"
            description={isDark ? 'Dark theme active' : 'Light theme active'}
            titleStyle={{ color: colors.text }}
            descriptionStyle={{ color: colors.textSecondary }}
            left={(props) => (
              <List.Icon
                {...props}
                icon={isDark ? 'weather-night' : 'white-balance-sunny'}
                color={themeColors.primary.main}
              />
            )}
            right={() => (
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                color={themeColors.primary.main}
              />
            )}
          />
        </View>
      </List.Section>

      <Divider style={{ backgroundColor: colors.border }} />

      {/* Health Connect */}
      <List.Section>
        <List.Subheader style={{ color: colors.textSecondary }}>Automatic Tracking</List.Subheader>
        <View style={[styles.listItem, { backgroundColor: colors.card }]}>
          <List.Item
            title="Health Connect"
            description={
              status === 'unavailable'
                ? 'Not supported on this phone'
                : syncing
                  ? 'Connected'
                  : 'Count steps and copy readings'
            }
            titleStyle={{ color: colors.text }}
            descriptionStyle={{ color: colors.textSecondary }}
            left={(props) => (
              <List.Icon {...props} icon="shoe-print" color={themeColors.accent.steps} />
            )}
            right={() => (
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
            )}
            onPress={() => navigation.navigate('HealthSync')}
          />
        </View>
      </List.Section>

      <Divider style={{ backgroundColor: colors.border }} />

      {/* Health Goals Section */}
      <List.Section>
        <List.Subheader style={{ color: colors.textSecondary }}>
          Health Goals
        </List.Subheader>

        <View style={[styles.listItem, { backgroundColor: colors.card }]}>
          <List.Item
            title="Focus Areas"
            description={selectedGoalLabels || 'No goals selected'}
            titleStyle={{ color: colors.text }}
            descriptionStyle={{ color: colors.textSecondary }}
            left={(props) => (
              <List.Icon {...props} icon="target" color={themeColors.accent.steps} />
            )}
          />
        </View>

        {editingGoals ? (
          <View style={[styles.goalsEdit, { backgroundColor: colors.card }]}>
            <TextInput
              label="Daily Steps Goal"
              value={dailySteps}
              onChangeText={setDailySteps}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={themeColors.primary.main}
              textColor={colors.text}
            />
            <TextInput
              label="Daily Active Minutes"
              value={dailyActiveMinutes}
              onChangeText={setDailyActiveMinutes}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={themeColors.primary.main}
              textColor={colors.text}
            />
            <TextInput
              label="Daily Calories (kcal)"
              value={dailyCalories}
              onChangeText={setDailyCalories}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={themeColors.primary.main}
              textColor={colors.text}
            />
            <TextInput
              label="Daily Water (ml)"
              value={dailyWater}
              onChangeText={setDailyWater}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
              outlineColor={colors.border}
              activeOutlineColor={themeColors.primary.main}
              textColor={colors.text}
            />
            {!!goalError && <HelperText type="error">{goalError}</HelperText>}
            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={() => setEditingGoals(false)}
                style={styles.buttonHalf}
                textColor={colors.text}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={saveActivityGoals}
                style={styles.buttonHalf}
                buttonColor={themeColors.primary.main}
              >
                Save
              </Button>
            </View>
          </View>
        ) : (
          <View style={[styles.goalsDisplay, { backgroundColor: colors.card }]}>
            <View style={styles.goalRow}>
              <MaterialCommunityIcons name="shoe-print" size={20} color={themeColors.accent.steps} />
              <Text style={{ color: colors.text, marginLeft: 12 }}>
                {preferences.activityGoals.dailySteps.toLocaleString()} steps
              </Text>
            </View>
            <View style={styles.goalRow}>
              <MaterialCommunityIcons name="timer-outline" size={20} color={themeColors.accent.activity} />
              <Text style={{ color: colors.text, marginLeft: 12 }}>
                {preferences.activityGoals.dailyActiveMinutes} min active
              </Text>
            </View>
            <View style={styles.goalRow}>
              <MaterialCommunityIcons name="fire" size={20} color={themeColors.accent.calories} />
              <Text style={{ color: colors.text, marginLeft: 12 }}>
                {preferences.activityGoals.dailyCalories} kcal
              </Text>
            </View>
            <View style={styles.goalRow}>
              <MaterialCommunityIcons name="water" size={20} color={themeColors.accent.water} />
              <Text style={{ color: colors.text, marginLeft: 12 }}>
                {(preferences.activityGoals.dailyWaterMl / 1000).toFixed(1)}L water
              </Text>
            </View>
            <Button
              mode="outlined"
              onPress={startEditingGoals}
              style={styles.editGoalsButton}
              textColor={themeColors.primary.main}
            >
              Edit Goals
            </Button>
          </View>
        )}
      </List.Section>

      <Divider style={{ backgroundColor: colors.border }} />

      {/* Danger Zone */}
      <List.Section>
        <List.Subheader style={{ color: colors.textSecondary }}>About</List.Subheader>
        <View style={[styles.listItem, { backgroundColor: colors.card }]}>
          <List.Item
            title="Privacy & Safety"
            description="Privacy policy and medical disclaimer"
            titleStyle={{ color: colors.text }}
            descriptionStyle={{ color: colors.textSecondary }}
            right={() => (
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
            )}
            onPress={() => navigation.navigate('About')}
          />
        </View>
      </List.Section>

      <Divider style={{ backgroundColor: colors.divider }} />

      <List.Section>
        <List.Subheader style={{ color: colors.textSecondary }}>
          Data
        </List.Subheader>

        <View style={[styles.listItem, { backgroundColor: colors.card }]}>
          <List.Item
            title="Export Data"
            description={`Save a copy of everything as ${EXPORT_FILE_NAME}, a zip of JSON files. You choose where. It cannot be loaded back into the app yet.`}
            descriptionNumberOfLines={5}
            titleStyle={{ color: colors.text }}
            descriptionStyle={{ color: colors.textSecondary }}
            left={(props) => (
              <List.Icon {...props} icon="export-variant" color={themeColors.primary.main} />
            )}
            disabled={exporting}
            onPress={handleExport}
          />
        </View>

        <Button
          mode="outlined"
          onPress={handleResetPreferences}
          style={styles.button}
          textColor={themeColors.status.error}
        >
          Reset All Preferences
        </Button>
      </List.Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  listItem: {
    borderRadius: 12,
    marginBottom: 8,
  },
  input: {
    marginBottom: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  buttonHalf: {
    flex: 1,
  },
  button: {
    marginTop: 16,
  },
  goalsEdit: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  goalsDisplay: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  editGoalsButton: {
    marginTop: 8,
  },
});
