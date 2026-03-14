import React from 'react';
import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { COLORS } from '@/constants';
import { Button } from '@/components/Button';

export default function NotFoundScreen() {
  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
        <Animated.View entering={FadeIn.duration(600)} style={{ alignItems: 'center' }}>
          <View
            style={{
              width: 100,
              height: 100,
              borderRadius: 50,
              backgroundColor: 'rgba(255,184,0,0.12)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 28,
              borderWidth: 2,
              borderColor: 'rgba(255,184,0,0.25)',
            }}
          >
            <Text style={{ fontSize: 48 }}>🔍</Text>
          </View>

          <Text
            style={{
              fontSize: 28,
              fontWeight: '900',
              color: COLORS.white,
              textAlign: 'center',
              marginBottom: 8,
              letterSpacing: -0.5,
            }}
          >
            Page Not Found
          </Text>

          <Text
            style={{
              fontSize: 15,
              color: COLORS.white50,
              textAlign: 'center',
              lineHeight: 22,
              marginBottom: 32,
              maxWidth: 280,
            }}
          >
            This page doesn't exist. Let's get you back on track — your journey awaits!
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(300).duration(500)} style={{ width: '100%', gap: 12 }}>
          <Button
            title="Go Home"
            onPress={() => router.replace('/')}
            variant="primary"
            size="lg"
            icon="🏠"
          />
          <Button
            title="Go Back"
            onPress={() => router.back()}
            variant="ghost"
            size="md"
          />
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}
