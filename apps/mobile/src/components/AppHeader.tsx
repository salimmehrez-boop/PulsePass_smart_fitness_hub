import type { ReactNode } from 'react';
import type React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BG = '#031427';
const STROKE = '#1b2b3f';
const WHITE = '#d3e4fe';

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
          <TouchableOpacity style={styles.iconBtn} onPress={onBack} activeOpacity={0.7}>
            <MaterialIcons name="arrow-back" size={24} color={WHITE} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <MaterialIcons name="menu" size={24} color={WHITE} />
          </TouchableOpacity>
        )}

        <Text style={styles.title}>{title}</Text>

        <View style={styles.rightSlot}>
          {rightAction ?? (
            <TouchableOpacity style={styles.iconBtn} onPress={onSearch} activeOpacity={0.7}>
              <MaterialIcons name={rightIcon ?? 'search'} size={24} color={WHITE} />
            </TouchableOpacity>
          )}
        </View>
      </View>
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
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  rightSlot: {
    width: 40,
    alignItems: 'flex-end',
  },
});
