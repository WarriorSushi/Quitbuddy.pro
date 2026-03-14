import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, HABITS } from '@/constants';
import { Button } from '@/components/Button';
import { StepIndicator } from '@/components/Interactions';
import { Confetti } from '@/components/Confetti';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/components/Toast';
import { sanitizeText, sanitizeDisplayName, validateDisplayName } from '@/lib/validation';
import { logger } from '@/lib/logger';

const log = logger('OnboardingWhy');

export default function WhyScreen() {
  const { profile, setProfile, setIsOnboarded } = useApp();
  const toast = useToast();
  const [whyQuitting, setWhyQuitting] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const habitOption = HABITS.find(h => h.value === profile?.habit);

  const suggestions = [
    { text: 'For my health and longevity', emoji: '❤️' },
    { text: 'To save money for things that matter', emoji: '💰' },
    { text: 'For my family and loved ones', emoji: '👨‍👩‍👧‍👦' },
    { text: 'To prove to myself I can do it', emoji: '💪' },
    { text: 'To feel more in control of my life', emoji: '🎯' },
    { text: 'To be a better role model', emoji: '⭐' },
    { text: 'To improve my mental health', emoji: '🧠' },
    { text: 'To sleep better and have more energy', emoji: '😴' },
  ];

  const handleFinish = async () => {
    if (!profile) return;

    // Validate display name
    const nameResult = validateDisplayName(displayName);
    if (!nameResult.valid) {
      toast.error('Invalid name', nameResult.error);
      return;
    }

    setIsLoading(true);

    try {
      const sanitizedName = sanitizeDisplayName(displayName.trim());
      const sanitizedWhy = sanitizeText(whyQuitting.trim(), 500);

      await setProfile({
        ...profile,
        display_name: sanitizedName || null,
        why_quitting: sanitizedWhy || null,
      });
      await setIsOnboarded(true);

      // Trigger celebration
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowConfetti(true);
      log.info('Onboarding complete');

      // Navigate after confetti
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 1500);
    } catch (error) {
      log.error('Error saving profile during onboarding', error);
      toast.error('Something went wrong', 'Failed to save your profile. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} count={60} />

      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Pressable
              onPress={() => { if (!isLoading) router.back(); }}
              hitSlop={12}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: COLORS.glassLight,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: isLoading ? 0.5 : 1,
              }}
            >
              <Text style={{ fontSize: 16, color: COLORS.white50 }}>←</Text>
            </Pressable>
            <View style={{ flex: 1, paddingHorizontal: 16 }}>
              <StepIndicator current={3} total={3} />
            </View>
            <View style={{ width: 36 }} />
          </View>

          <Animated.View entering={FadeInUp.duration(500)}>
            <Text
              style={{
                fontSize: 30,
                fontWeight: '900',
                color: COLORS.white,
                marginBottom: 8,
                letterSpacing: -0.5,
              }}
              accessibilityRole="header"
            >
              Almost there! 🎯
            </Text>
            <Text style={{ fontSize: 15, color: COLORS.white50, lineHeight: 22 }}>
              A few more details to personalize your AI buddy.
            </Text>
          </Animated.View>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 140 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Display Name */}
          <Animated.View entering={FadeInUp.delay(100).duration(400)} style={{ marginBottom: 28 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.white, marginBottom: 4, letterSpacing: -0.2 }}>
              👋 What should we call you?
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.white50, marginBottom: 10 }}>
              Optional — your AI buddy will use this name.
            </Text>
            <TextInput
              value={displayName}
              onChangeText={(t) => setDisplayName(sanitizeDisplayName(t))}
              placeholder="Your name"
              placeholderTextColor={COLORS.white30}
              autoCapitalize="words"
              maxLength={50}
              editable={!isLoading}
              accessibilityLabel="Display name"
              accessibilityHint="Optional — your AI buddy will use this name"
              style={{
                backgroundColor: COLORS.glassLight,
                borderRadius: 16,
                padding: 16,
                fontSize: 16,
                color: COLORS.white,
                borderWidth: 1,
                borderColor: COLORS.white10,
              }}
            />
          </Animated.View>

          {/* Why quitting */}
          <Animated.View entering={FadeInUp.delay(200).duration(400)} style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.white, marginBottom: 4, letterSpacing: -0.2 }}>
              💭 Why do you want to quit {habitOption?.label.toLowerCase() || 'this habit'}?
            </Text>
            <Text style={{ fontSize: 13, color: COLORS.white50, marginBottom: 10, lineHeight: 18 }}>
              Be honest — your AI buddy uses this to personalize support when things get tough.
            </Text>
            <TextInput
              value={whyQuitting}
              onChangeText={(t) => setWhyQuitting(sanitizeText(t, 500))}
              placeholder="Write from the heart..."
              placeholderTextColor={COLORS.white30}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
              editable={!isLoading}
              accessibilityLabel="Reason for quitting"
              accessibilityHint="Describe why you want to quit this habit"
              style={{
                backgroundColor: COLORS.glassLight,
                borderRadius: 16,
                padding: 16,
                fontSize: 16,
                color: COLORS.white,
                borderWidth: 1,
                borderColor: COLORS.white10,
                minHeight: 110,
              }}
            />
          </Animated.View>

          {/* Quick suggestions */}
          <Animated.View entering={FadeInUp.delay(300).duration(400)}>
            <Text style={{ fontSize: 13, color: COLORS.white30, marginBottom: 10, fontWeight: '600' }}>
              Or tap a suggestion:
            </Text>
            <View
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
              accessibilityRole="radiogroup"
              accessibilityLabel="Suggested reasons for quitting"
            >
              {suggestions.map((suggestion, index) => {
                const isActive = whyQuitting === suggestion.text;
                return (
                  <Animated.View
                    key={index}
                    entering={FadeIn.delay(350 + index * 40).duration(300)}
                  >
                    <Pressable
                      onPress={() => {
                        setWhyQuitting(suggestion.text);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                      disabled={isLoading}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isActive }}
                      accessibilityLabel={suggestion.text}
                      style={{
                        backgroundColor: isActive
                          ? 'rgba(0,255,135,0.12)'
                          : COLORS.glassLight,
                        borderRadius: 14,
                        paddingVertical: 8,
                        paddingHorizontal: 14,
                        borderWidth: 1,
                        borderColor: isActive ? COLORS.primary : COLORS.white10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Text style={{ fontSize: 14 }} accessibilityElementsHidden>{suggestion.emoji}</Text>
                      <Text
                        style={{
                          fontSize: 13,
                          color: isActive ? COLORS.primary : COLORS.white70,
                          fontWeight: isActive ? '700' : '500',
                        }}
                      >
                        {suggestion.text}
                      </Text>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>
          </Animated.View>

          {/* Summary card */}
          <Animated.View entering={FadeInUp.delay(500).duration(400)} style={{ marginTop: 28 }}>
            <LinearGradient
              colors={['rgba(0,255,135,0.06)', 'rgba(0,255,135,0.02)']}
              style={{
                borderRadius: 18,
                padding: 18,
                borderWidth: 1,
                borderColor: 'rgba(0,255,135,0.12)',
              }}
            >
              <Text
                style={{ fontSize: 13, fontWeight: '800', color: COLORS.primary, marginBottom: 14, letterSpacing: 1, textTransform: 'uppercase' }}
                accessibilityRole="header"
              >
                📋 Your Journey
              </Text>
              <View style={{ gap: 10 }}>
                <SummaryRow label="Quitting" value={`${habitOption?.emoji || '✨'} ${habitOption?.label || profile?.custom_habit || 'Unknown'}`} />
                <SummaryRow label="Quit date" value={profile?.quit_date ? new Date(profile.quit_date).toLocaleDateString() : 'Today'} />
                {(profile?.cost_per_day ?? 0) > 0 && (
                  <SummaryRow label="Saving" value={`$${profile?.cost_per_day}/day`} />
                )}
                {displayName.trim() && <SummaryRow label="Name" value={displayName.trim()} />}
                {whyQuitting.trim() && (
                  <SummaryRow label="Why" value={whyQuitting.trim().substring(0, 50) + (whyQuitting.length > 50 ? '...' : '')} />
                )}
              </View>
            </LinearGradient>
          </Animated.View>
        </ScrollView>

        {/* Bottom CTA */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            paddingHorizontal: 24,
            paddingBottom: 40,
            paddingTop: 20,
          }}
        >
          <LinearGradient
            colors={['transparent', COLORS.dark900, COLORS.dark900]}
            style={{ position: 'absolute', top: -60, left: 0, right: 0, height: 60 }}
          />
          <Button
            title={isLoading ? 'Starting your journey...' : "Let's Do This! 🔥"}
            onPress={handleFinish}
            loading={isLoading}
            disabled={isLoading}
            variant="primary"
            size="lg"
            hapticStyle="heavy"
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={{ fontSize: 13, color: COLORS.white50, flex: 1 }}>{label}</Text>
      <Text
        style={{ fontSize: 13, color: COLORS.white, fontWeight: '700', flex: 2, textAlign: 'right' }}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}
