import React from 'react';
import { View, Text, Pressable, ViewStyle } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TYPE, SPACE, RADIUS, GRADIENTS } from '@/constants/design';

interface SplashLoaderProps {
  message?: string;
}

export function SplashLoader({ message = 'Loading your journey...' }: SplashLoaderProps) {
  return (
    <LinearGradient
      colors={[...GRADIENTS.pageBg]}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <Animated.View entering={ZoomIn.duration(600).springify()}>
        <View
          style={{
            width: 100,
            height: 100,
            borderRadius: 50,
            backgroundColor: COLORS.primarySubtle,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: 'rgba(0,255,135,0.2)',
          }}
        >
          <Text style={{ fontSize: 48 }}>🌱</Text>
        </View>
      </Animated.View>

      <Animated.Text
        entering={FadeIn.delay(300).duration(500)}
        style={[TYPE.h2, { color: COLORS.text.primary, marginTop: SPACE.xl }]}
      >
        QuitBuddy
      </Animated.Text>

      <Animated.Text
        entering={FadeIn.delay(600).duration(500)}
        style={[TYPE.bodySM, { color: COLORS.text.quaternary, marginTop: SPACE.sm }]}
      >
        {message}
      </Animated.Text>

      {/* Pulsing dots */}
      <Animated.View
        entering={FadeIn.delay(900).duration(400)}
        style={{ flexDirection: 'row', gap: 6, marginTop: SPACE['3xl'] }}
      >
        {[0, 1, 2].map((i) => (
          <PulsingDot key={i} delay={i * 200} />
        ))}
      </Animated.View>
    </LinearGradient>
  );
}

function PulsingDot({ delay }: { delay: number }) {
  return (
    <Animated.View
      entering={FadeIn.delay(delay).duration(400)}
      style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, opacity: 0.6 }}
    />
  );
}

interface BottomSheetHeaderProps {
  title: string;
  onClose: () => void;
  subtitle?: string;
}

export function BottomSheetHeader({ title, onClose, subtitle }: BottomSheetHeaderProps) {
  return (
    <View>
      {/* Drag handle */}
      <View style={{ alignItems: 'center', paddingTop: SPACE.md, paddingBottom: SPACE.lg }}>
        <View
          style={{
            width: 40,
            height: 4,
            borderRadius: 2,
            backgroundColor: COLORS.text.quaternary,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACE.xl }}>
        <View style={{ flex: 1 }}>
          <Text style={[TYPE.h3, { color: COLORS.text.primary }]}>{title}</Text>
          {subtitle && <Text style={[TYPE.bodySM, { color: COLORS.text.tertiary, marginTop: SPACE.xs }]}>{subtitle}</Text>}
        </View>
        <Pressable
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: COLORS.glass.light,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 16, color: COLORS.text.tertiary, fontWeight: '600' }}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  style?: ViewStyle;
}

export function SectionHeader({ title, subtitle, style }: SectionHeaderProps) {
  return (
    <View style={[{ marginBottom: SPACE.md }, style]}>
      <Text style={[TYPE.h5, { color: COLORS.text.primary }]}>{title}</Text>
      {subtitle && <Text style={[TYPE.caption, { color: COLORS.text.tertiary, marginTop: 2 }]}>{subtitle}</Text>}
    </View>
  );
}
