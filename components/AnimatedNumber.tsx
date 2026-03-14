import React, { useEffect, useRef } from 'react';
import { Text, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';

const AnimatedText = Animated.createAnimatedComponent(Text);

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  style?: TextStyle;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  formatFn?: (n: number) => string;
}

/**
 * A number that animates from its previous value to the new value.
 * Uses a polling approach since animatedProps with text doesn't work
 * on all RN versions — we use a ref + setInterval trick.
 */
export function AnimatedNumber({
  value,
  duration = 800,
  style,
  prefix = '',
  suffix = '',
  decimals = 0,
  formatFn,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = React.useState(value);
  const animRef = useRef<ReturnType<typeof requestAnimationFrame> | null>(null);
  const startTime = useRef(0);
  const startValue = useRef(value);
  const targetValue = useRef(value);

  useEffect(() => {
    if (targetValue.current === value) return;

    startValue.current = displayValue;
    targetValue.current = value;
    startTime.current = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime.current;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue.current + (targetValue.current - startValue.current) * eased;

      setDisplayValue(current);

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      }
    };

    animRef.current = requestAnimationFrame(animate);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [value]);

  const formatted = formatFn
    ? formatFn(displayValue)
    : decimals > 0
    ? displayValue.toFixed(decimals)
    : Math.round(displayValue).toString();

  return (
    <Text
      style={style}
      accessibilityRole="text"
      accessibilityLabel={`${prefix}${formatFn ? formatFn(value) : decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString()}${suffix}`}
    >
      {prefix}{formatted}{suffix}
    </Text>
  );
}
