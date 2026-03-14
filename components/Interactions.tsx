import React from 'react';
import { View, Text, Pressable, ViewStyle } from 'react-native';
import Animated, {
  FadeIn,
  FadeInUp,
  ZoomIn,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, TYPE, SPACE, RADIUS, ANIM } from '@/constants/design';

interface PressableScaleProps {
  children: React.ReactNode;
  onPress: () => void;
  scale?: number;
  haptic?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function PressableScale({
  children, onPress, scale = ANIM.pressScale, haptic = true, disabled = false, style,
}: PressableScaleProps) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));

  return (
    <Pressable
      onPressIn={() => { s.value = withSpring(scale, ANIM.spring.snappy); }}
      onPressOut={() => { s.value = withSpring(1, ANIM.spring.snappy); }}
      onPress={() => { if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      <Animated.View style={[style, a, { opacity: disabled ? 0.5 : 1 }]}>{children}</Animated.View>
    </Pressable>
  );
}

interface BadgeUnlockToastProps {
  emoji: string;
  title: string;
  visible: boolean;
  onDismiss: () => void;
}

export function BadgeUnlockToast({ emoji, title, visible, onDismiss }: BadgeUnlockToastProps) {
  if (!visible) return null;
  return (
    <Animated.View entering={ZoomIn.springify().damping(12)} style={{ position: 'absolute', top: 100, left: SPACE.pagePadding, right: SPACE.pagePadding, zIndex: 9998 }}>
      <Pressable onPress={onDismiss}>
        <View
          style={{
            backgroundColor: COLORS.secondaryMuted,
            borderRadius: RADIUS.xl,
            padding: SPACE.cardPadding,
            flexDirection: 'row',
            alignItems: 'center',
            gap: SPACE.lg,
            borderWidth: 2,
            borderColor: 'rgba(255,184,0,0.35)',
            shadowColor: COLORS.secondary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 16,
            elevation: 10,
          }}
        >
          <Animated.Text entering={ZoomIn.delay(200).springify()} style={{ fontSize: 40 }}>{emoji}</Animated.Text>
          <View style={{ flex: 1 }}>
            <Text style={[TYPE.overline, { color: COLORS.secondary, marginBottom: 2 }]}>🎉 ACHIEVEMENT UNLOCKED</Text>
            <Text style={[TYPE.h5, { color: COLORS.text.primary }]}>{title}</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

interface StepIndicatorProps {
  current: number;
  total: number;
  style?: ViewStyle;
}

export function StepIndicator({ current, total, style }: StepIndicatorProps) {
  return (
    <View
      style={[{ flexDirection: 'row', gap: SPACE.sm, alignItems: 'center' }, style]}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current} of ${total}`}
      accessibilityValue={{ min: 0, max: total, now: current }}
    >
      {Array.from({ length: total }, (_, i) => {
        const isActive = i < current;
        const isCurrent = i === current - 1;
        return (
          <Animated.View
            key={i}
            entering={FadeIn.delay(i * 100).duration(300)}
            style={{
              height: 4,
              flex: isCurrent ? 2 : 1,
              borderRadius: 2,
              backgroundColor: isActive ? COLORS.primary : COLORS.glass.light,
            }}
          />
        );
      })}
    </View>
  );
}
