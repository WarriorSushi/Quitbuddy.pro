import React from 'react';
import { View, Text, Pressable, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, TYPE, SPACE, RADIUS, SHADOWS, ANIM, GRADIENTS } from '@/constants/design';
import { AnimatedNumber } from './AnimatedNumber';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  delay?: number;
  gradient?: boolean;
  gradientColors?: readonly [string, string, ...string[]];
  noPadding?: boolean;
}

export function GlassCard({
  children, style, onPress, delay = 0, gradient = false, gradientColors, noPadding = false,
}: GlassCardProps) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const inner = (
    <Animated.View
      entering={FadeInUp.delay(delay).duration(500).springify().damping(ANIM.spring.gentle.damping)}
      style={[
        {
          backgroundColor: COLORS.glass.medium,
          borderRadius: RADIUS.xl,
          borderWidth: 1,
          borderColor: COLORS.border.subtle,
          padding: noPadding ? 0 : SPACE.cardPadding,
          overflow: 'hidden',
          ...SHADOWS.md,
        },
        style,
      ]}
    >
      {gradient && (
        <LinearGradient
          colors={gradientColors || GRADIENTS.primarySoft}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: RADIUS.xl }}
        />
      )}
      {children}
    </Animated.View>
  );

  if (!onPress) return inner;

  return (
    <Pressable
      onPressIn={() => { scale.value = withSpring(ANIM.pressScale, ANIM.spring.snappy); }}
      onPressOut={() => { scale.value = withSpring(1, ANIM.spring.snappy); }}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
    >
      <Animated.View style={animStyle}>{inner}</Animated.View>
    </Pressable>
  );
}

interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  numericValue?: number;
  color?: string;
  delay?: number;
  onPress?: () => void;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}

export function StatCard({
  icon, label, value, numericValue, color = COLORS.primary,
  delay = 0, onPress, prefix, suffix, decimals,
}: StatCardProps) {
  const displayValue = numericValue !== undefined
    ? `${prefix || ''}${decimals ? numericValue.toFixed(decimals) : Math.round(numericValue)}${suffix || ''}`
    : value;

  return (
    <GlassCard
      onPress={onPress}
      delay={delay}
      style={{ flex: 1, minHeight: 114 }}
    >
      <Text
        style={{ fontSize: 28, marginBottom: SPACE.sm }}
        accessibilityElementsHidden
      >
        {icon}
      </Text>
      {numericValue !== undefined ? (
        <AnimatedNumber
          value={numericValue}
          prefix={prefix}
          suffix={suffix}
          decimals={decimals}
          duration={1000}
          style={{ ...TYPE.h3, ...TYPE.mono, color }}
        />
      ) : (
        <Text style={{ ...TYPE.h3, ...TYPE.mono, color }}>{value}</Text>
      )}
      <Text
        style={[TYPE.labelSM, { color: COLORS.text.tertiary, marginTop: SPACE.xs }]}
        accessibilityLabel={`${label}: ${displayValue}`}
      >
        {label}
      </Text>
    </GlassCard>
  );
}

interface SOSButtonProps {
  onPress: () => void;
}

export function SOSButton({ onPress }: SOSButtonProps) {
  const scale = useSharedValue(1);
  const glow = useSharedValue(0.8);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View entering={FadeInUp.delay(600).duration(500).springify()}>
      <Pressable
        onPressIn={() => { scale.value = withSpring(0.96, ANIM.spring.snappy); }}
        onPressOut={() => { scale.value = withSpring(1, ANIM.spring.snappy); }}
        onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); onPress(); }}
        accessibilityRole="button"
        accessibilityLabel="SOS — I have an urge. Get immediate AI support right now"
        accessibilityHint="Opens emergency chat support for dealing with urges"
      >
        <Animated.View style={animStyle}>
          <LinearGradient
            colors={GRADIENTS.dangerSoft}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: RADIUS.xl,
              padding: SPACE.cardPadding,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: SPACE.lg,
              ...SHADOWS.glowStrong(COLORS.danger),
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: 'rgba(255,255,255,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 26 }}>🆘</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[TYPE.h5, { color: COLORS.white }]}>
                SOS — I Have an Urge
              </Text>
              <Text style={[TYPE.caption, { color: 'rgba(255,255,255,0.75)', marginTop: 2 }]}>
                Get immediate AI support right now
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
