import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, Pressable, Modal, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, HABITS } from '@/constants';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/components/Toast';
import { formatMoney, calculateStreak } from '@/lib/utils';
import { sanitizeText, validateNotes } from '@/lib/validation';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rateLimit';
import { logger } from '@/lib/logger';
import { StreakCalendar } from '@/components/StreakCalendar';
import { BadgeGrid } from '@/components/BadgeGrid';
import { GlassCard } from '@/components/Cards';
import { Button } from '@/components/Button';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { MiniBarChart } from '@/components/Charts';
import { EmptyState } from '@/components/EmptyState';
import { ProgressSkeleton } from '@/components/Skeleton';
import { SectionErrorBoundary } from '@/components/ErrorBoundary';
import { BottomSheetHeader, SectionHeader } from '@/components/Layout';
import { CheckIn } from '@/types';

const log = logger('ProgressScreen');

export default function ProgressScreen() {
  const { profile, streakDays, moneySaved, checkins, addCheckin, achievements, isLoading } = useApp();
  const toast = useToast();
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [mood, setMood] = useState(3);
  const [urgeLevel, setUrgeLevel] = useState(0);
  const [notes, setNotes] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    setRefreshing(false);
  }, []);

  // Show skeleton while loading
  if (isLoading || !profile) {
    return <ProgressSkeleton />;
  }

  const habitOption = HABITS.find(h => h.value === profile.habit);
  const totalUrgesResisted = checkins.reduce((sum, c) => sum + (c.urges_resisted || 0), 0);

  // Money milestones
  const moneyMilestones = [100, 500, 1000, 5000, 10000];
  const nextMoneyMilestone = moneyMilestones.find(m => m > moneySaved) || Math.ceil(moneySaved * 1.5);

  // Check-in data for charts (last 14 days)
  const last14Days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - i));
    const dateStr = date.toISOString().split('T')[0];
    const checkin = checkins.find(c => c.date === dateStr);
    return {
      date: dateStr,
      mood: checkin?.mood || 0,
      urgeLevel: checkin?.urge_level || 0,
    };
  });

  const moodData = last14Days.map(d => d.mood);
  const urgeData = last14Days.map(d => d.urgeLevel);

  const todayCheckedIn = checkins.some(
    c => c.date === new Date().toISOString().split('T')[0]
  );

  const handleCheckin = () => {
    if (todayCheckedIn) {
      toast.info('Already checked in ✅', "You've already checked in today. Come back tomorrow!");
      return;
    }
    setShowCheckinModal(true);
  };

  const submitCheckin = async () => {
    // Rate limit check
    const rateCheck = checkRateLimit('checkin', RATE_LIMITS.CHECKIN);
    if (!rateCheck.allowed) {
      toast.warning('Slow down', `Please wait ${Math.ceil(rateCheck.retryAfterMs / 1000)}s before submitting again.`);
      return;
    }

    // Validate notes
    const sanitizedNotes = sanitizeText(notes.trim(), 1000);
    const notesValidation = validateNotes(sanitizedNotes);
    if (!notesValidation.valid) {
      toast.error('Invalid notes', notesValidation.error);
      return;
    }

    setIsSubmitting(true);

    try {
      const checkin: CheckIn = {
        id: `checkin_${Date.now()}`,
        user_id: profile.id,
        date: new Date().toISOString().split('T')[0],
        mood,
        urge_level: urgeLevel,
        urges_resisted: urgeLevel > 3 ? 1 : 0,
        notes: sanitizedNotes || null,
        created_at: new Date().toISOString(),
      };

      await addCheckin(checkin);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowCheckinModal(false);
      resetCheckinForm();
      toast.success('Check-in complete!', 'Great job staying consistent 💚');
      log.info('Check-in submitted', { mood, urgeLevel });
    } catch (err) {
      log.error('Failed to submit check-in', err);
      toast.error('Failed to save', 'Your check-in could not be saved. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetCheckinForm = () => {
    setMood(3);
    setUrgeLevel(0);
    setNotes('');
  };

  const moodEmojis = [
    { emoji: '😫', label: 'Awful' },
    { emoji: '😔', label: 'Bad' },
    { emoji: '😐', label: 'Okay' },
    { emoji: '🙂', label: 'Good' },
    { emoji: '😄', label: 'Great' },
  ];

  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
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
          accessibilityLabel="Progress screen content"
        >
          {/* Header */}
          <Animated.View entering={FadeIn.duration(600)} style={{ paddingTop: 16, marginBottom: 20 }}>
            <Text
              style={{ fontSize: 28, fontWeight: '900', color: COLORS.white, letterSpacing: -0.5 }}
              accessibilityRole="header"
            >
              Your Progress 📊
            </Text>
            <Text style={{ fontSize: 14, color: COLORS.white50, marginTop: 4 }}>
              Every day you show up matters.
            </Text>
          </Animated.View>

          {/* Check-in Button */}
          <Animated.View entering={FadeInUp.delay(100).duration(500)} style={{ marginBottom: 20 }}>
            <Button
              title={todayCheckedIn ? 'Checked In Today ✅' : 'Daily Check-in ✏️'}
              onPress={handleCheckin}
              variant={todayCheckedIn ? 'outline' : 'primary'}
              size="md"
              disabled={todayCheckedIn}
            />
          </Animated.View>

          {/* Stats Grid */}
          <Animated.View
            entering={FadeInUp.delay(150).duration(500)}
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}
            accessibilityRole="summary"
            accessibilityLabel={`Streak: ${streakDays} days. Saved: ${formatMoney(moneySaved)}. Urges resisted: ${totalUrgesResisted}. Check-ins: ${checkins.length}.`}
          >
            <View style={{ width: '47%' }}>
              <GlassCard>
                <Text style={{ fontSize: 14, color: COLORS.white50, marginBottom: 6, fontWeight: '600' }}>🔥 Streak</Text>
                <AnimatedNumber
                  value={streakDays}
                  style={{ fontSize: 32, fontWeight: '900', color: COLORS.primary, fontVariant: ['tabular-nums'] }}
                />
                <Text style={{ fontSize: 12, color: COLORS.white30, marginTop: 2, fontWeight: '600' }}>days</Text>
              </GlassCard>
            </View>
            <View style={{ width: '47%' }}>
              <GlassCard>
                <Text style={{ fontSize: 14, color: COLORS.white50, marginBottom: 6, fontWeight: '600' }}>💰 Saved</Text>
                <AnimatedNumber
                  value={moneySaved}
                  prefix="$"
                  decimals={2}
                  style={{ fontSize: 32, fontWeight: '900', color: COLORS.secondary, fontVariant: ['tabular-nums'] }}
                />
                <Text style={{ fontSize: 12, color: COLORS.white30, marginTop: 2, fontWeight: '600' }}>
                  of ${nextMoneyMilestone}
                </Text>
              </GlassCard>
            </View>
            <View style={{ width: '47%' }}>
              <GlassCard>
                <Text style={{ fontSize: 14, color: COLORS.white50, marginBottom: 6, fontWeight: '600' }}>💪 Resisted</Text>
                <AnimatedNumber
                  value={totalUrgesResisted}
                  style={{ fontSize: 32, fontWeight: '900', color: COLORS.primary, fontVariant: ['tabular-nums'] }}
                />
                <Text style={{ fontSize: 12, color: COLORS.white30, marginTop: 2, fontWeight: '600' }}>urges</Text>
              </GlassCard>
            </View>
            <View style={{ width: '47%' }}>
              <GlassCard>
                <Text style={{ fontSize: 14, color: COLORS.white50, marginBottom: 6, fontWeight: '600' }}>📅 Check-ins</Text>
                <AnimatedNumber
                  value={checkins.length}
                  style={{ fontSize: 32, fontWeight: '900', color: COLORS.white, fontVariant: ['tabular-nums'] }}
                />
                <Text style={{ fontSize: 12, color: COLORS.white30, marginTop: 2, fontWeight: '600' }}>completed</Text>
              </GlassCard>
            </View>
          </Animated.View>

          {/* Savings Progress */}
          {profile.cost_per_day > 0 && (
            <Animated.View entering={FadeInUp.delay(200).duration(500)} style={{ marginBottom: 20 }}>
              <GlassCard>
                <SectionHeader title="💰 Savings Progress" />
                <View
                  style={{
                    height: 10,
                    backgroundColor: COLORS.white10,
                    borderRadius: 5,
                    overflow: 'hidden',
                    marginBottom: 10,
                  }}
                  accessibilityRole="progressbar"
                  accessibilityLabel={`Savings progress: ${formatMoney(moneySaved)} of $${nextMoneyMilestone}`}
                  accessibilityValue={{
                    min: 0,
                    max: nextMoneyMilestone,
                    now: Math.round(moneySaved),
                  }}
                >
                  <LinearGradient
                    colors={[COLORS.secondary, '#FF8C00']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{
                      height: '100%',
                      width: `${Math.min(100, (moneySaved / nextMoneyMilestone) * 100)}%`,
                      borderRadius: 5,
                    }}
                  />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontSize: 14, color: COLORS.secondary, fontWeight: '800' }}>
                    {formatMoney(moneySaved)}
                  </Text>
                  <Text style={{ fontSize: 13, color: COLORS.white30, fontWeight: '600' }}>
                    ${nextMoneyMilestone} goal
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: COLORS.white30, marginTop: 6 }}>
                  Saving ${profile.cost_per_day}/day → ${(profile.cost_per_day * 30).toFixed(0)}/month → ${(profile.cost_per_day * 365).toFixed(0)}/year
                </Text>
              </GlassCard>
            </Animated.View>
          )}

          {/* Mood & Urge Charts */}
          {checkins.length > 0 ? (
            <Animated.View entering={FadeInUp.delay(250).duration(500)} style={{ marginBottom: 20 }}>
              <GlassCard>
                <SectionHeader title="📈 Trends (14 days)" />
                <View style={{ gap: 16 }}>
                  <MiniBarChart
                    data={moodData}
                    color={COLORS.primary}
                    label="Mood"
                    height={80}
                    formatValue={(v) => v > 0 ? moodEmojis[v - 1]?.emoji || '' : ''}
                  />
                  <MiniBarChart
                    data={urgeData}
                    color={COLORS.danger}
                    label="Urge Level"
                    height={80}
                    formatValue={(v) => v > 0 ? v.toString() : ''}
                  />
                </View>
              </GlassCard>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInUp.delay(250).duration(500)} style={{ marginBottom: 20 }}>
              <EmptyState
                icon="📊"
                title="No data yet"
                description="Complete daily check-ins to see your mood and urge trends over time."
                actionLabel="Check In Now"
                onAction={handleCheckin}
              />
            </Animated.View>
          )}

          {/* Streak Calendar */}
          <SectionErrorBoundary sectionName="StreakCalendar">
            <View style={{ marginBottom: 20 }}>
              <StreakCalendar checkins={checkins} quitDate={profile.quit_date} />
            </View>
          </SectionErrorBoundary>

          {/* Badges */}
          <SectionErrorBoundary sectionName="BadgeGrid">
            <View style={{ marginBottom: 20 }}>
              <BadgeGrid achievements={achievements} streakDays={streakDays} />
            </View>
          </SectionErrorBoundary>
        </ScrollView>

        {/* Check-in Modal */}
        <Modal
          visible={showCheckinModal}
          animationType="slide"
          transparent
          onRequestClose={() => {
            if (!isSubmitting) {
              setShowCheckinModal(false);
              resetCheckinForm();
            }
          }}
        >
          <Pressable
            onPress={() => {
              if (!isSubmitting) {
                setShowCheckinModal(false);
                resetCheckinForm();
              }
            }}
            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }}
            accessibilityRole="button"
            accessibilityLabel="Close check-in modal"
          />
          <View
            style={{
              backgroundColor: COLORS.dark800,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingHorizontal: 24,
              paddingBottom: 40,
              maxHeight: '85%',
            }}
            accessibilityRole="alert"
            accessibilityLabel="Daily check-in form"
          >
            <BottomSheetHeader
              title="Daily Check-in"
              subtitle="How are you doing today?"
              onClose={() => {
                if (!isSubmitting) {
                  setShowCheckinModal(false);
                  resetCheckinForm();
                }
              }}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Mood */}
              <Text
                style={{ fontSize: 15, fontWeight: '800', color: COLORS.white, marginBottom: 14, letterSpacing: -0.2 }}
                accessibilityRole="header"
              >
                How are you feeling?
              </Text>
              <View
                style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28 }}
                accessibilityRole="radiogroup"
                accessibilityLabel={`Mood selector. Currently: ${moodEmojis[mood - 1]?.label || 'not set'}`}
              >
                {moodEmojis.map((item, index) => (
                  <Pressable
                    key={index}
                    onPress={() => {
                      setMood(index + 1);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    disabled={isSubmitting}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: mood === index + 1 }}
                    accessibilityLabel={`${item.label} mood`}
                    style={{
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <View
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 28,
                        backgroundColor: mood === index + 1
                          ? 'rgba(0,255,135,0.15)'
                          : COLORS.glassLight,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 2.5,
                        borderColor: mood === index + 1 ? COLORS.primary : 'transparent',
                        shadowColor: mood === index + 1 ? COLORS.primary : 'transparent',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: mood === index + 1 ? 0.2 : 0,
                        shadowRadius: 6,
                      }}
                    >
                      <Text style={{ fontSize: 28 }} accessibilityElementsHidden>{item.emoji}</Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: mood === index + 1 ? COLORS.primary : COLORS.white30,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Urge Level */}
              <Text
                style={{ fontSize: 15, fontWeight: '800', color: COLORS.white, marginBottom: 6, letterSpacing: -0.2 }}
                accessibilityRole="header"
              >
                Urge level today
              </Text>
              <Text style={{ fontSize: 12, color: COLORS.white30, marginBottom: 14 }}>
                0 = no urges • 10 = extreme
              </Text>
              <View
                style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28, gap: 4 }}
                accessibilityRole="adjustable"
                accessibilityLabel={`Urge level: ${urgeLevel} out of 10`}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => {
                  const isActive = urgeLevel === level;
                  const color = level <= 3 ? COLORS.primary : level <= 6 ? COLORS.secondary : COLORS.danger;
                  return (
                    <Pressable
                      key={level}
                      onPress={() => {
                        setUrgeLevel(level);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                      disabled={isSubmitting}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isActive }}
                      accessibilityLabel={`Urge level ${level}`}
                      style={{
                        flex: 1,
                        height: 36,
                        borderRadius: 10,
                        backgroundColor: isActive ? color : COLORS.glassLight,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: isActive ? 1.5 : 0,
                        borderColor: isActive ? color : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: isActive ? (level <= 3 ? COLORS.dark900 : COLORS.white) : COLORS.white30,
                        }}
                      >
                        {level}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Notes */}
              <Text
                style={{ fontSize: 15, fontWeight: '800', color: COLORS.white, marginBottom: 8, letterSpacing: -0.2 }}
                accessibilityRole="header"
              >
                Any thoughts? (optional)
              </Text>
              <TextInput
                value={notes}
                onChangeText={(text) => setNotes(sanitizeText(text, 1000))}
                placeholder="Reflect on your day..."
                placeholderTextColor={COLORS.white30}
                multiline
                editable={!isSubmitting}
                maxLength={1000}
                accessibilityLabel="Check-in notes"
                accessibilityHint="Optional — write your thoughts about today"
                style={{
                  backgroundColor: COLORS.glassLight,
                  borderRadius: 14,
                  padding: 14,
                  fontSize: 15,
                  color: COLORS.white,
                  borderWidth: 1,
                  borderColor: COLORS.white10,
                  minHeight: 80,
                  marginBottom: 24,
                }}
                textAlignVertical="top"
              />

              <Button
                title={isSubmitting ? 'Saving...' : 'Submit Check-in ✅'}
                onPress={submitCheckin}
                variant="primary"
                size="lg"
                hapticStyle="heavy"
                loading={isSubmitting}
                disabled={isSubmitting}
              />
            </ScrollView>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}
