import React, { useEffect } from 'react';
import { View, ViewStyle, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { COLORS, SPACE, RADIUS } from '@/constants/design';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface SkeletonProps {
  width?: number | string;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

/**
 * Shimmer skeleton loader with animated gradient sweep.
 * The gradient translates from left-to-right across the element.
 */
export function Skeleton({ width, height, borderRadius = RADIUS.md, style }: SkeletonProps) {
  const shimmerX = useSharedValue(-1);

  useEffect(() => {
    shimmerX.value = withRepeat(
      withTiming(2, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
      -1,
      false
    );
  }, []);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(shimmerX.value, [-1, 2], [-SCREEN_WIDTH, SCREEN_WIDTH]) }],
  }));

  return (
    <View
      style={[
        {
          width: width as number,
          height,
          borderRadius,
          backgroundColor: COLORS.glass.light,
          overflow: 'hidden',
        },
        style,
      ]}
      accessibilityRole="none"
      accessibilityLabel="Loading"
    >
      <Animated.View
        style={[
          shimmerStyle,
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: SCREEN_WIDTH,
          },
        ]}
      >
        <LinearGradient
          colors={[
            'transparent',
            'rgba(255,255,255,0.06)',
            'rgba(255,255,255,0.12)',
            'rgba(255,255,255,0.06)',
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </View>
  );
}

/** Full-page skeleton for the Home screen */
export function HomeSkeleton() {
  return (
    <View
      style={{ flex: 1, backgroundColor: COLORS.dark900, paddingHorizontal: SPACE.pagePadding, paddingTop: 60 }}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading home screen"
    >
      {/* Greeting */}
      <Skeleton width={160} height={16} style={{ marginBottom: 8 }} />
      <Skeleton width={240} height={24} style={{ marginBottom: 36 }} />

      {/* Streak circle */}
      <View style={{ alignItems: 'center', marginBottom: 28 }}>
        <Skeleton width={224} height={224} borderRadius={112} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 20 }}>
          <Skeleton width={60} height={52} borderRadius={RADIUS.md} />
          <Skeleton width={60} height={52} borderRadius={RADIUS.md} />
          <Skeleton width={60} height={52} borderRadius={RADIUS.md} />
        </View>
      </View>

      {/* Stats */}
      <View style={{ flexDirection: 'row', gap: SPACE.md, marginBottom: SPACE.lg }}>
        <Skeleton height={110} borderRadius={RADIUS.xl} style={{ flex: 1 }} />
        <Skeleton height={110} borderRadius={RADIUS.xl} style={{ flex: 1 }} />
      </View>

      {/* SOS */}
      <Skeleton height={76} borderRadius={RADIUS.xl} style={{ marginBottom: SPACE.lg }} />

      {/* Chat card */}
      <Skeleton height={82} borderRadius={RADIUS.xl} style={{ marginBottom: SPACE.lg }} />

      {/* Motivation */}
      <Skeleton height={110} borderRadius={RADIUS.xl} />
    </View>
  );
}

/** Skeleton for chat messages */
export function ChatSkeleton() {
  return (
    <View
      style={{ flex: 1, backgroundColor: COLORS.dark900, padding: SPACE.lg, gap: SPACE.lg }}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading chat messages"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <View
          key={i}
          style={{
            alignSelf: i % 2 === 0 ? 'flex-start' : 'flex-end',
            maxWidth: '80%',
          }}
        >
          <Skeleton
            width={i % 2 === 0 ? 220 + Math.random() * 60 : 150 + Math.random() * 40}
            height={i % 2 === 0 ? 50 + Math.random() * 20 : 36 + Math.random() * 12}
            borderRadius={RADIUS.xl}
          />
        </View>
      ))}
    </View>
  );
}

/** Progress page skeleton */
export function ProgressSkeleton() {
  return (
    <View
      style={{ flex: 1, backgroundColor: COLORS.dark900, paddingHorizontal: SPACE.pagePadding, paddingTop: 60 }}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading progress screen"
    >
      <Skeleton width={180} height={28} style={{ marginBottom: SPACE['2xl'] }} />
      <Skeleton height={52} borderRadius={RADIUS.lg} style={{ marginBottom: SPACE.sectionGap }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.md }}>
        {[0, 1, 2, 3].map(i => (
          <View key={i} style={{ width: '47%' }}>
            <Skeleton height={100} borderRadius={RADIUS.xl} />
          </View>
        ))}
      </View>
    </View>
  );
}
