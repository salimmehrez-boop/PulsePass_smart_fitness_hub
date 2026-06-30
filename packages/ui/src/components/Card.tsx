import type { PropsWithChildren } from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { kineticTokens } from '../theme/tokens';

export interface CardProps {
  style?: ViewStyle;
  children: React.ReactNode;
  onPress?: () => void;
  glow?: boolean;
}

export function Card({ children, style, onPress, glow }: PropsWithChildren<CardProps>) {
  const cardStyle = [
    styles.card,
    glow && styles.glow,
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity
        style={cardStyle}
        onPress={onPress}
        activeOpacity={0.8}
        accessibilityRole="button"
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: kineticTokens.radius.lg,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: kineticTokens.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  glow: {
    borderColor: kineticTokens.colors.primary + '40',
    shadowColor: kineticTokens.colors.primary,
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
});
