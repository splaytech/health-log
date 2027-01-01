import React from 'react';
import { StyleSheet } from 'react-native';
import { Card, Text } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useHealthSync } from '../context/HealthSyncContext';
import { useTheme, colors as themeColors } from '../context/ThemeContext';

// Offers automatic steps until Health Connect is connected
export function SyncBanner() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { status, enabled, ready } = useHealthSync();
  if (!ready || enabled || status === 'unavailable') return null;

  return (
    <Card
      style={[styles.card, { backgroundColor: colors.card }]}
      onPress={() => navigation.navigate('HealthSync')}
    >
      <Card.Content style={styles.content}>
        <MaterialCommunityIcons name="shoe-print" size={24} color={themeColors.accent.steps} />
        <Text variant="bodyMedium" style={[styles.text, { color: colors.text }]}>
          Count steps automatically
        </Text>
        <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    marginBottom: 16,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
    marginHorizontal: 12,
  },
});
