import React from 'react';
import { View, Text, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { COLORS, TYPE, SPACE, RADIUS } from '@/constants/design';
import { Button } from './Button';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export function EmptyState({ icon, title, description, actionLabel, onAction, style }: EmptyStateProps) {
  return (
    <Animated.View
      entering={FadeIn.duration(600)}
      style={[{ alignItems: 'center', justifyContent: 'center', paddingVertical: SPACE['5xl'], paddingHorizontal: SPACE['3xl'] }, style]}
      accessibilityRole="text"
      accessibilityLabel={`${title}. ${description}`}
    >
      <View
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          backgroundColor: COLORS.glass.light,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: SPACE.xl,
          borderWidth: 1,
          borderColor: COLORS.border.light,
        }}
      >
        <Text style={{ fontSize: 40 }}>{icon}</Text>
      </View>
      <Text style={[TYPE.h4, { color: COLORS.text.primary, textAlign: 'center', marginBottom: SPACE.sm }]}>
        {title}
      </Text>
      <Text style={[TYPE.bodyMD, { color: COLORS.text.tertiary, textAlign: 'center', marginBottom: actionLabel ? SPACE['2xl'] : 0, maxWidth: 280 }]}>
        {description}
      </Text>
      {actionLabel && onAction && (
        <Button title={actionLabel} onPress={onAction} variant="outline" size="sm" fullWidth={false} />
      )}
    </Animated.View>
  );
}

interface NetworkBannerProps { visible: boolean; }

export function NetworkBanner({ visible }: NetworkBannerProps) {
  if (!visible) return null;
  return (
    <Animated.View
      entering={FadeInUp.duration(300)}
      style={{
        backgroundColor: COLORS.secondarySubtle,
        paddingVertical: SPACE.sm,
        paddingHorizontal: SPACE.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACE.sm,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,184,0,0.15)',
      }}
      accessibilityRole="alert"
      accessibilityLabel="No internet connection — working offline"
    >
      <Text style={{ fontSize: 14 }}>📡</Text>
      <Text style={[TYPE.labelSM, { color: COLORS.secondary }]}>No internet — working offline</Text>
    </Animated.View>
  );
}

interface RetryCardProps { message?: string; onRetry: () => void; }

export function RetryCard({ message = 'Something went wrong', onRetry }: RetryCardProps) {
  return (
    <View
      style={{
        backgroundColor: COLORS.dangerSubtle,
        borderRadius: RADIUS.lg,
        padding: SPACE.cardPadding,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,68,68,0.15)',
      }}
      accessibilityRole="alert"
      accessibilityLabel={`Error: ${message}. Tap retry to try again.`}
    >
      <Text style={{ fontSize: 24, marginBottom: SPACE.sm }}>⚠️</Text>
      <Text style={[TYPE.bodyMD, { color: COLORS.text.secondary, textAlign: 'center', marginBottom: SPACE.lg }]}>{message}</Text>
      <Button title="Retry" onPress={onRetry} variant="outline" size="sm" fullWidth={false} />
    </View>
  );
}
