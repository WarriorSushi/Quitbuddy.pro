import React, { useEffect, useMemo } from 'react';
import { View, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { COLORS, TYPE, SPACE, RADIUS, SHADOWS, ANIM, GRADIENTS } from '@/constants/design';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CONFETTI_COLORS = [
  COLORS.primary,
  COLORS.secondary,
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#FFEAA7',
  '#DDA0DD',
  '#FF69B4',
  '#00CED1',
];

interface ConfettiProps {
  active: boolean;
  onComplete?: () => void;
  count?: number;
  duration?: number;
}

interface Particle {
  id: number;
  x: number;
  color: string;
  size: number;
  rotation: number;
  shape: 'square' | 'circle' | 'strip';
}

function ConfettiPiece({
  particle,
  active,
  duration,
}: {
  particle: Particle;
  active: boolean;
  duration: number;
}) {
  const translateY = useSharedValue(-60);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0);

  useEffect(() => {
    if (active) {
      const delay = Math.random() * 400;
      const xDrift = (Math.random() - 0.5) * 200;

      opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
      scale.value = withDelay(delay, withSpring(1, { damping: 8, stiffness: 200 }));
      translateY.value = withDelay(
        delay,
        withTiming(SCREEN_HEIGHT + 100, {
          duration: duration + Math.random() * 1000,
          easing: Easing.in(Easing.quad),
        })
      );
      translateX.value = withDelay(
        delay,
        withTiming(xDrift, {
          duration: duration + Math.random() * 1000,
          easing: Easing.inOut(Easing.sin),
        })
      );
      rotate.value = withDelay(
        delay,
        withTiming(particle.rotation * 720, {
          duration: duration + Math.random() * 1000,
          easing: Easing.linear,
        })
      );

      // Fade out near the end
      opacity.value = withDelay(
        delay + duration * 0.7,
        withTiming(0, { duration: duration * 0.3 })
      );
    } else {
      opacity.value = 0;
      translateY.value = -60;
      scale.value = 0;
    }
  }, [active]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { rotate: `${rotate.value}deg` },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  const shapeStyle =
    particle.shape === 'circle'
      ? { borderRadius: particle.size / 2 }
      : particle.shape === 'strip'
      ? { width: particle.size * 0.3, height: particle.size, borderRadius: 2 }
      : { borderRadius: 2 };

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: particle.x,
          width: particle.size,
          height: particle.size,
          backgroundColor: particle.color,
          ...shapeStyle,
        },
        style,
      ]}
    />
  );
}

export function Confetti({ active, onComplete, count = 50, duration = 3000 }: ConfettiProps) {
  const particles: Particle[] = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * SCREEN_WIDTH,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        size: 6 + Math.random() * 8,
        rotation: (Math.random() - 0.5) * 2,
        shape: (['square', 'circle', 'strip'] as const)[Math.floor(Math.random() * 3)],
      })),
    [count]
  );

  useEffect(() => {
    if (active && onComplete) {
      const timer = setTimeout(onComplete, duration + 1000);
      return () => clearTimeout(timer);
    }
  }, [active]);

  if (!active) return null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        overflow: 'hidden',
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {particles.map((p) => (
        <ConfettiPiece key={p.id} particle={p} active={active} duration={duration} />
      ))}
    </View>
  );
}
