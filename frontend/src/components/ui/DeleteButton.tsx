import React from 'react';
import { Alert } from 'react-native';
import { IconButton } from 'react-native-paper';
import { database } from '../../database';
import { useTheme } from '../../context/ThemeContext';

interface DeleteButtonProps {
  table: string;
  id: string;
  label: string; // What is being deleted, shown in the confirmation
}

export function DeleteButton({ table, id, label }: DeleteButtonProps) {
  const { colors } = useTheme();

  const remove = async () => {
    try {
      await database.write(async () => {
        const record = await database.get(table).find(id);
        await record.destroyPermanently();
      });
    } catch (error) {
      console.error('Error deleting entry:', error);
      Alert.alert('Could not delete', 'Please try again.');
    }
  };

  return (
    <IconButton
      icon="trash-can-outline"
      size={20}
      iconColor={colors.textMuted}
      accessibilityLabel={`Delete ${label}`}
      onPress={() =>
        Alert.alert('Delete entry?', `${label} will be permanently deleted.`, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: remove },
        ])
      }
    />
  );
}
