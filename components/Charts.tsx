import React, { useEffect, useState } from 'react';
import { View, Text, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  FadeIn,
  Easing,
} from 'react-native-reanimated';
import { COLORS, TYPE, SPACE, RADIUS, SHADOWS, ANIM, GRADIENTS } from '@/constants/design';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface MiniChartProps {
  data: number[];
  height?: number;
  color?: string;
  label?: string;
  formatValue?: (v: number) => string;
}

/**
 * A minimal animated bar chart for displaying trends.
 * No external chart library needed — pure View-based.
 */
export function MiniBarChart({
  data,
  height = 120,
  color = COLORS.primary,
  label,
  formatValue,
}: MiniChartProps) {
  const maxVal = Math.max(...data, 1);

  if (data.length === 0) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeIn.duration(500)}
      accessibilityRole="summary"
      accessibilityLabel={label ? `${label} chart with ${data.length} data points` : `Chart with ${data.length} data points`}
    >
      {label && (
        <Text style={{ fontSize: 13, color: COLORS.white50, marginBottom: 8, fontWeight: '600' }}>
          {label}
        </Text>
      )}
      <View
        style={{
          height,
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 4,
          paddingBottom: 20,
        }}
      >
        {data.map((val, i) => {
          const barHeight = Math.max(4, (val / maxVal) * (height - 20));
          return <AnimatedBar key={i} height={barHeight} color={color} index={i} value={val} formatValue={formatValue} />;
        })}
      </View>
    </Animated.View>
  );
}

function AnimatedBar({
  height: targetHeight,
  color,
  index,
  value,
  formatValue,
}: {
  height: number;
  color: string;
  index: number;
  value: number;
  formatValue?: (v: number) => string;
}) {
  const barHeight = useSharedValue(0);

  useEffect(() => {
    barHeight.value = withTiming(targetHeight, {
      duration: 600,
      easing: Easing.out(Easing.back(1.2)),
    });
  }, [targetHeight]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: barHeight.value,
  }));

  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Animated.View
        style={[
          {
            width: '100%',
            borderRadius: 4,
            backgroundColor: color,
            opacity: 0.8,
            minHeight: 4,
          },
          animatedStyle,
        ]}
      />
      {formatValue && (
        <Text
          style={{
            fontSize: 9,
            color: COLORS.white30,
            marginTop: 4,
            fontVariant: ['tabular-nums'],
          }}
          numberOfLines={1}
        >
          {formatValue(value)}
        </Text>
      )}
    </View>
  );
}

interface CircularProgressProps {
  progress: number; // 0-1
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  children?: React.ReactNode;
}

/**
 * Circular progress indicator rendered with border trick.
 * For production-quality ring indicator without SVG.
 */
export function CircularProgress({
  progress,
  size = 100,
  strokeWidth = 6,
  color = COLORS.primary,
  backgroundColor = COLORS.white10,
  children,
}: CircularProgressProps) {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const degrees = clampedProgress * 360;

  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityLabel={`Progress: ${Math.round(clampedProgress * 100)}%`}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clampedProgress * 100) }}
    >
      {/* Background ring */}
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: strokeWidth,
          borderColor: backgroundColor,
        }}
      />
      {/* Foreground ring (approximation using 4-quadrant clipping) */}
      {clampedProgress > 0 && (
        <View
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: color,
            borderTopColor: degrees > 90 ? color : 'transparent',
            borderRightColor: degrees > 180 ? color : 'transparent',
            borderBottomColor: degrees > 270 ? color : 'transparent',
            borderLeftColor: degrees > 0 ? color : 'transparent',
            transform: [{ rotate: '-90deg' }],
          }}
        />
      )}
      {children}
    </View>
  );
}
