import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppProvider } from '@/contexts/AppContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ToastProvider } from '@/components/Toast';
import { COLORS } from '@/constants/design';

import '../global.css';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }} accessibilityRole="none">
      <ErrorBoundary>
        <AppProvider>
          <ToastProvider>
            <StatusBar style="light" backgroundColor={COLORS.dark900} translucent />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: COLORS.dark900 },
                animation: 'slide_from_right',
                animationDuration: 250,
              }}
            >
              <Stack.Screen name="index" options={{ animation: 'fade' }} />
              <Stack.Screen name="onboarding" options={{ animation: 'fade', animationDuration: 400 }} />
              <Stack.Screen name="(tabs)" options={{ animation: 'fade', animationDuration: 300 }} />
              <Stack.Screen
                name="chat"
                options={{
                  animation: 'slide_from_bottom',
                  presentation: 'modal',
                  animationDuration: 300,
                }}
              />
              <Stack.Screen name="auth" options={{ animation: 'slide_from_right' }} />
              <Stack.Screen name="+not-found" options={{ animation: 'fade' }} />
            </Stack>
          </ToastProvider>
        </AppProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}
