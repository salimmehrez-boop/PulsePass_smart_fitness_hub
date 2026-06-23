import type { FC } from 'react';
import { Text, StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import { kineticTokens } from '../theme/tokens';

export type TypographyVariant = 'display' | 'headline' | 'title' | 'body' | 'label' | 'caption';

export interface TypographyProps {
  variant?: TypographyVariant;
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
  color?: string;
  numberOfLines?: number;
  onPress?: () => void;
}

export const Typography: FC<TypographyProps> = ({
  variant = 'body',
  children,
  style,
  color,
  numberOfLines,
  onPress,
}) => {
  return (
    <Text
      style={[styles.base, styles[variant], color ? { color } : null, style]}
      numberOfLines={numberOfLines}
      onPress={onPress}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    color: kineticTokens.colors['on-surface'],
  },
  display: {
    fontFamily: kineticTokens.typography.display.fontFamily,
    fontSize: kineticTokens.typography.display.fontSize,
    fontWeight: kineticTokens.typography.display.fontWeight,
    lineHeight: kineticTokens.typography.display.lineHeight,
  },
  headline: {
    fontFamily: kineticTokens.typography.headline.fontFamily,
    fontSize: kineticTokens.typography.headline.fontSize,
    fontWeight: kineticTokens.typography.headline.fontWeight,
    lineHeight: kineticTokens.typography.headline.lineHeight,
  },
  title: {
    fontFamily: kineticTokens.typography.title.fontFamily,
    fontSize: kineticTokens.typography.title.fontSize,
    fontWeight: kineticTokens.typography.title.fontWeight,
    lineHeight: kineticTokens.typography.title.lineHeight,
  },
  body: {
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
    fontWeight: kineticTokens.typography.body.fontWeight,
    lineHeight: kineticTokens.typography.body.lineHeight,
  },
  label: {
    fontFamily: kineticTokens.typography.label.fontFamily,
    fontSize: kineticTokens.typography.label.fontSize,
    fontWeight: kineticTokens.typography.label.fontWeight,
    letterSpacing: kineticTokens.typography.label.letterSpacing,
    textTransform: 'uppercase',
  },
  caption: {
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 18,
    color: kineticTokens.colors['on-surface-variant'],
  },
});
