import type { FC } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { kineticTokens } from '../theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  const isDisabled = disabled || loading;

  const backgroundColors: Record<ButtonVariant, string> = {
    primary: kineticTokens.colors.primary,
    secondary: 'transparent',
    ghost: 'transparent',
  };

  const borderColors: Record<ButtonVariant, string> = {
    primary: 'transparent',
    secondary: kineticTokens.colors.primary,
    ghost: 'transparent',
  };

  const textColors: Record<ButtonVariant, string> = {
    primary: kineticTokens.colors['on-primary'],
    secondary: kineticTokens.colors.primary,
    ghost: kineticTokens.colors['on-surface'],
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.95}
      style={[
        styles.base,
        {
          backgroundColor: backgroundColors[variant],
          borderColor: borderColors[variant],
          opacity: isDisabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColors[variant]} />
      ) : (
        <Text style={[styles.text, { color: textColors[variant] }, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingVertical: kineticTokens.spacing.md,
    paddingHorizontal: kineticTokens.spacing.lg,
    borderRadius: kineticTokens.radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  text: {
    fontFamily: kineticTokens.typography.label.fontFamily,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
