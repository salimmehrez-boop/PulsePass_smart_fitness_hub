import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { kineticTokens } from '@pulsepass/ui';

interface SelectableOptionProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function SelectableOption({ label, selected, onPress }: SelectableOptionProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.container, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && styles.selectedText]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: kineticTokens.colors['surface-container-low'],
    borderRadius: kineticTokens.radius.lg,
    padding: kineticTokens.spacing.md,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  selected: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderColor: kineticTokens.colors.primary,
  },
  text: {
    color: kineticTokens.colors['on-surface'],
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
  },
  selectedText: {
    color: kineticTokens.colors['on-primary'],
    fontWeight: '700',
  },
});
