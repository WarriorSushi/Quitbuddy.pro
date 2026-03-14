import React, { useEffect, useState, useRef } from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  withSpring,
  Easing,
  FadeIn,
  FadeInDown,
  interpolate,
} from 'react-native-reanimated';
import { COLORS, TYPE, SPACE, RADIUS, SHADOWS, ANIM } from '@/constants/design';
import { calculateStreak } from '@/lib/utils';

interface StreakCounterProps {
  quitDate: string;
  compact?: boolean;
}

export function StreakCounter({ quitDate, compact = false }: StreakCounterProps) {
  const [streak, setStreak] = useState(calculateStreak(quitDate));
  const prevDays = useRef(streak.days);

  // --- Animations ---
  const breathe = useSharedValue(0);        // 0→1 breathing cycle
  const ringRotation = useSharedValue(0);    // slow spin
  const dayScale = useSharedValue(1);        // bounce on day change
  const ring2Opacity = useSharedValue(0);    // outer ring fade
  const ring3Scale = useSharedValue(0.8);    // outermost ring

  useEffect(() => {
    const interval = setInterval(() => {
      const s = calculateStreak(quitDate);
      if (s.days !== prevDays.current) {
        prevDays.current = s.days;
        dayScale.value = withSequence(
          withTiming(1.18, { duration: 180, easing: Easing.out(Easing.back(2)) }),
          withSpring(1, ANIM.spring.bouncy)
        );
      }
      setStreak(s);
    }, 1000);
    return () => clearInterval(interval);
  }, [quitDate]);

  useEffect(() => {
    // Breathing pulse: 0 → 1 → 0 → 1 ...
    breathe.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
      -1, true
    );
    // Slow ring rotation
    ringRotation.value = withRepeat(
      withTiming(360, { duration: 90000, easing: Easing.linear }),
      -1, false
    );
    // Outer ring pulse
    ring2Opacity.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.1, { duration: 2500, easing: Easing.inOut(Easing.ease) })
      ), -1, true
    );
    ring3Scale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 3500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.9, { duration: 3500, easing: Easing.inOut(Easing.ease) })
      ), -1, true
    );
  }, []);

  const breatheStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(breathe.value, [0, 1], [1, 1.025]) }],
  }));

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ringRotation.value}deg` }],
  }));

  const ring2Style = useAnimatedStyle(() => ({
    opacity: ring2Opacity.value,
    transform: [{ scale: ring3Scale.value }],
  }));

  const dayBounce = useAnimatedStyle(() => ({
    transform: [{ scale: dayScale.value }],
  }));

  if (compact) {
    return (
      <View style={{ alignItems: 'center' }}>
        <Text style={[TYPE.displayMD, TYPE.mono, { color: COLORS.primary }]}>
          {streak.days}
        </Text>
        <Text style={[TYPE.labelMD, { color: COLORS.text.secondary }]}>
          days free
        </Text>
      </View>
    );
  }

  const pad = (n: number) => n.toString().padStart(2, '0');

  return (
    <Animated.View
      entering={FadeIn.duration(1000)}
      style={{ alignItems: 'center', paddingVertical: SPACE['3xl'] }}
      accessibilityRole="timer"
      accessibilityLabel={`${streak.days} days free. ${streak.hours} hours, ${streak.minutes} minutes, ${streak.seconds} seconds.`}
    >
      {/* Ambient glow */}
      <View
        style={{
          position: 'absolute',
          top: 10,
          width: 300,
          height: 300,
          borderRadius: 150,
          backgroundColor: COLORS.primary,
          opacity: 0.04,
        }}
      />

      {/* Outermost breathing ring */}
      <Animated.View
        style={[ring2Style, {
          position: 'absolute',
          top: 6,
          width: 280,
          height: 280,
          borderRadius: 140,
          borderWidth: 1,
          borderColor: COLORS.primary,
        }]}
      />

      {/* Rotating dashed ring */}
      <Animated.View
        style={[rotateStyle, {
          position: 'absolute',
          top: 20,
          width: 256,
          height: 256,
          borderRadius: 128,
          borderWidth: 1,
          borderColor: 'rgba(0,255,135,0.1)',
          borderStyle: 'dashed',
        }]}
      />

      {/* Main breathing circle */}
      <Animated.View style={breatheStyle}>
        <LinearGradient
          colors={['rgba(0,255,135,0.1)', 'rgba(0,255,135,0.03)', 'transparent']}
          style={{ borderRadius: RADIUS.full, padding: 6, alignItems: 'center' }}
        >
          <View
            style={{
              backgroundColor: COLORS.primarySubtle,
              borderRadius: RADIUS.full,
              borderWidth: 2.5,
              borderColor: 'rgba(0,255,135,0.2)',
              width: 224,
              height: 224,
              alignItems: 'center',
              justifyContent: 'center',
              ...SHADOWS.glow(COLORS.primary),
            }}
          >
            {/* Inner accent ring */}
            <View
              style={{
                position: 'absolute',
                width: 196,
                height: 196,
                borderRadius: 98,
                borderWidth: 1,
                borderColor: 'rgba(0,255,135,0.06)',
              }}
            />

            {/* Day count */}
            <Animated.View style={dayBounce}>
              <Text
                style={[
                  TYPE.displayXL,
                  TYPE.mono,
                  {
                    color: COLORS.primary,
                    textShadowColor: COLORS.primaryGlow,
                    textShadowOffset: { width: 0, height: 0 },
                    textShadowRadius: 24,
                  },
                ]}
              >
                {streak.days}
              </Text>
            </Animated.View>

            <Text
              style={[
                TYPE.labelMD,
                {
                  color: COLORS.text.secondary,
                  letterSpacing: 3,
                  textTransform: 'uppercase',
                  marginTop: -8,
                },
              ]}
            >
              {streak.days === 1 ? 'day' : 'days'} free
            </Text>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Sub-counter: HRS : MIN : SEC */}
      <Animated.View
        entering={FadeInDown.delay(500).duration(600)}
        style={{ flexDirection: 'row', marginTop: SPACE.xl, gap: 6, alignItems: 'center' }}
      >
        <TimeChip value={pad(streak.hours)} label="HRS" delay={600} />
        <Separator />
        <TimeChip value={pad(streak.minutes)} label="MIN" delay={700} />
        <Separator />
        <TimeChip value={pad(streak.seconds)} label="SEC" delay={800} />
      </Animated.View>
    </Animated.View>
  );
}

function TimeChip({ value, label, delay }: { value: string; label: string; delay: number }) {
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(400).springify()}
      style={{
        alignItems: 'center',
        backgroundColor: COLORS.glass.light,
        borderRadius: RADIUS.md,
        paddingVertical: SPACE.sm,
        paddingHorizontal: SPACE.lg,
        borderWidth: 1,
        borderColor: COLORS.border.subtle,
        minWidth: 64,
      }}
    >
      <Text style={[TYPE.h3, TYPE.mono, { color: COLORS.text.primary }]}>
        {value}
      </Text>
      <Text style={[TYPE.overline, { color: COLORS.text.quaternary, fontSize: 9, marginTop: 2 }]}>
        {label}
      </Text>
    </Animated.View>
  );
}

function Separator() {
  return (
    <Text style={{ fontSize: 20, fontWeight: '300', color: COLORS.text.quaternary, marginBottom: 14 }}>
      :
    </Text>
  );
}
