import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { MEDICAL_DISCLAIMER, PRIVACY_SECTIONS, PRIVACY_UPDATED } from '../content/privacy';

const SECTIONS = [{ title: 'Not medical advice', body: MEDICAL_DISCLAIMER }, ...PRIVACY_SECTIONS];

export default function About() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      {SECTIONS.map(({ title, body }) => (
        <React.Fragment key={title}>
          <Text variant="titleMedium" style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
          <Text variant="bodyMedium" style={{ color: colors.textSecondary }}>
            {body}
          </Text>
        </React.Fragment>
      ))}
      <Text variant="bodySmall" style={[styles.title, { color: colors.textMuted }]}>
        Privacy policy last updated {PRIVACY_UPDATED}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
  },
  title: {
    marginTop: 16,
    marginBottom: 4,
  },
});
