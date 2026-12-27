import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, Text, List, Divider, Switch } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { useUserPreferences, HEALTH_GOALS } from '../context/UserPreferencesContext';

export default function Settings() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { preferences, updatePreferences, resetPreferences } = useUserPreferences();

  // Goal editing
  const [editingGoals, setEditingGoals] = useState(false);
  const [dailySteps, setDailySteps] = useState(preferences.activityGoals.dailySteps.toString());
  const [dailyActiveMinutes, setDailyActiveMinutes] = useState(preferences.activityGoals.dailyActiveMinutes.toString());
  const [dailyCalories, setDailyCalories] = useState(preferences.activityGoals.dailyCalories.toString());
  const [dailyWater, setDailyWater] = useState(preferences.activityGoals.dailyWaterMl.toString());

  useEffect(() => {
    setDailySteps(preferences.activityGoals.dailySteps.toString());
    setDailyActiveMinutes(preferences.activityGoals.dailyActiveMinutes.toString());
    setDailyCalories(preferences.activityGoals.dailyCalories.toString());
    setDailyWater(preferences.activityGoals.dailyWaterMl.toString());
  }, [preferences.activityGoals]);

  const saveActivityGoals = async () => {
    try {
      await updatePreferences({
        activityGoals: {
          dailySteps: parseInt(dailySteps, 10) || 6000,
          dailyActiveMinutes: parseInt(dailyActiveMinutes, 10) || 90,
          dailyCalories: parseInt(dailyCalories, 10) || 500,
          dailyWaterMl: parseInt(dailyWater, 10) || 2000,
        },
      });
      setEditingGoals(false);
    } catch (error) {
      console.error('Failed to save goals:', error);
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
    >
      {/* Appearance Section */}
      <List.Section>
        <List.Subheader style={{ color: colors.textSecondary }}>
          Appearance
        </List.Subheader>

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
          style={[styles.listItem, { backgroundColor: colors.card }]}
        />
      </List.Section>

      <Divider style={{ backgroundColor: colors.border }} />

      {/* Health Goals Section */}
      <List.Section>
        <List.Subheader style={{ color: colors.textSecondary }}>
          Health Goals
        </List.Subheader>

        <List.Item
          title="Focus Areas"
          description={selectedGoalLabels || 'No goals selected'}
          titleStyle={{ color: colors.text }}
          descriptionStyle={{ color: colors.textSecondary }}
          left={(props) => (
            <List.Icon {...props} icon="target" color={themeColors.accent.steps} />
          )}
          style={[styles.listItem, { backgroundColor: colors.card }]}
        />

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
              onPress={() => setEditingGoals(true)}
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
        <List.Subheader style={{ color: colors.textSecondary }}>
          Data
        </List.Subheader>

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
