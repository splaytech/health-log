import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors as themeColors } from '../../context/ThemeContext';

interface AddButtonProps {
  label: string; // Read out by screen readers
  onPress: () => void;
}

// The small + on a card that logs a new entry
export function AddButton({ label, onPress }: AddButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.button}
    >
      <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: themeColors.primary.main,
  },
});
