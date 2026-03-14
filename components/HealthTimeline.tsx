import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import Animated, { FadeInUp, FadeInRight } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TYPE, SPACE, RADIUS, SHADOWS, ANIM, GRADIENTS } from '@/constants/design';
import { HealthMilestone } from '@/types';
import { SectionHeader } from './Layout';

interface HealthTimelineProps {
  milestones: HealthMilestone[];
  totalHours: number;
}

export function HealthTimeline({ milestones, totalHours }: HealthTimelineProps) {
  if (!milestones.length) return null;

  // Find next uncompleted milestone
  const nextIndex = milestones.findIndex(m => totalHours < m.hours);

  return (
    <Animated.View entering={FadeInUp.delay(400).duration(500)}>
      <SectionHeader
        title="🏥 Health Recovery"
        subtitle={
          nextIndex >= 0
            ? `Next: ${milestones[nextIndex].title} (${formatTimeRemaining(milestones[nextIndex].hours - totalHours)})`
            : 'All milestones achieved! 🎉'
        }
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingRight: 20 }}
        decelerationRate="fast"
        snapToInterval={212} // card width + gap
        accessibilityRole="list"
        accessibilityLabel="Health recovery milestones"
      >
        {milestones.map((milestone, index) => {
          const isCompleted = totalHours >= milestone.hours;
          const isNext = index === nextIndex;
          const progress = Math.min(1, totalHours / milestone.hours);

          return (
            <Animated.View
              key={index}
              entering={FadeInRight.delay(100 + index * 60).duration(400)}
              accessibilityRole="summary"
              accessibilityLabel={
                isCompleted
                  ? `${milestone.title}: ${milestone.description}. Completed.`
                  : isNext
                  ? `${milestone.title}: ${milestone.description}. Up next — ${formatTimeRemaining(milestone.hours - totalHours)} remaining.`
                  : `${milestone.title}: ${milestone.description}. Locked — ${Math.round(progress * 100)}% progress.`
              }
            >
              <View
                style={{
                  width: 200,
                  borderRadius: 18,
                  overflow: 'hidden',
                  borderWidth: isNext ? 2 : 1,
                  borderColor: isCompleted
                    ? 'rgba(0,255,135,0.25)'
                    : isNext
                    ? 'rgba(255,184,0,0.4)'
                    : COLORS.white10,
                  shadowColor: isNext ? COLORS.secondary : 'transparent',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isNext ? 0.2 : 0,
                  shadowRadius: 8,
                  elevation: isNext ? 4 : 0,
                }}
              >
                {/* Gradient background */}
                <LinearGradient
                  colors={
                    isCompleted
                      ? ['rgba(0,255,135,0.1)', 'rgba(0,255,135,0.03)']
                      : isNext
                      ? ['rgba(255,184,0,0.1)', 'rgba(255,184,0,0.03)']
                      : [COLORS.glassLight, COLORS.glassLight]
                  }
                  style={{ padding: 16 }}
                >
                  {/* Progress bar at top */}
                  <View
                    style={{
                      height: 3,
                      backgroundColor: COLORS.white10,
                      borderRadius: 2,
                      marginBottom: 14,
                      overflow: 'hidden',
                    }}
                  >
                    <Animated.View
                      style={{
                        height: '100%',
                        width: `${progress * 100}%`,
                        backgroundColor: isCompleted ? COLORS.primary : COLORS.secondary,
                        borderRadius: 2,
                      }}
                    />
                  </View>

                  {/* Status + Time */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Text style={{ fontSize: 18 }}>
                      {isCompleted ? '✅' : isNext ? '⏳' : '🔒'}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: isCompleted ? COLORS.primary : isNext ? COLORS.secondary : COLORS.white30,
                        textTransform: 'uppercase',
                        letterSpacing: 1,
                      }}
                    >
                      {formatTimeLabel(milestone.hours)}
                    </Text>
                  </View>

                  {/* Title */}
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '800',
                      color: isCompleted ? COLORS.primary : isNext ? COLORS.secondary : COLORS.white50,
                      marginBottom: 6,
                      letterSpacing: -0.2,
                    }}
                    numberOfLines={2}
                  >
                    {milestone.title}
                  </Text>

                  {/* Description */}
                  <Text
                    style={{
                      fontSize: 13,
                      color: isCompleted ? COLORS.white70 : COLORS.white30,
                      lineHeight: 19,
                    }}
                    numberOfLines={3}
                  >
                    {milestone.description}
                  </Text>

                  {/* Next milestone indicator */}
                  {isNext && (
                    <View
                      style={{
                        marginTop: 10,
                        backgroundColor: 'rgba(255,184,0,0.12)',
                        borderRadius: 8,
                        paddingVertical: 4,
                        paddingHorizontal: 8,
                        alignSelf: 'flex-start',
                      }}
                    >
                      <Text style={{ fontSize: 11, color: COLORS.secondary, fontWeight: '700' }}>
                        ⚡ UP NEXT
                      </Text>
                    </View>
                  )}
                </LinearGradient>
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

function formatTimeLabel(hours: number): string {
  if (hours < 24) return `After ${hours}h`;
  if (hours < 168) return `After ${Math.round(hours / 24)}d`;
  if (hours < 720) return `After ${Math.round(hours / 168)}w`;
  if (hours < 8760) return `After ${Math.round(hours / 720)}mo`;
  return `After ${Math.round(hours / 8760)}yr`;
}

function formatTimeRemaining(hours: number): string {
  if (hours <= 0) return 'now';
  if (hours < 1) return `${Math.round(hours * 60)}min`;
  if (hours < 24) return `${Math.round(hours)}h`;
  if (hours < 168) return `${Math.round(hours / 24)}d`;
  if (hours < 720) return `${Math.round(hours / 168)}w`;
  return `${Math.round(hours / 720)}mo`;
}
