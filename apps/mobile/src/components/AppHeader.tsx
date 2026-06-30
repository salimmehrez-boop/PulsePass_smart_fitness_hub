import type { ReactNode } from 'react';
import type React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BG = '#031427';
const STROKE = '#1b2b3f';
const WHITE = '#d3e4fe';
const LIME = '#c3f400';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  onSearch?: () => void;
  rightAction?: ReactNode;
  rightIcon?: React.ComponentProps<typeof MaterialIcons>['name'];
}

export function AppHeader({ title = 'PULSEPASS', showBack, onBack, onSearch, rightAction, rightIcon }: AppHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.row}>
        {showBack ? (
          <TouchableOpacity style={styles.iconBtn} onPress={onBack} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Retour">
            <MaterialIcons name="arrow-back" size={24} color={WHITE} />
          </TouchableOpacity>
        ) : (
          <View style={styles.iconBtn} />
        )}

        <Text style={styles.title}>{title}</Text>

        <View style={styles.rightSlot}>
          {rightAction ?? (
            rightIcon ? (
              <TouchableOpacity style={styles.iconBtn} onPress={onSearch} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Action">
                <MaterialIcons name={rightIcon} size={24} color={WHITE} />
              </TouchableOpacity>
            ) : (
              <View style={styles.iconBtn} />
            )
          )}
        </View>
      </View>
      {/* Lime accent line */}
      <View style={styles.accentLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: BG,
    borderBottomWidth: 1,
    borderBottomColor: STROKE,
  },
  row: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: WHITE,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
    fontFamily: 'Montserrat',
  },
  rightSlot: {
    width: 40,
    alignItems: 'flex-end',
  },
  accentLine: {
    height: 1,
    backgroundColor: LIME,
    opacity: 0.25,
  },
});
