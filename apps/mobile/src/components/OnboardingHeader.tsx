import { View, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

interface OnboardingHeaderProps {
  step: number;
  totalSteps: number;
  title: string;
  subtitle?: string;
  icon: ComponentProps<typeof MaterialIcons>['name'];
}

export function OnboardingHeader({ step, totalSteps, title, subtitle, icon }: OnboardingHeaderProps) {
  return (
    <View style={styles.container}>
      {/* Step label */}
      <View style={styles.stepRow}>
        <Text style={styles.stepLabel}>ÉTAPE {step} / {totalSteps}</Text>
        <Text style={styles.stepLabel} accessibilityLabel={`${Math.round((step / totalSteps) * 100)}% complété`}>
          {Math.round((step / totalSteps) * 100)}%
        </Text>
      </View>

      {/* Segmented progress bar */}
      <View style={styles.progressRow} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: totalSteps, now: step }}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.segment,
              i < step ? styles.segmentDone : i === step ? styles.segmentActive : styles.segmentEmpty,
            ]}
          />
        ))}
      </View>

      {/* Icon + title */}
      <View style={styles.titleRow}>
        <View style={styles.iconWrap}>
          <MaterialIcons name={icon} size={22} color={ON_PRIMARY} />
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepLabel: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '700',
    color: ON_VARIANT,
    letterSpacing: 1.5,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  segmentDone: {
    backgroundColor: LIME,
  },
  segmentActive: {
    backgroundColor: LIME,
    opacity: 0.5,
  },
  segmentEmpty: {
    backgroundColor: SURFACE_HIGH,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: LIME,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  titleBlock: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontFamily: 'Montserrat',
    fontSize: 22,
    fontWeight: '800',
    color: ON_SURFACE,
    lineHeight: 28,
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: ON_VARIANT,
    lineHeight: 18,
  },
});
