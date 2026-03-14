import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/design';
import { MOTIVATIONAL_QUOTES } from '@/constants';
import { getDailyQuoteIndex } from '@/lib/utils';

interface MotivationCardProps {
  streakDays?: number;
}

export function MotivationCard({ streakDays }: MotivationCardProps) {
  const quoteIndex = getDailyQuoteIndex() % MOTIVATIONAL_QUOTES.length;
  const quote = MOTIVATIONAL_QUOTES[quoteIndex];

  // Dynamic greeting based on streak
  const getMotivationLabel = () => {
    if (!streakDays || streakDays === 0) return '💚 Start Strong';
    if (streakDays < 3) return '💚 Keep Pushing';
    if (streakDays < 7) return '💚 You\'re On Fire';
    if (streakDays < 30) return '💚 Unstoppable';
    if (streakDays < 90) return '💚 Legend in the Making';
    return '💚 Living Free';
  };

  return (
    <Animated.View
      entering={FadeInUp.delay(500).duration(500).springify()}
      accessibilityRole="text"
      accessibilityLabel={`Daily motivation: ${quote}`}
    >
      <LinearGradient
        colors={['rgba(0,255,135,0.08)', 'rgba(0,255,135,0.02)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 20,
          padding: 20,
          borderWidth: 1,
          borderColor: 'rgba(0,255,135,0.12)',
        }}
      >
        {/* Accent dot */}
        <View
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: COLORS.primary,
            opacity: 0.5,
          }}
        />

        <Text
          style={{
            fontSize: 12,
            color: COLORS.primary,
            marginBottom: 10,
            fontWeight: '800',
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}
        >
          {getMotivationLabel()}
        </Text>

        <Text
          style={{
            fontSize: 17,
            color: COLORS.white,
            fontStyle: 'italic',
            lineHeight: 26,
            fontWeight: '500',
            letterSpacing: -0.2,
          }}
        >
          "{quote}"
        </Text>

        <View
          style={{
            marginTop: 12,
            height: 2,
            width: 40,
            backgroundColor: 'rgba(0,255,135,0.2)',
            borderRadius: 1,
          }}
        />
      </LinearGradient>
    </Animated.View>
  );
}
