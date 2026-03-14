import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants';
import { Button } from '@/components/Button';
import { useToast } from '@/components/Toast';
import { supabase } from '@/lib/supabase';
import { validateEmail, validatePassword } from '@/lib/validation';
import { checkRateLimit, RATE_LIMITS, resetRateLimit } from '@/lib/rateLimit';
import { logger } from '@/lib/logger';

const log = logger('AuthScreen');

type AuthMode = 'signin' | 'signup';

export default function AuthScreen() {
  const toast = useToast();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const validate = (): boolean => {
    let valid = true;
    setEmailError('');
    setPasswordError('');

    const emailResult = validateEmail(email);
    if (!emailResult.valid) {
      setEmailError(emailResult.error!);
      valid = false;
    }

    const passwordResult = validatePassword(password);
    if (!passwordResult.valid) {
      setPasswordError(passwordResult.error!);
      valid = false;
    }

    return valid;
  };

  const handleAuth = async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Rate limit auth attempts
    const rateCheck = checkRateLimit('auth_attempt', RATE_LIMITS.AUTH_ATTEMPT);
    if (!rateCheck.allowed) {
      const waitSecs = Math.ceil(rateCheck.retryAfterMs / 1000);
      toast.warning(
        'Too many attempts',
        `Please wait ${waitSecs} seconds before trying again.`
      );
      log.warn('Auth rate limited', { retryAfterMs: rateCheck.retryAfterMs });
      return;
    }

    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        resetRateLimit('auth_attempt'); // Clear rate limit on success
        toast.success(
          'Check your email! ✉️',
          "We've sent you a confirmation link. Click it to activate your account."
        );
        setMode('signin');
        log.info('Signup successful');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });
        if (error) throw error;

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        resetRateLimit('auth_attempt'); // Clear rate limit on success
        toast.success('Welcome back!', "You're now signed in.");
        log.info('Signin successful');
        router.replace('/(tabs)');
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Authentication failed. Please try again.';
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      log.error('Auth failed', error);

      // Provide user-friendly error messages
      if (message.includes('Invalid login credentials')) {
        toast.error('Wrong credentials', 'Email or password is incorrect. Please try again.');
      } else if (message.includes('Email not confirmed')) {
        toast.warning('Email not verified', 'Please check your email and click the confirmation link.');
      } else if (message.includes('User already registered')) {
        toast.info('Account exists', 'An account with this email already exists. Try signing in.');
        setMode('signin');
      } else {
        toast.error('Authentication failed', message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toast.info(
      'Coming soon',
      'Google Sign-In requires additional configuration. Use email for now.'
    );
  };

  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 28, justifyContent: 'center' }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Back button */}
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{
                position: 'absolute',
                top: 16,
                left: 0,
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

            {/* Header */}
            <Animated.View entering={FadeIn.duration(600)} style={{ alignItems: 'center', marginBottom: 40 }}>
              <View
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: 'rgba(0,255,135,0.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 20,
                  borderWidth: 2,
                  borderColor: 'rgba(0,255,135,0.2)',
                }}
                accessibilityElementsHidden
              >
                <Text style={{ fontSize: 36 }}>🔐</Text>
              </View>
              <Text
                style={{
                  fontSize: 30,
                  fontWeight: '900',
                  color: COLORS.white,
                  textAlign: 'center',
                  letterSpacing: -0.5,
                }}
                accessibilityRole="header"
              >
                {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
              </Text>
              <Text
                style={{
                  fontSize: 15,
                  color: COLORS.white50,
                  marginTop: 8,
                  textAlign: 'center',
                  lineHeight: 22,
                }}
              >
                {mode === 'signin'
                  ? 'Sign in to sync your progress across devices'
                  : 'Join QuitBuddy to never lose your streak'}
              </Text>
            </Animated.View>

            {/* Form */}
            <Animated.View entering={FadeInUp.delay(200).duration(500)} style={{ gap: 18, marginBottom: 24 }}>
              <View>
                <Text style={{ fontSize: 12, color: COLORS.white50, marginBottom: 6, fontWeight: '700', letterSpacing: 1 }}>
                  EMAIL
                </Text>
                <TextInput
                  value={email}
                  onChangeText={(t) => { setEmail(t.trim()); setEmailError(''); }}
                  placeholder="your@email.com"
                  placeholderTextColor={COLORS.white30}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  editable={!isLoading}
                  accessibilityLabel="Email address"
                  accessibilityHint="Enter your email to sign in or create an account"
                  style={{
                    backgroundColor: COLORS.glassLight,
                    borderRadius: 16,
                    padding: 16,
                    fontSize: 16,
                    color: COLORS.white,
                    borderWidth: 1.5,
                    borderColor: emailError ? COLORS.danger : COLORS.white10,
                  }}
                />
                {emailError ? (
                  <Text
                    style={{ fontSize: 12, color: COLORS.danger, marginTop: 4, fontWeight: '600' }}
                    accessibilityRole="alert"
                  >
                    {emailError}
                  </Text>
                ) : null}
              </View>

              <View>
                <Text style={{ fontSize: 12, color: COLORS.white50, marginBottom: 6, fontWeight: '700', letterSpacing: 1 }}>
                  PASSWORD
                </Text>
                <View style={{ position: 'relative' }}>
                  <TextInput
                    value={password}
                    onChangeText={(t) => { setPassword(t); setPasswordError(''); }}
                    placeholder="••••••••"
                    placeholderTextColor={COLORS.white30}
                    secureTextEntry={!showPassword}
                    autoComplete="password"
                    editable={!isLoading}
                    accessibilityLabel="Password"
                    accessibilityHint="Minimum 6 characters"
                    style={{
                      backgroundColor: COLORS.glassLight,
                      borderRadius: 16,
                      padding: 16,
                      paddingRight: 50,
                      fontSize: 16,
                      color: COLORS.white,
                      borderWidth: 1.5,
                      borderColor: passwordError ? COLORS.danger : COLORS.white10,
                    }}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: 0,
                      bottom: 0,
                      justifyContent: 'center',
                      paddingHorizontal: 4,
                    }}
                  >
                    <Text style={{ fontSize: 18 }}>{showPassword ? '🙈' : '👁️'}</Text>
                  </Pressable>
                </View>
                {passwordError ? (
                  <Text
                    style={{ fontSize: 12, color: COLORS.danger, marginTop: 4, fontWeight: '600' }}
                    accessibilityRole="alert"
                  >
                    {passwordError}
                  </Text>
                ) : null}
              </View>
            </Animated.View>

            {/* Submit */}
            <Animated.View entering={FadeInUp.delay(300).duration(500)} style={{ gap: 12 }}>
              <Button
                title={mode === 'signin' ? 'Sign In' : 'Create Account'}
                onPress={handleAuth}
                loading={isLoading}
                disabled={isLoading}
                variant="primary"
                size="lg"
              />

              {/* Divider */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: COLORS.white10 }} />
                <Text style={{ fontSize: 12, color: COLORS.white30, fontWeight: '600' }}>OR</Text>
                <View style={{ flex: 1, height: 1, backgroundColor: COLORS.white10 }} />
              </View>

              <Button
                title="Continue with Google"
                onPress={handleGoogleAuth}
                variant="outline"
                size="md"
                icon="🔵"
                disabled={isLoading}
              />

              <Pressable
                onPress={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                  setEmailError('');
                  setPasswordError('');
                }}
                disabled={isLoading}
                accessibilityRole="button"
                accessibilityLabel={mode === 'signin' ? "Switch to create account" : "Switch to sign in"}
                style={{ alignItems: 'center', paddingVertical: 14, opacity: isLoading ? 0.5 : 1 }}
              >
                <Text style={{ fontSize: 15, color: COLORS.white50 }}>
                  {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
                  <Text style={{ color: COLORS.primary, fontWeight: '800' }}>
                    {mode === 'signin' ? 'Sign Up' : 'Sign In'}
                  </Text>
                </Text>
              </Pressable>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}
