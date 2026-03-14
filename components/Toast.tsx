import React, { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react';
import { View, Text, Pressable, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  runOnJS,
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideOutUp,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants';

// ── Types ─────────────────────────────────────────────────────────────

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastData {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  showToast: (toast: Omit<ToastData, 'id'>) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

// ── Context ───────────────────────────────────────────────────────────

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// ── Provider ──────────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const timerMap = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timerMap.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timerMap.current.delete(id);
    }
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastData, 'id'>) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const duration = toast.duration ?? 3500;

    // Haptic feedback based on type
    switch (toast.type) {
      case 'success':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'error':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
      case 'warning':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      default:
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const newToast: ToastData = { ...toast, id, duration };

    // Keep max 3 toasts visible
    setToasts(prev => {
      const updated = [...prev, newToast];
      if (updated.length > 3) {
        const removed = updated[0];
        const timer = timerMap.current.get(removed.id);
        if (timer) {
          clearTimeout(timer);
          timerMap.current.delete(removed.id);
        }
        return updated.slice(1);
      }
      return updated;
    });

    // Auto-dismiss
    const timer = setTimeout(() => dismissToast(id), duration);
    timerMap.current.set(id, timer);
  }, [dismissToast]);

  const success = useCallback((title: string, message?: string) => {
    showToast({ type: 'success', title, message });
  }, [showToast]);

  const error = useCallback((title: string, message?: string) => {
    showToast({ type: 'error', title, message });
  }, [showToast]);

  const warning = useCallback((title: string, message?: string) => {
    showToast({ type: 'warning', title, message });
  }, [showToast]);

  const info = useCallback((title: string, message?: string) => {
    showToast({ type: 'info', title, message });
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, warning, info }}>
      {children}
      {/* Toast Container */}
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: 60,
          left: 16,
          right: 16,
          zIndex: 10000,
          gap: 8,
        }}
      >
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={() => dismissToast(toast.id)}
          />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

// ── Toast Item ────────────────────────────────────────────────────────

const TOAST_CONFIG: Record<ToastType, { emoji: string; bgColor: string; borderColor: string; textColor: string }> = {
  success: {
    emoji: '✅',
    bgColor: 'rgba(0,255,135,0.12)',
    borderColor: 'rgba(0,255,135,0.25)',
    textColor: COLORS.primary,
  },
  error: {
    emoji: '❌',
    bgColor: 'rgba(255,68,68,0.12)',
    borderColor: 'rgba(255,68,68,0.25)',
    textColor: COLORS.danger,
  },
  warning: {
    emoji: '⚠️',
    bgColor: 'rgba(255,184,0,0.12)',
    borderColor: 'rgba(255,184,0,0.25)',
    textColor: COLORS.secondary,
  },
  info: {
    emoji: 'ℹ️',
    bgColor: 'rgba(69,183,209,0.12)',
    borderColor: 'rgba(69,183,209,0.25)',
    textColor: '#45B7D1',
  },
};

function ToastItem({ toast, onDismiss }: { toast: ToastData; onDismiss: () => void }) {
  const config = TOAST_CONFIG[toast.type];

  return (
    <Animated.View
      entering={SlideInUp.duration(300).springify().damping(14)}
      exiting={SlideOutUp.duration(200)}
    >
      <Pressable
        onPress={onDismiss}
        accessibilityRole="alert"
        accessibilityLabel={`${toast.type}: ${toast.title}${toast.message ? `. ${toast.message}` : ''}`}
      >
        <View
          style={{
            backgroundColor: COLORS.dark700,
            borderRadius: 16,
            padding: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            borderWidth: 1.5,
            borderColor: config.borderColor,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <Text style={{ fontSize: 20 }}>{config.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 14,
                fontWeight: '800',
                color: config.textColor,
                letterSpacing: -0.2,
              }}
              numberOfLines={1}
            >
              {toast.title}
            </Text>
            {toast.message && (
              <Text
                style={{
                  fontSize: 13,
                  color: COLORS.white50,
                  marginTop: 2,
                  lineHeight: 18,
                }}
                numberOfLines={2}
              >
                {toast.message}
              </Text>
            )}
          </View>
          <Text
            style={{ fontSize: 12, color: COLORS.white30, padding: 4 }}
            accessibilityLabel="Dismiss notification"
          >
            ✕
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────

export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
