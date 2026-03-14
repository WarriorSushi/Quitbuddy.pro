import React from 'react';
import { View, Text, Pressable, ActivityIndicator, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  fullWidth?: boolean;
  style?: ViewStyle;
  hapticStyle?: 'light' | 'medium' | 'heavy';
  accessibilityHint?: string;
}

const sizeMap = {
  sm: { paddingV: 11, paddingH: 18, fontSize: 14, radius: 14, iconSize: 14 },
  md: { paddingV: 16, paddingH: 24, fontSize: 16, radius: 16, iconSize: 16 },
  lg: { paddingV: 18, paddingH: 32, fontSize: 17, radius: 18, iconSize: 17 },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth = true,
  style,
  hapticStyle = 'medium',
  accessibilityHint,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const scale = useSharedValue(1);
  const s = sizeMap[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: isDisabled ? 0.5 : 1,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 350 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 350 });
  };

  const handlePress = () => {
    if (isDisabled) return; // Extra guard against double-clicks
    const hapticMap = {
      light: Haptics.ImpactFeedbackStyle.Light,
      medium: Haptics.ImpactFeedbackStyle.Medium,
      heavy: Haptics.ImpactFeedbackStyle.Heavy,
    };
    Haptics.impactAsync(hapticMap[hapticStyle]);
    onPress();
  };

  const getGradient = (): [string, string] => {
    switch (variant) {
      case 'primary': return [COLORS.primary, COLORS.primaryDim];
      case 'secondary': return [COLORS.secondary, COLORS.secondaryDim];
      case 'danger': return [COLORS.danger, COLORS.dangerDim];
      default: return ['transparent', 'transparent'];
    }
  };

  const getTextColor = (): string => {
    switch (variant) {
      case 'primary':
      case 'secondary': return COLORS.dark900;
      case 'danger': return COLORS.white;
      case 'ghost': return COLORS.white;
      case 'outline': return COLORS.primary;
      default: return COLORS.white;
    }
  };

  const renderInner = () => (
    <>
      {loading ? (
        <ActivityIndicator color={getTextColor()} size={s.fontSize} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
          {icon && <Text style={{ fontSize: s.iconSize }} accessibilityElementsHidden>{icon}</Text>}
          <Text
            style={{
              fontSize: s.fontSize,
              fontWeight: '800',
              color: getTextColor(),
              letterSpacing: -0.2,
            }}
          >
            {title}
          </Text>
        </View>
      )}
    </>
  );

  const accessibilityProps = {
    accessibilityRole: 'button' as const,
    accessibilityLabel: loading ? `${title}, loading` : title,
    accessibilityState: { disabled: isDisabled, busy: loading },
    accessibilityHint,
  };

  if (variant === 'ghost' || variant === 'outline') {
    return (
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={isDisabled}
        {...accessibilityProps}
      >
        <Animated.View
          style={[
            animatedStyle,
            {
              paddingVertical: s.paddingV,
              paddingHorizontal: s.paddingH,
              borderRadius: s.radius,
              borderWidth: variant === 'outline' ? 2 : 0,
              borderColor: variant === 'outline' ? COLORS.primary : 'transparent',
              width: fullWidth ? '100%' : undefined,
              alignItems: 'center',
            },
            style,
          ]}
        >
          {renderInner()}
        </Animated.View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      disabled={isDisabled}
      {...accessibilityProps}
    >
      <Animated.View style={[animatedStyle, { width: fullWidth ? '100%' : undefined }, style]}>
        <LinearGradient
          colors={getGradient()}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingVertical: s.paddingV,
            paddingHorizontal: s.paddingH,
            borderRadius: s.radius,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: variant === 'danger' ? COLORS.danger : COLORS.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.25,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          {renderInner()}
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}
