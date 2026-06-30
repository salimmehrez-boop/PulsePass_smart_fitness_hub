import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { kineticTokens } from '@pulsepass/ui';

const LIME = '#c3f400';
const ON_VARIANT = '#8a95a8';

interface SelectableOptionProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  description?: string;
}

export function SelectableOption({ label, selected, onPress, description }: SelectableOptionProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.container, selected && styles.selected]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <View style={styles.content}>
        <Text style={[styles.text, selected && styles.selectedText]}>{label}</Text>
        {description ? (
          <Text style={[styles.description, selected && styles.selectedDescription]}>
            {description}
          </Text>
        ) : null}
      </View>
      {selected ? (
        <MaterialIcons name="check-circle" size={20} color={LIME} />
      ) : (
        <MaterialIcons name="chevron-right" size={20} color={ON_VARIANT} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: kineticTokens.colors['surface-container-low'],
    borderRadius: kineticTokens.radius.lg,
    paddingHorizontal: kineticTokens.spacing.md,
    paddingVertical: kineticTokens.spacing.md,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selected: {
    backgroundColor: '#1a2400',
    borderColor: LIME,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  text: {
    color: kineticTokens.colors['on-surface'],
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
    fontWeight: '500',
  },
  selectedText: {
    color: LIME,
    fontWeight: '700',
  },
  description: {
    color: ON_VARIANT,
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: 12,
    lineHeight: 16,
  },
  selectedDescription: {
    color: '#8ab000',
  },
});
