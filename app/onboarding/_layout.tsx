import React from 'react';
import { Stack } from 'expo-router';
import { COLORS } from '@/constants/design';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.dark900 },
        animation: 'slide_from_right',
        animationDuration: 250,
      }}
    >
      <Stack.Screen name="index" options={{ animation: 'fade' }} />
      <Stack.Screen name="habit" />
      <Stack.Screen name="details" />
      <Stack.Screen name="why" />
    </Stack>
  );
}
