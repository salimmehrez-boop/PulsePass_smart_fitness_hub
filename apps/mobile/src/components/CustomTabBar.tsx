import type { ComponentProps } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const PILL_BG = '#c3f400';   // primary-container
const PILL_TEXT = '#283500'; // on-primary
const INACTIVE = '#c4c9ac';  // on-surface-variant
const BAR_BG = '#1c1b1b';    // surface-container-low
const STROKE = '#333333';

type TabDef = {
  route: string;
  label: string;
  icon: ComponentProps<typeof MaterialIcons>['name'];
};

const TAB_DEFS: TabDef[] = [
  { route: 'index', label: 'Home', icon: 'home' },
  { route: 'explore', label: 'Explorer', icon: 'explore' },
  { route: 'badges', label: 'Pass', icon: 'qr-code' },
  { route: 'activities', label: 'Activités', icon: 'sports' },
  { route: 'community', label: 'Communauté', icon: 'group' },
  { route: 'profile', label: 'Profil', icon: 'person' },
];

export function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const def = TAB_DEFS.find(t => t.route === route.name) ?? TAB_DEFS[0];

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            style={styles.tab}
            onPress={onPress}
            activeOpacity={0.8}
          >
            <View style={focused ? styles.pill : styles.inactive}>
              <MaterialIcons
                name={def.icon}
                size={22}
                color={focused ? PILL_TEXT : INACTIVE}
              />
              <Text style={[styles.label, { color: focused ? PILL_TEXT : INACTIVE }]}>
                {def.label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: BAR_BG,
    borderTopWidth: 1,
    borderTopColor: STROKE,
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PILL_BG,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 2,
  },
  inactive: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
