import React, { ReactNode, useEffect, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet } from 'react-native';
import { Modal, Portal, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';

interface FormModalProps {
  visible: boolean;
  onDismiss: () => void;
  title: string;
  children: ReactNode;
}

// A dialog that stays clear of the on-screen keyboard.
export function FormModal({ visible, onDismiss, title, children }: FormModalProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) =>
      setKeyboardHeight(e.endCoordinates.height)
    );
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        style={{ marginTop: insets.top, marginBottom: insets.bottom + keyboardHeight }}
        contentContainerStyle={[styles.modal, { backgroundColor: colors.surface }]}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text variant="titleLarge" style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
          {children}
        </ScrollView>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modal: {
    margin: 20,
    borderRadius: 20,
    flexShrink: 1,
  },
  content: {
    padding: 24,
  },
  title: {
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
});
