import React from 'react';
import { Stack } from 'expo-router';
import { COLORS } from '@/constants/design';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.dark900 },
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
