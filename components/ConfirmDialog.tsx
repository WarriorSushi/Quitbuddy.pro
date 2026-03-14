import React from 'react';
import { View, Text, Modal, Pressable } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants';
import { Button } from './Button';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'default';
  icon?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

/**
 * A production-grade confirmation dialog for destructive actions.
 * Uses modal overlay with animated entrance and proper accessibility.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  icon,
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmDialogProps) {
  const variantConfig = {
    danger: {
      iconDefault: '⚠️',
      iconBg: 'rgba(255,68,68,0.15)',
      iconBorder: 'rgba(255,68,68,0.3)',
      buttonVariant: 'danger' as const,
    },
    warning: {
      iconDefault: '⚡',
      iconBg: 'rgba(255,184,0,0.15)',
      iconBorder: 'rgba(255,184,0,0.3)',
      buttonVariant: 'secondary' as const,
    },
    default: {
      iconDefault: '💡',
      iconBg: 'rgba(0,255,135,0.12)',
      iconBorder: 'rgba(0,255,135,0.2)',
      buttonVariant: 'primary' as const,
    },
  };

  const config = variantConfig[variant];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <Pressable
        onPress={onCancel}
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.7)',
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 32,
        }}
        accessibilityRole="button"
        accessibilityLabel="Close dialog"
      >
        <Pressable
          onPress={() => {}} // Prevent dismiss on content tap
          accessibilityRole="alert"
          accessibilityLabel={`${title}. ${message}`}
        >
          <Animated.View
            entering={ZoomIn.duration(250).springify().damping(14)}
            style={{
              backgroundColor: COLORS.dark800,
              borderRadius: 24,
              padding: 28,
              width: '100%',
              maxWidth: 340,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: COLORS.white10,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.4,
              shadowRadius: 24,
              elevation: 10,
            }}
          >
            {/* Icon */}
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: config.iconBg,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
                borderWidth: 2,
                borderColor: config.iconBorder,
              }}
            >
              <Text style={{ fontSize: 28 }}>{icon || config.iconDefault}</Text>
            </View>

            {/* Title */}
            <Text
              style={{
                fontSize: 20,
                fontWeight: '900',
                color: COLORS.white,
                textAlign: 'center',
                marginBottom: 8,
                letterSpacing: -0.3,
              }}
            >
              {title}
            </Text>

            {/* Message */}
            <Text
              style={{
                fontSize: 15,
                color: COLORS.white50,
                textAlign: 'center',
                lineHeight: 22,
                marginBottom: 28,
              }}
            >
              {message}
            </Text>

            {/* Actions */}
            <View style={{ width: '100%', gap: 10 }}>
              <Button
                title={confirmLabel}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                  onConfirm();
                }}
                variant={config.buttonVariant}
                size="md"
                loading={loading}
                disabled={loading}
              />
              <Button
                title={cancelLabel}
                onPress={onCancel}
                variant="ghost"
                size="md"
                disabled={loading}
              />
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
