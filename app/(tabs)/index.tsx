import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, HABITS, BADGES } from '@/constants';
import { useApp } from '@/contexts/AppContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useToast } from '@/components/Toast';
import { StreakCounter } from '@/components/StreakCounter';
import { StatCard, SOSButton, GlassCard } from '@/components/Cards';
import { HealthTimeline } from '@/components/HealthTimeline';
import { MotivationCard } from '@/components/MotivationCard';
import { NetworkBanner } from '@/components/EmptyState';
import { HomeSkeleton } from '@/components/Skeleton';
import { Confetti } from '@/components/Confetti';
import { BadgeUnlockToast } from '@/components/Interactions';
import { formatMoney, getGreeting, calculateStreak } from '@/lib/utils';
import { SectionErrorBoundary } from '@/components/ErrorBoundary';
import { logger } from '@/lib/logger';

const log = logger('HomeScreen');

export default function HomeScreen() {
  const {
    profile,
    streakDays,
    moneySaved,
    checkAndUnlockAchievements,
    checkins,
    achievements,
    isLoading,
  } = useApp();
  const { isConnected } = useNetworkStatus();
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [unlockedBadge, setUnlockedBadge] = useState<{ emoji: string; title: string } | null>(null);
  const [initialLoadDone, setInitialLoadDone] = useState(false);

  // Mark initial load complete after first profile load
  useEffect(() => {
    if (profile && !initialLoadDone) {
      setInitialLoadDone(true);
    }
  }, [profile, initialLoadDone]);

  // Check achievements when streak changes
  useEffect(() => {
    if (!profile || !initialLoadDone) return;
    const checkBadges = async () => {
      try {
        const newBadges = await checkAndUnlockAchievements();
        if (newBadges.length > 0) {
          const badgeDef = BADGES.find(b => b.id === newBadges[0].badge);
          if (badgeDef) {
            setUnlockedBadge({ emoji: badgeDef.emoji, title: badgeDef.title });
            setShowConfetti(true);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

            setTimeout(() => {
              setUnlockedBadge(null);
            }, 5000);
          }
        }
      } catch (err) {
        log.error('Failed to check achievements', err);
      }
    };
    checkBadges();
  }, [streakDays, initialLoadDone]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    setRefreshing(false);
    toast.success('Refreshed', 'Your data is up to date');
  }, [toast]);

  // Show skeleton while loading
  if (isLoading || !profile) {
    return <HomeSkeleton />;
  }

  const habitOption = HABITS.find(h => h.value === profile.habit);
  const streak = calculateStreak(profile.quit_date);
  const totalUrgesResisted = checkins.reduce((sum, c) => sum + (c.urges_resisted || 0), 0);

  const handleSOS = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    router.push('/chat?sos=true');
  };

  const handleChat = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/chat');
  };

  // Dynamic subtitle based on streak
  const getSubtitle = () => {
    if (streakDays === 0) return "Your journey begins now 🌅";
    if (streakDays === 1) return "One day down. You've got this! 💪";
    if (streakDays < 7) return `${streakDays} days of freedom 🔥`;
    if (streakDays < 30) return `${streakDays} days — unstoppable! ⚡`;
    if (streakDays < 90) return `${streakDays} days — you're a warrior! 🗡️`;
    if (streakDays < 365) return `${streakDays} days — legendary status! 👑`;
    return `${streakDays} days — absolute freedom! 🏆`;
  };

  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      {/* Confetti overlay */}
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} count={60} />

      {/* Badge unlock toast */}
      {unlockedBadge && (
        <BadgeUnlockToast
          emoji={unlockedBadge.emoji}
          title={unlockedBadge.title}
          visible={!!unlockedBadge}
          onDismiss={() => setUnlockedBadge(null)}
        />
      )}

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <NetworkBanner visible={!isConnected} />

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
              progressBackgroundColor={COLORS.dark700}
            />
          }
          accessibilityRole="scrollbar"
          accessibilityLabel="Home screen content"
        >
          {/* Greeting */}
          <Animated.View entering={FadeIn.duration(600)} style={{ paddingTop: 16, marginBottom: 4 }}>
            <Text
              style={{
                fontSize: 15,
                color: COLORS.white50,
                fontWeight: '500',
              }}
              accessibilityRole="header"
            >
              {getGreeting(profile.display_name)} 👋
            </Text>
            <Text
              style={{
                fontSize: 22,
                color: COLORS.white,
                fontWeight: '900',
                marginTop: 4,
                letterSpacing: -0.3,
              }}
              accessibilityRole="header"
              accessibilityLabel={`${streakDays} days free from ${habitOption?.label || profile.habit}`}
            >
              {getSubtitle()}
            </Text>
          </Animated.View>

          {/* Streak Counter */}
          <StreakCounter quitDate={profile.quit_date} />

          {/* Stats Row */}
          <View
            style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}
            accessibilityRole="summary"
            accessibilityLabel={`Money saved: ${formatMoney(moneySaved)}. Urges resisted: ${totalUrgesResisted}`}
          >
            <StatCard
              icon="💰"
              label="Money Saved"
              numericValue={moneySaved}
              value={formatMoney(moneySaved)}
              color={COLORS.secondary}
              delay={200}
              prefix="$"
              decimals={2}
            />
            <StatCard
              icon="💪"
              label="Urges Resisted"
              numericValue={totalUrgesResisted}
              value={totalUrgesResisted.toString()}
              color={COLORS.primary}
              delay={300}
            />
          </View>

          {/* SOS Button */}
          <View style={{ marginBottom: 16 }}>
            <SOSButton onPress={handleSOS} />
          </View>

          {/* AI Chat Card */}
          <GlassCard onPress={handleChat} delay={400} gradient style={{ marginBottom: 16 }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}
              accessibilityRole="button"
              accessibilityLabel="Talk to your AI accountability buddy"
              accessibilityHint="Opens a chat conversation with your AI support partner"
            >
              <View
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: 'rgba(0,255,135,0.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1.5,
                  borderColor: 'rgba(0,255,135,0.2)',
                }}
              >
                <Text style={{ fontSize: 24 }} accessibilityElementsHidden>🤖</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '800',
                    color: COLORS.white,
                    letterSpacing: -0.2,
                  }}
                >
                  Talk to your AI Buddy
                </Text>
                <Text style={{ fontSize: 13, color: COLORS.white50, marginTop: 2 }}>
                  Check in, reflect, or just vent
                </Text>
              </View>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: COLORS.glassLight,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityElementsHidden
              >
                <Text style={{ fontSize: 14, color: COLORS.white30 }}>→</Text>
              </View>
            </View>
          </GlassCard>

          {/* Daily Motivation */}
          <View style={{ marginBottom: 16 }}>
            <MotivationCard streakDays={streakDays} />
          </View>

          {/* Health Timeline */}
          {habitOption && (
            <SectionErrorBoundary sectionName="HealthTimeline">
              <View style={{ marginBottom: 16 }}>
                <HealthTimeline
                  milestones={habitOption.healthMilestones}
                  totalHours={streak.totalHours}
                />
              </View>
            </SectionErrorBoundary>
          )}

          {/* Recent Achievement Preview */}
          {achievements.length > 0 && (
            <Animated.View entering={FadeInUp.delay(600).duration(500)}>
              <GlassCard
                onPress={() => router.push('/(tabs)/progress')}
                delay={600}
                style={{ marginBottom: 8 }}
              >
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Latest achievement: ${BADGES.find(b => b.id === achievements[achievements.length - 1]?.badge)?.title || 'Badge'}. ${achievements.length} of ${BADGES.length} unlocked. Tap to view all.`}
                >
                  <Text style={{ fontSize: 28 }} accessibilityElementsHidden>
                    {BADGES.find(b => b.id === achievements[achievements.length - 1]?.badge)?.emoji || '🏆'}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: COLORS.secondary, fontWeight: '700', letterSpacing: 0.5 }}>
                      LATEST ACHIEVEMENT
                    </Text>
                    <Text style={{ fontSize: 15, color: COLORS.white, fontWeight: '700', marginTop: 2 }}>
                      {BADGES.find(b => b.id === achievements[achievements.length - 1]?.badge)?.title || 'Badge'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 13, color: COLORS.white30 }}>
                    {achievements.length}/{BADGES.length}
                  </Text>
                </View>
              </GlassCard>
            </Animated.View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
