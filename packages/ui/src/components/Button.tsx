import type { FC, ReactNode } from 'react';
import {
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { kineticTokens } from '../theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
}) => {
  const isDisabled = disabled || loading;

  const backgroundColors: Record<ButtonVariant, string> = {
    primary: kineticTokens.colors.primary,
    secondary: 'transparent',
    ghost: 'transparent',
    danger: 'transparent',
  };

  const borderColors: Record<ButtonVariant, string> = {
    primary: 'transparent',
    secondary: kineticTokens.colors.primary,
    ghost: 'transparent',
    danger: kineticTokens.colors.error,
  };

  const textColors: Record<ButtonVariant, string> = {
    primary: kineticTokens.colors['on-primary'],
    secondary: kineticTokens.colors.primary,
    ghost: kineticTokens.colors['on-surface'],
    danger: kineticTokens.colors.error,
  };

  const sizePadding: Record<ButtonSize, { v: number; h: number; minH: number }> = {
    sm: { v: 8, h: 14, minH: 36 },
    md: { v: 14, h: 24, minH: 48 },
    lg: { v: 18, h: 32, minH: 56 },
  };

  const textSizes: Record<ButtonSize, number> = { sm: 12, md: 14, lg: 16 };

  const { v, h, minH } = sizePadding[size];
  const color = textColors[variant];

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      style={[
        styles.base,
        {
          backgroundColor: backgroundColors[variant],
          borderColor: borderColors[variant],
          paddingVertical: v,
          paddingHorizontal: h,
          minHeight: minH,
          opacity: isDisabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} size="small" />
      ) : (
        <View style={styles.inner}>
          {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
          <Text style={[styles.text, { color, fontSize: textSizes[size] }, textStyle]}>
            {title}
          </Text>
          {rightIcon ? <View style={styles.iconSlot}>{rightIcon}</View> : null}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: kineticTokens.radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: kineticTokens.typography.label.fontFamily,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
