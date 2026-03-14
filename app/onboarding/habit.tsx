import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, FadeIn, ZoomIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, HABITS } from '@/constants';
import { Habit } from '@/types';
import { Button } from '@/components/Button';
import { StepIndicator } from '@/components/Interactions';
import { useApp } from '@/contexts/AppContext';
import { sanitizeText } from '@/lib/validation';

export default function HabitPickerScreen() {
  const [selectedHabit, setSelectedHabit] = useState<Habit | null>(null);
  const [customHabit, setCustomHabit] = useState('');
  const { setProfile } = useApp();

  const handleSelect = (habit: Habit) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedHabit(habit);
  };

  const handleNext = () => {
    if (!selectedHabit) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const habitOption = HABITS.find(h => h.value === selectedHabit);
    const sanitizedCustom = sanitizeText(customHabit.trim(), 100);

    setProfile({
      id: 'local',
      display_name: null,
      habit: selectedHabit,
      custom_habit: selectedHabit === 'other' ? sanitizedCustom : null,
      quit_date: new Date().toISOString(),
      cost_per_day: habitOption?.defaultCostPerDay || 0,
      why_quitting: null,
      reminder_time: null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    router.push('/onboarding/details');
  };

  const isNextDisabled = !selectedHabit || (selectedHabit === 'other' && !customHabit.trim());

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
              <StepIndicator current={1} total={3} />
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
              What do you want{'\n'}to quit?
            </Text>
            <Text style={{ fontSize: 15, color: COLORS.white50, lineHeight: 22 }}>
              Choose the habit you're ready to break free from.
            </Text>
          </Animated.View>
        </View>

        {/* Habit Grid */}
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}
            accessibilityRole="radiogroup"
            accessibilityLabel="Select a habit to quit"
          >
            {HABITS.map((habit, index) => {
              const isSelected = selectedHabit === habit.value;
              return (
                <Animated.View
                  key={habit.value}
                  entering={FadeInUp.delay(50 + index * 40).duration(400).springify()}
                  style={{ width: '47%' }}
                >
                  <Pressable
                    onPress={() => handleSelect(habit.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${habit.label} ${habit.emoji}`}
                    style={{
                      backgroundColor: isSelected
                        ? 'rgba(0,255,135,0.12)'
                        : COLORS.glassLight,
                      borderRadius: 18,
                      padding: 18,
                      borderWidth: 2,
                      borderColor: isSelected ? COLORS.primary : COLORS.white10,
                      shadowColor: isSelected ? COLORS.primary : 'transparent',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: isSelected ? 0.15 : 0,
                      shadowRadius: 8,
                      elevation: isSelected ? 3 : 0,
                    }}
                  >
                    <Text style={{ fontSize: 36, marginBottom: 10 }} accessibilityElementsHidden>{habit.emoji}</Text>
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: '800',
                        color: isSelected ? COLORS.primary : COLORS.white,
                        letterSpacing: -0.2,
                      }}
                    >
                      {habit.label}
                    </Text>
                    {isSelected && (
                      <Animated.View entering={ZoomIn.duration(200)}>
                        <Text style={{ fontSize: 12, color: COLORS.primary, marginTop: 4, fontWeight: '700' }}>
                          ✓ Selected
                        </Text>
                      </Animated.View>
                    )}
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>

          {/* Custom habit input */}
          {selectedHabit === 'other' && (
            <Animated.View entering={FadeInUp.duration(400)} style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.white, marginBottom: 8 }}>
                What habit are you quitting?
              </Text>
              <TextInput
                value={customHabit}
                onChangeText={(t) => setCustomHabit(sanitizeText(t, 100))}
                placeholder="e.g., Biting my nails, Procrastinating..."
                placeholderTextColor={COLORS.white30}
                maxLength={100}
                accessibilityLabel="Custom habit name"
                accessibilityHint="Describe the habit you want to quit"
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
          )}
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
            title="Continue"
            onPress={handleNext}
            disabled={isNextDisabled}
            variant="primary"
            size="lg"
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
