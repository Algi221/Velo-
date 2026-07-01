import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { MaterialIcons, MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  withTiming,
  withSequence,
  withRepeat,
  interpolateColor,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useTrackingStore } from '@/store/trackingStore';

const TABS = [
  { name: 'index', label: 'Home', icon: 'home-variant', activeIcon: 'home' },
  { name: 'stats', label: 'Stats', icon: 'chart-bar', activeIcon: 'chart-bar' },
  { name: 'activity', label: 'Start', icon: 'plus', activeIcon: 'plus', isCenter: true },
  { name: 'achievement', label: 'Awards', icon: 'star-outline', activeIcon: 'star' },
  { name: 'profile', label: 'Profile', icon: 'account-outline', activeIcon: 'account' },
];

const ACTIVE_COLOR = '#FFFFFF';
const PRIMARY_ACCENT = '#007AFF'; // Velo Blue
const BAR_BG = '#0F0F0F';
const INACTIVE_COLOR = '#666666';

interface TabItemProps {
  tab: typeof TABS[0];
  isActive: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function TabItem({ tab, isActive, isGlobalTracking, onPress, onLongPress }: TabItemProps & { isGlobalTracking: boolean }) {
  const { width } = useWindowDimensions();
  const progress = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    progress.value = withSpring(isActive ? 1 : 0, {
      damping: 15,
      stiffness: 150,
    });
  }, [isActive]);

  useEffect(() => {
    if (!tab.isCenter) return;

    if (isGlobalTracking) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.2, { duration: 800 }),
          withTiming(1, { duration: 800 })
        ),
        -1,
        false
      );
    } else {
      pulse.value = 1;
    }
  }, [isGlobalTracking, tab.isCenter]);

  const animatedContainerStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(progress.value, [0, 1], [1, 1.1]) },
    ],
  }));

  const activeBackgroundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ['transparent', PRIMARY_ACCENT]
    ),
    opacity: interpolate(progress.value, [0, 1], [0, 1]),
    transform: [
      { scale: interpolate(progress.value, [0, 1], [0.5, 1]) },
    ],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: interpolate(pulse.value, [1, 1.2], [0.3, 0.1]),
  }));

  if (tab.isCenter) {
    return (
      <View className="items-center justify-center" style={{ width: width / 5 }}>
        <TouchableOpacity
          onPress={onPress}
          onLongPress={onLongPress}
          activeOpacity={0.8}
          style={styles.centerButtonContainer}
        >
          <Animated.View style={[styles.centerButtonGlow, pulseStyle]} />
          <View style={[styles.centerButton, isGlobalTracking && { borderColor: '#FF3B30' }]}>
            <MaterialCommunityIcons 
              name={(isGlobalTracking ? 'record-circle-outline' : tab.icon) as any} 
              size={32} 
              color="white" 
              style={{ transform: [{ rotate: '-45deg' }] }}
            />
          </View>
        </TouchableOpacity>
        <Text style={[styles.centerLabel, isGlobalTracking && { color: '#FF3B30' }]}>
          {isGlobalTracking ? 'LIVE' : tab.label}
        </Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
      className="flex-1 items-center justify-center h-full"
    >
      <Animated.View style={[animatedContainerStyle, styles.itemContainer]}>
        <Animated.View 
          style={[
            activeBackgroundStyle, 
            styles.activeBackground,
          ]} 
        />
        
        <MaterialCommunityIcons
          name={(isActive ? tab.activeIcon : tab.icon) as any}
          size={24}
          color={isActive ? ACTIVE_COLOR : INACTIVE_COLOR}
        />
      </Animated.View>
      
      <Text 
        style={[
          styles.label,
          { color: isActive ? PRIMARY_ACCENT : INACTIVE_COLOR, fontWeight: isActive ? '900' : '500' }
        ]}
      >
        {tab.label}
      </Text>
    </TouchableOpacity>
  );
}

export default function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const isGlobalTracking = useTrackingStore((state) => state.isActive);
  const bottomPadding = Math.max(insets.bottom, 12);

  return (
    <View style={[styles.mainWrapper, { paddingBottom: bottomPadding }]}>
      <View style={styles.container}>
        {state.routes.map((route, index) => {
          const tab = TABS[index];
          if (!tab) return null;

          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItem
              key={route.key}
              tab={tab}
              isActive={isFocused}
              isGlobalTracking={isGlobalTracking}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    backgroundColor: 'transparent',
  },
  container: {
    flexDirection: 'row',
    backgroundColor: BAR_BG,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
      },
      android: {
        elevation: 15,
      },
    }),
  },
  itemContainer: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  activeBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 16,
    zIndex: -1,
  },
  label: {
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  centerButtonContainer: {
    top: -30,
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerButton: {
    width: 60,
    height: 60,
    borderRadius: 22,
    backgroundColor: PRIMARY_ACCENT,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: BAR_BG,
    transform: [{ rotate: '45deg' }], // Diamond shape like in some premium designs
  },
  centerButtonGlow: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: PRIMARY_ACCENT,
    opacity: 0.3,
    transform: [{ scale: 1.1 }],
    // No blur support in standard RN View, but opacity helps
  },
  centerLabel: {
    position: 'absolute',
    bottom: 12,
    fontSize: 9,
    fontWeight: '900',
    color: PRIMARY_ACCENT,
    textTransform: 'uppercase',
    letterSpacing: 1,
  }
});

