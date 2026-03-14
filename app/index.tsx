import React from 'react';
import { View, Text } from 'react-native';
import { Redirect } from 'expo-router';
import { useApp } from '@/contexts/AppContext';
import { SplashLoader } from '@/components/Layout';
import { RetryCard } from '@/components/EmptyState';
import { COLORS } from '@/constants/design';

export default function Index() {
  const { isOnboarded, isLoading, profile, loadError, retryLoad } = useApp();

  if (isLoading) {
    return <SplashLoader message="Loading your journey..." />;
  }

  if (loadError) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.dark900,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 32,
        }}
        accessibilityRole="alert"
      >
        <RetryCard message={loadError} onRetry={retryLoad} />
      </View>
    );
  }

  if (!isOnboarded || !profile) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}
