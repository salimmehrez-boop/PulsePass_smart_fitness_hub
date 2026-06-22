import type { PropsWithChildren } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { kineticTokens } from '../theme/tokens';

export interface CardProps {
  style?: ViewStyle;
  children: React.ReactNode;
}

export function Card({ children, style }: PropsWithChildren<CardProps>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: kineticTokens.radius.lg,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: kineticTokens.spacing.md,
  },
});
