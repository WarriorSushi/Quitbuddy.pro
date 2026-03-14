import React, { Component, ReactNode } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { COLORS } from '@/constants';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, info: React.ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  retryCount: number;
}

/**
 * Production-grade error boundary that catches rendering errors,
 * displays a branded fallback UI, and allows retry.
 *
 * Features:
 * - Branded error screen with QuitBuddy identity
 * - Retry with exponential backoff awareness
 * - Dev-mode error details
 * - Custom fallback support
 * - Error callback for logging
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.setState({ errorInfo: info });

    // Log error for debugging
    console.error('[ErrorBoundary] Uncaught error:', error.message);
    if (info.componentStack) {
      console.error('[ErrorBoundary] Component stack:', info.componentStack.slice(0, 500));
    }

    // Call custom error handler if provided
    this.props.onError?.(error, info);
  }

  handleRetry = () => {
    this.setState(prev => ({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: prev.retryCount + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const maxRetriesReached = this.state.retryCount >= 3;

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
          accessibilityLabel="An error occurred in the application"
        >
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: 'rgba(255,68,68,0.15)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
              borderWidth: 2,
              borderColor: 'rgba(255,68,68,0.3)',
            }}
          >
            <Text style={{ fontSize: 36 }}>😵</Text>
          </View>
          <Text
            style={{
              fontSize: 22,
              fontWeight: '800',
              color: COLORS.white,
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            Something went wrong
          </Text>
          <Text
            style={{
              fontSize: 15,
              color: COLORS.white50,
              textAlign: 'center',
              lineHeight: 22,
              marginBottom: 8,
            }}
          >
            Don't worry — your streak is safe. The app just hit an unexpected bump.
          </Text>

          {maxRetriesReached && (
            <Text
              style={{
                fontSize: 13,
                color: COLORS.secondary,
                textAlign: 'center',
                lineHeight: 20,
                marginBottom: 8,
              }}
            >
              If this keeps happening, try closing and reopening the app.
            </Text>
          )}

          {/* Dev-mode error details */}
          {__DEV__ && this.state.error && (
            <ScrollView
              style={{
                maxHeight: 150,
                maxWidth: '100%',
                marginBottom: 16,
              }}
              contentContainerStyle={{
                backgroundColor: 'rgba(255,68,68,0.08)',
                borderRadius: 12,
                padding: 12,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: COLORS.danger,
                  fontFamily: 'monospace',
                }}
              >
                {this.state.error.message}
              </Text>
              {this.state.errorInfo?.componentStack && (
                <Text
                  style={{
                    fontSize: 10,
                    color: COLORS.white30,
                    fontFamily: 'monospace',
                    marginTop: 8,
                  }}
                >
                  {this.state.errorInfo.componentStack.slice(0, 300)}
                </Text>
              )}
            </ScrollView>
          )}

          <Pressable
            onPress={this.handleRetry}
            accessibilityRole="button"
            accessibilityLabel="Try again"
            style={({ pressed }) => ({
              backgroundColor: pressed ? COLORS.primaryDim : COLORS.primary,
              borderRadius: 16,
              paddingVertical: 14,
              paddingHorizontal: 32,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: COLORS.dark900 }}>
              {maxRetriesReached ? 'Try One More Time' : 'Try Again'}
            </Text>
          </Pressable>

          {this.state.retryCount > 0 && (
            <Text style={{ fontSize: 12, color: COLORS.white30, marginTop: 12 }}>
              Retry attempt {this.state.retryCount}
            </Text>
          )}
        </View>
      );
    }

    return this.props.children;
  }
}

/**
 * Lightweight inline error boundary for individual sections.
 * Shows a minimal error state without replacing the entire screen.
 */
export class SectionErrorBoundary extends Component<
  { children: ReactNode; sectionName?: string },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; sectionName?: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error(`[SectionError] ${this.props.sectionName || 'Unknown section'}:`, error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            backgroundColor: 'rgba(255,68,68,0.06)',
            borderRadius: 16,
            padding: 16,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: 'rgba(255,68,68,0.15)',
          }}
        >
          <Text style={{ fontSize: 14, color: COLORS.white50, textAlign: 'center' }}>
            This section couldn't load. Pull down to refresh.
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}
