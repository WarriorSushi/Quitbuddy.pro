import React from 'react';
import { View, Text } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '@/constants/design';
import { BADGES } from '@/constants';
import { Achievement } from '@/types';
import { SectionHeader } from './Layout';

interface BadgeGridProps {
  achievements: Achievement[];
  streakDays: number;
}

export function BadgeGrid({ achievements, streakDays }: BadgeGridProps) {
  const unlockedBadges = new Set(achievements.map(a => a.badge));
  const totalUnlocked = achievements.length;

  return (
    <Animated.View entering={FadeInUp.delay(200).duration(500)}>
      <SectionHeader
        title="🏆 Achievements"
        subtitle={`${totalUnlocked} of ${BADGES.length} unlocked`}
      />

      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}
        accessibilityRole="list"
        accessibilityLabel={`Achievements: ${totalUnlocked} of ${BADGES.length} unlocked`}
      >
        {BADGES.map((badge, index) => {
          const isUnlocked = unlockedBadges.has(badge.id);
          const progress = Math.min(1, streakDays / badge.requiredDays);
          const isAlmostDone = progress >= 0.8 && !isUnlocked;

          return (
            <Animated.View
              key={badge.id}
              entering={FadeInUp.delay(100 + index * 40).duration(400)}
              style={{ width: '47%' }}
              accessibilityRole="summary"
              accessibilityLabel={
                isUnlocked
                  ? `${badge.title}: ${badge.description}. Unlocked!`
                  : `${badge.title}: ${badge.description}. Progress: ${streakDays} of ${badge.requiredDays} days.`
              }
            >
              <View
                style={{
                  borderRadius: 18,
                  overflow: 'hidden',
                  borderWidth: isUnlocked ? 2 : 1,
                  borderColor: isUnlocked
                    ? 'rgba(255,184,0,0.4)'
                    : isAlmostDone
                    ? 'rgba(255,184,0,0.2)'
                    : COLORS.white10,
                  shadowColor: isUnlocked ? COLORS.secondary : 'transparent',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isUnlocked ? 0.2 : 0,
                  shadowRadius: 8,
                  elevation: isUnlocked ? 3 : 0,
                }}
              >
                <LinearGradient
                  colors={
                    isUnlocked
                      ? ['rgba(255,184,0,0.12)', 'rgba(255,184,0,0.04)']
                      : [COLORS.glassLight, COLORS.glassLight]
                  }
                  style={{ padding: 16, minHeight: 140 }}
                >
                  {/* Badge emoji */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    {isUnlocked ? (
                      <Animated.Text entering={ZoomIn.springify()} style={{ fontSize: 32 }}>
                        {badge.emoji}
                      </Animated.Text>
                    ) : (
                      <Text style={{ fontSize: 32, opacity: 0.4 }}>🔒</Text>
                    )}
                  </View>

                  {/* Title */}
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '800',
                      color: isUnlocked ? COLORS.secondary : COLORS.white50,
                      marginBottom: 3,
                      letterSpacing: -0.2,
                    }}
                    numberOfLines={1}
                  >
                    {badge.title}
                  </Text>

                  {/* Description */}
                  <Text
                    style={{
                      fontSize: 12,
                      color: isUnlocked ? COLORS.white70 : COLORS.white30,
                      lineHeight: 17,
                      marginBottom: 10,
                    }}
                    numberOfLines={2}
                  >
                    {badge.description}
                  </Text>

                  {/* Progress or status */}
                  {isUnlocked ? (
                    <View
                      style={{
                        backgroundColor: 'rgba(255,184,0,0.15)',
                        borderRadius: 8,
                        paddingVertical: 3,
                        paddingHorizontal: 8,
                        alignSelf: 'flex-start',
                      }}
                    >
                      <Text style={{ fontSize: 11, color: COLORS.secondary, fontWeight: '700' }}>
                        ✨ Unlocked
                      </Text>
                    </View>
                  ) : (
                    <View>
                      <View
                        style={{
                          height: 4,
                          backgroundColor: COLORS.white10,
                          borderRadius: 2,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            height: '100%',
                            width: `${progress * 100}%`,
                            backgroundColor: isAlmostDone ? COLORS.secondary : COLORS.white30,
                            borderRadius: 2,
                          }}
                        />
                      </View>
                      <Text
                        style={{
                          fontSize: 11,
                          color: isAlmostDone ? COLORS.secondary : COLORS.white30,
                          marginTop: 4,
                          fontWeight: '600',
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {streakDays}/{badge.requiredDays}d
                        {isAlmostDone && ' 🔥'}
                      </Text>
                    </View>
                  )}
                </LinearGradient>
              </View>
            </Animated.View>
          );
        })}
      </View>
    </Animated.View>
  );
}
