import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  FadeInUp,
  FadeIn,
  Easing,
} from 'react-native-reanimated';
import { COLORS } from '@/constants/design';
import { Button } from '@/components/Button';

export default function WelcomeScreen() {
  const logoScale = useSharedValue(0.6);
  const logoOpacity = useSharedValue(0);
  const ringScale1 = useSharedValue(0.5);
  const ringOpacity1 = useSharedValue(0);
  const ringScale2 = useSharedValue(0.3);
  const ringOpacity2 = useSharedValue(0);
  const particleY = useSharedValue(0);

  useEffect(() => {
    // Logo entrance
    logoOpacity.value = withDelay(200, withTiming(1, { duration: 800 }));
    logoScale.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 100 }));

    // Inner ring pulse
    ringScale1.value = withDelay(600, withRepeat(
      withSequence(
        withTiming(1, { duration: 2500, easing: Easing.out(Easing.ease) }),
        withTiming(1.4, { duration: 2500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    ));
    ringOpacity1.value = withDelay(600, withRepeat(
      withSequence(
        withTiming(0.5, { duration: 2500 }),
        withTiming(0.1, { duration: 2500 })
      ),
      -1,
      true
    ));

    // Outer ring pulse (offset)
    ringScale2.value = withDelay(1200, withRepeat(
      withSequence(
        withTiming(1.2, { duration: 3000, easing: Easing.out(Easing.ease) }),
        withTiming(1.7, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    ));
    ringOpacity2.value = withDelay(1200, withRepeat(
      withSequence(
        withTiming(0.3, { duration: 3000 }),
        withTiming(0.05, { duration: 3000 })
      ),
      -1,
      true
    ));

    // Floating particles
    particleY.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(8, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale1.value }],
    opacity: ringOpacity1.value,
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale2.value }],
    opacity: ringOpacity2.value,
  }));

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: particleY.value }],
  }));

  return (
    <LinearGradient
      colors={[COLORS.dark900, '#0D1B2A', '#0A1628']}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1, paddingHorizontal: 28 }}>
        {/* Spacer */}
        <View style={{ flex: 1 }} />

        {/* Logo area */}
        <View style={{ alignItems: 'center', marginBottom: 52 }}>
          {/* Outer ring */}
          <Animated.View
            style={[
              ring2Style,
              {
                position: 'absolute',
                width: 200,
                height: 200,
                borderRadius: 100,
                borderWidth: 1,
                borderColor: COLORS.primary,
              },
            ]}
          />
          {/* Inner ring */}
          <Animated.View
            style={[
              ring1Style,
              {
                position: 'absolute',
                width: 160,
                height: 160,
                borderRadius: 80,
                borderWidth: 1.5,
                borderColor: COLORS.primary,
              },
            ]}
          />

          <Animated.View style={[logoStyle, floatStyle]}>
            <View
              style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                backgroundColor: 'rgba(0,255,135,0.12)',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2.5,
                borderColor: 'rgba(0,255,135,0.25)',
                shadowColor: COLORS.primary,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.2,
                shadowRadius: 30,
                elevation: 8,
              }}
            >
              <Text style={{ fontSize: 56 }}>🌱</Text>
            </View>
          </Animated.View>
        </View>

        {/* Title */}
        <Animated.View entering={FadeInUp.delay(400).duration(700).springify()}>
          <Text
            style={{
              fontSize: 42,
              fontWeight: '900',
              color: COLORS.white,
              textAlign: 'center',
              letterSpacing: -1,
              marginBottom: 12,
            }}
            accessibilityRole="header"
          >
            QuitBuddy
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(600).duration(700).springify()}>
          <Text
            accessibilityRole="text"
            style={{
              fontSize: 18,
              color: COLORS.white70,
              textAlign: 'center',
              lineHeight: 28,
              marginBottom: 8,
              fontWeight: '500',
              letterSpacing: -0.2,
            }}
          >
            Your AI-powered accountability partner{'\n'}for breaking free from any habit
          </Text>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(800).duration(600)}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 20,
              marginBottom: 52,
              marginTop: 4,
            }}
          >
            {['Track', 'Reflect', 'Overcome'].map((word, i) => (
              <Animated.View
                key={word}
                entering={FadeInUp.delay(900 + i * 100).duration(400)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: COLORS.primary,
                    opacity: 0.8,
                  }}
                />
                <Text
                  style={{
                    fontSize: 14,
                    color: COLORS.primary,
                    fontWeight: '700',
                    letterSpacing: 0.5,
                  }}
                >
                  {word}
                </Text>
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        {/* CTA */}
        <Animated.View entering={FadeInUp.delay(1000).duration(600).springify()} style={{ gap: 12 }}>
          <Button
            title="Start Your Journey"
            onPress={() => router.push('/onboarding/habit')}
            variant="primary"
            size="lg"
            icon="🚀"
            hapticStyle="heavy"
          />
          <Button
            title="I already have an account"
            onPress={() => router.push('/auth')}
            variant="ghost"
            size="md"
          />
        </Animated.View>

        {/* Bottom text */}
        <Animated.View entering={FadeIn.delay(1400).duration(800)}>
          <Text
            style={{
              fontSize: 13,
              color: COLORS.white30,
              textAlign: 'center',
              marginTop: 24,
              lineHeight: 20,
            }}
          >
            No sign-up required to start.{'\n'}Your data stays on your device.
          </Text>
        </Animated.View>

        <View style={{ flex: 0.5 }} />
      </SafeAreaView>
    </LinearGradient>
  );
}
