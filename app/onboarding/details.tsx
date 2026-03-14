import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, HABITS } from '@/constants';
import { Button } from '@/components/Button';
import { StepIndicator } from '@/components/Interactions';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/components/Toast';
import { validateQuitDate, validateCostPerDay, sanitizeNumericInput } from '@/lib/validation';

export default function DetailsScreen() {
  const { profile, setProfile } = useApp();
  const toast = useToast();
  const habitOption = HABITS.find(h => h.value === profile?.habit);

  const [quitDate, setQuitDate] = useState(new Date().toISOString().split('T')[0]);
  const [costPerDay, setCostPerDay] = useState(
    (habitOption?.defaultCostPerDay || 0).toString()
  );
  const [reminderTime, setReminderTime] = useState('09:00');
  const [dateError, setDateError] = useState('');
  const [costError, setCostError] = useState('');

  const handleNext = () => {
    if (!profile) return;

    // Validate
    let hasError = false;
    setDateError('');
    setCostError('');

    const dateResult = validateQuitDate(quitDate);
    if (!dateResult.valid) {
      setDateError(dateResult.error!);
      hasError = true;
    }

    const costResult = validateCostPerDay(costPerDay);
    if (!costResult.valid) {
      setCostError(costResult.error!);
      hasError = true;
    }

    if (hasError) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.error('Please fix the errors', 'Check the highlighted fields');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const quitDateTime = new Date(quitDate + 'T00:00:00');

    // Clamp quit date to present if somehow past validation
    if (quitDateTime > new Date()) {
      quitDateTime.setTime(new Date().getTime());
    }

    setProfile({
      ...profile,
      quit_date: quitDateTime.toISOString(),
      cost_per_day: parseFloat(costPerDay) || 0,
      reminder_time: reminderTime,
    });

    router.push('/onboarding/why');
  };

  const quickDates = [
    { label: 'Right now', value: new Date().toISOString().split('T')[0], emoji: '⚡' },
    { label: 'Yesterday', value: new Date(Date.now() - 86400000).toISOString().split('T')[0], emoji: '📅' },
    { label: 'Last week', value: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0], emoji: '🗓️' },
  ];

  const reminderOptions = [
    { label: '8 AM', value: '08:00', emoji: '🌅' },
    { label: '12 PM', value: '12:00', emoji: '☀️' },
    { label: '6 PM', value: '18:00', emoji: '🌆' },
    { label: '9 PM', value: '21:00', emoji: '🌙' },
  ];

  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: COLORS.glassLight,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 16, color: COLORS.white50 }}>←</Text>
            </Pressable>
            <View style={{ flex: 1, paddingHorizontal: 16 }}>
              <StepIndicator current={2} total={3} />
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
              Set the details
            </Text>
            <Text style={{ fontSize: 15, color: COLORS.white50, lineHeight: 22 }}>
              We'll use this to track your progress accurately.
            </Text>
          </Animated.View>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: 140 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Quit date */}
          <Animated.View entering={FadeInUp.delay(100).duration(400)} style={{ marginBottom: 28 }}>
            <FieldLabel
              icon="📅"
              title={`When did you last ${habitOption?.label.toLowerCase() || 'do it'}?`}
              subtitle="This is your quit date — when your streak begins."
            />
            <TextInput
              value={quitDate}
              onChangeText={(t) => { setQuitDate(t); setDateError(''); }}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={COLORS.white30}
              accessibilityLabel="Quit date"
              accessibilityHint="Enter your quit date in YYYY-MM-DD format"
              style={{
                backgroundColor: COLORS.glassLight,
                borderRadius: 16,
                padding: 16,
                fontSize: 16,
                color: COLORS.white,
                borderWidth: 1.5,
                borderColor: dateError ? COLORS.danger : COLORS.white10,
                fontVariant: ['tabular-nums'],
                marginBottom: dateError ? 4 : 10,
              }}
              keyboardType="default"
            />
            {dateError ? (
              <Text
                style={{ fontSize: 12, color: COLORS.danger, marginBottom: 10, fontWeight: '600' }}
                accessibilityRole="alert"
              >
                {dateError}
              </Text>
            ) : null}
            <View
              style={{ flexDirection: 'row', gap: 8 }}
              accessibilityRole="radiogroup"
              accessibilityLabel="Quick date options"
            >
              {quickDates.map((option) => (
                <Pressable
                  key={option.label}
                  onPress={() => {
                    setQuitDate(option.value);
                    setDateError('');
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: quitDate === option.value }}
                  accessibilityLabel={option.label}
                  style={{
                    flex: 1,
                    backgroundColor: quitDate === option.value
                      ? 'rgba(0,255,135,0.12)'
                      : COLORS.glassLight,
                    borderRadius: 14,
                    paddingVertical: 10,
                    alignItems: 'center',
                    borderWidth: 1.5,
                    borderColor: quitDate === option.value ? COLORS.primary : COLORS.white10,
                    gap: 2,
                  }}
                >
                  <Text style={{ fontSize: 16 }} accessibilityElementsHidden>{option.emoji}</Text>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: quitDate === option.value ? COLORS.primary : COLORS.white50,
                    }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Animated.View>

          {/* Cost per day */}
          <Animated.View entering={FadeInUp.delay(200).duration(400)} style={{ marginBottom: 28 }}>
            <FieldLabel
              icon="💰"
              title="How much did it cost per day?"
              subtitle="Set to 0 if not applicable. We'll track your savings."
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,184,0,0.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityElementsHidden
              >
                <Text style={{ fontSize: 20, color: COLORS.secondary, fontWeight: '800' }}>$</Text>
              </View>
              <TextInput
                value={costPerDay}
                onChangeText={(t) => { setCostPerDay(sanitizeNumericInput(t)); setCostError(''); }}
                placeholder="0.00"
                placeholderTextColor={COLORS.white30}
                keyboardType="decimal-pad"
                accessibilityLabel="Cost per day in dollars"
                accessibilityHint="How much you spent on this habit daily"
                style={{
                  flex: 1,
                  backgroundColor: COLORS.glassLight,
                  borderRadius: 16,
                  padding: 16,
                  fontSize: 16,
                  color: COLORS.white,
                  borderWidth: 1.5,
                  borderColor: costError ? COLORS.danger : COLORS.white10,
                  fontVariant: ['tabular-nums'],
                }}
              />
              <Text style={{ fontSize: 14, color: COLORS.white30, fontWeight: '600' }}>/day</Text>
            </View>
            {costError ? (
              <Text
                style={{ fontSize: 12, color: COLORS.danger, marginTop: 4, fontWeight: '600' }}
                accessibilityRole="alert"
              >
                {costError}
              </Text>
            ) : null}
            {!costError && parseFloat(costPerDay) > 0 && (
              <Animated.View entering={FadeInUp.duration(300)} style={{ marginTop: 8 }}>
                <Text style={{ fontSize: 13, color: COLORS.secondary, fontWeight: '600' }}>
                  💡 That's ${(parseFloat(costPerDay) * 365).toFixed(0)}/year you'll save!
                </Text>
              </Animated.View>
            )}
          </Animated.View>

          {/* Reminder time */}
          <Animated.View entering={FadeInUp.delay(300).duration(400)} style={{ marginBottom: 24 }}>
            <FieldLabel
              icon="⏰"
              title="Daily check-in reminder"
              subtitle="We'll send a gentle nudge to reflect on your day."
            />
            <View
              style={{ flexDirection: 'row', gap: 8 }}
              accessibilityRole="radiogroup"
              accessibilityLabel="Reminder time"
            >
              {reminderOptions.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    setReminderTime(option.value);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: reminderTime === option.value }}
                  accessibilityLabel={`Reminder at ${option.label}`}
                  style={{
                    flex: 1,
                    backgroundColor: reminderTime === option.value
                      ? 'rgba(0,255,135,0.12)'
                      : COLORS.glassLight,
                    borderRadius: 14,
                    paddingVertical: 12,
                    alignItems: 'center',
                    borderWidth: 1.5,
                    borderColor: reminderTime === option.value ? COLORS.primary : COLORS.white10,
                    gap: 4,
                  }}
                >
                  <Text style={{ fontSize: 18 }} accessibilityElementsHidden>{option.emoji}</Text>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: reminderTime === option.value ? COLORS.primary : COLORS.white50,
                    }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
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
          <Button title="Continue" onPress={handleNext} variant="primary" size="lg" />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

function FieldLabel({ icon, title, subtitle }: { icon: string; title: string; subtitle: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 15, fontWeight: '800', color: COLORS.white, letterSpacing: -0.2 }}>
        {icon} {title}
      </Text>
      <Text style={{ fontSize: 13, color: COLORS.white50, marginTop: 4, lineHeight: 18 }}>
        {subtitle}
      </Text>
    </View>
  );
}
