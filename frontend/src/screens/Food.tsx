import React, { useEffect, useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { Button, Card, HelperText, Text, TextInput } from 'react-native-paper';
import { Q } from '@nozbe/watermelondb';
import { format } from 'date-fns';
import { database } from '../database';
import Food from '../database/models/Food';
import { DeleteButton } from '../components/ui/DeleteButton';
import { useTheme, colors as themeColors } from '../context/ThemeContext';
import { groupByDay } from '../utils/dates';
import { LIMITS, parseNumber } from '../utils/validation';

export default function FoodScreen() {
  const { colors } = useTheme();
  const [entries, setEntries] = useState<Food[]>([]);
  const [description, setDescription] = useState('');
  const [calories, setCalories] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const subscription = database
      .get<Food>('food')
      .query(Q.sortBy('timestamp', Q.desc))
      .observe()
      .subscribe(setEntries);
    return () => subscription.unsubscribe();
  }, []);

  const sections = useMemo(() => groupByDay(entries), [entries]);

  const handleSubmit = async () => {
    const parsed = calories.trim() ? parseNumber(calories, LIMITS.calories) : undefined;
    if (parsed?.error) {
      setError(parsed.error);
      return;
    }

    setLoading(true);
    setError(undefined);
    try {
      await database.write(async () => {
        await database.get<Food>('food').create((record) => {
          record.timestamp = Date.now();
          record.description = description.trim();
          record.calories = parsed?.value;
          record.source = 'manual';
        });
      });
      setDescription('');
      setCalories('');
    } catch (e) {
      console.error('Error creating food entry:', e);
      setError('Could not save. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputColors = {
    outlineColor: colors.border,
    activeOutlineColor: themeColors.primary.main,
    textColor: colors.text,
  };

  return (
    <SectionList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      sections={sections}
      keyExtractor={(entry) => entry.id}
      ListHeaderComponent={
        <Card style={[styles.card, { backgroundColor: colors.card }]}>
          <Card.Content>
            <TextInput
              label="What did you eat?"
              value={description}
              onChangeText={setDescription}
              mode="outlined"
              style={styles.input}
              {...inputColors}
            />
            <TextInput
              label="Calories (optional)"
              value={calories}
              onChangeText={setCalories}
              keyboardType="numeric"
              mode="outlined"
              {...inputColors}
            />
            <HelperText type="error" visible={!!error}>
              {error}
            </HelperText>
            <Button
              mode="contained"
              onPress={handleSubmit}
              loading={loading}
              disabled={!description.trim() || loading}
            >
              Add Food
            </Button>
          </Card.Content>
        </Card>
      }
      ListEmptyComponent={
        <Text style={[styles.empty, { color: colors.textSecondary }]}>Nothing logged yet</Text>
      }
      renderSectionHeader={({ section }) => (
        <Text variant="titleSmall" style={[styles.dateHeader, { color: colors.text }]}>
          {format(section.date, 'EEEE, MMMM d, yyyy')}
        </Text>
      )}
      renderItem={({ item }) => (
        <View style={[styles.item, { backgroundColor: colors.card }]}>
          <View style={styles.itemText}>
            <Text variant="bodyLarge" style={{ color: colors.text }}>
              {item.description}
            </Text>
            <Text variant="bodySmall" style={{ color: colors.textSecondary }}>
              {item.calories ? `${item.calories.toLocaleString()} kcal • ` : ''}
              {format(item.timestamp, 'h:mm a')}
            </Text>
          </View>
          <DeleteButton table="food" id={item.id} label={item.description} />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  card: {
    borderRadius: 16,
    marginBottom: 8,
  },
  input: {
    marginBottom: 12,
  },
  empty: {
    textAlign: 'center',
    marginTop: 32,
  },
  dateHeader: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 8,
    marginBottom: 8,
  },
  itemText: {
    flex: 1,
  },
});
