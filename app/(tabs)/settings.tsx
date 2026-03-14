import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Switch, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, HABITS } from '@/constants';
import { useApp } from '@/contexts/AppContext';
import { useToast } from '@/components/Toast';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { GlassCard } from '@/components/Cards';
import { Button } from '@/components/Button';
import { SectionHeader } from '@/components/Layout';
import { formatMoney } from '@/lib/utils';
import {
  sanitizeText,
  sanitizeDisplayName,
  sanitizeNumericInput,
  validateQuitDate,
  validateCostPerDay,
  validateDisplayName,
} from '@/lib/validation';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rateLimit';
import { logger } from '@/lib/logger';

const log = logger('SettingsScreen');

export default function SettingsScreen() {
  const { profile, setProfile, theme, toggleTheme, resetApp, streakDays, moneySaved, checkins, messages } = useApp();
  const toast = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editName, setEditName] = useState(profile?.display_name || '');
  const [editCost, setEditCost] = useState((profile?.cost_per_day || 0).toString());
  const [editQuitDate, setEditQuitDate] = useState(
    profile?.quit_date ? new Date(profile.quit_date).toISOString().split('T')[0] : ''
  );
  const [editWhy, setEditWhy] = useState(profile?.why_quitting || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Field-level validation errors
  const [nameError, setNameError] = useState('');
  const [dateError, setDateError] = useState('');
  const [costError, setCostError] = useState('');

  if (!profile) return null;

  const habitOption = HABITS.find(h => h.value === profile.habit);

  const handleSave = async () => {
    // Rate limit
    const rateCheck = checkRateLimit('profile_update', RATE_LIMITS.PROFILE_UPDATE);
    if (!rateCheck.allowed) {
      toast.warning('Slow down', 'Too many updates. Please wait a moment.');
      return;
    }

    // Validate all fields
    let hasError = false;
    setNameError('');
    setDateError('');
    setCostError('');

    const nameResult = validateDisplayName(editName);
    if (!nameResult.valid) {
      setNameError(nameResult.error!);
      hasError = true;
    }

    const dateResult = validateQuitDate(editQuitDate);
    if (!dateResult.valid) {
      setDateError(dateResult.error!);
      hasError = true;
    }

    const costResult = validateCostPerDay(editCost);
    if (!costResult.valid) {
      setCostError(costResult.error!);
      hasError = true;
    }

    if (hasError) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsSaving(true);
    try {
      const newDate = new Date(editQuitDate.trim() + 'T00:00:00');
      await setProfile({
        ...profile,
        display_name: sanitizeDisplayName(editName.trim()) || null,
        cost_per_day: parseFloat(editCost) || 0,
        quit_date: newDate.toISOString(),
        why_quitting: sanitizeText(editWhy.trim(), 500) || null,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
      toast.success('Saved!', 'Your details have been updated');
      log.info('Profile updated');
    } catch (err) {
      log.error('Failed to save profile', err);
      toast.error('Save failed', 'Could not save your changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setShowResetDialog(true);
  };

  const confirmReset = async () => {
    setIsResetting(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      await resetApp();
      setShowResetDialog(false);
      router.replace('/onboarding');
    } catch (err) {
      log.error('Failed to reset app', err);
      toast.error('Reset failed', 'Could not reset your data. Please try again.');
      setIsResetting(false);
    }
  };

  const handleExport = async () => {
    const data = {
      profile: {
        habit: profile.habit,
        customHabit: profile.custom_habit,
        quitDate: profile.quit_date,
        costPerDay: profile.cost_per_day,
        whyQuitting: profile.why_quitting,
      },
      stats: {
        streakDays,
        moneySaved: Math.round(moneySaved * 100) / 100,
        totalCheckins: checkins.length,
        totalMessages: messages.length,
      },
      exportedAt: new Date().toISOString(),
    };

    try {
      await Share.share({
        message: `QuitBuddy Export\n\n${JSON.stringify(data, null, 2)}`,
        title: 'QuitBuddy Data Export',
      });
      toast.success('Exported', 'Your data export is ready to share');
    } catch {
      toast.info('Export Data', 'Export was cancelled');
    }
  };

  const handleShareProgress = async () => {
    const habitName = habitOption?.label || profile.custom_habit || 'a habit';
    const message = `🌱 I've been free from ${habitName} for ${streakDays} days using QuitBuddy! ${moneySaved > 0 ? `I've saved ${formatMoney(moneySaved)} so far. ` : ''}Every day counts. 💚`;

    try {
      await Share.share({ message });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // User cancelled — no toast needed
    }
  };

  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          accessibilityRole="scrollbar"
          accessibilityLabel="Settings screen content"
        >
          {/* Header */}
          <Animated.View entering={FadeIn.duration(600)} style={{ paddingTop: 16, marginBottom: 24 }}>
            <Text
              style={{ fontSize: 28, fontWeight: '900', color: COLORS.white, letterSpacing: -0.5 }}
              accessibilityRole="header"
            >
              Settings ⚙️
            </Text>
          </Animated.View>

          {/* Profile Card */}
          <Animated.View entering={FadeInUp.delay(100).duration(500)} style={{ marginBottom: 20 }}>
            <GlassCard gradient>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}
                accessibilityRole="summary"
                accessibilityLabel={`Profile: ${profile.display_name || 'Anonymous'}. Quitting ${habitOption?.label || profile.custom_habit}. Streak: ${streakDays} days.`}
              >
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    backgroundColor: 'rgba(0,255,135,0.12)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2.5,
                    borderColor: 'rgba(0,255,135,0.25)',
                  }}
                >
                  <Text style={{ fontSize: 30 }} accessibilityElementsHidden>{habitOption?.emoji || '✨'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 20, fontWeight: '900', color: COLORS.white, letterSpacing: -0.3 }}>
                    {profile.display_name || 'Anonymous'}
                  </Text>
                  <Text style={{ fontSize: 14, color: COLORS.white50, marginTop: 2 }}>
                    Quitting {habitOption?.label || profile.custom_habit}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
                    <Text style={{ fontSize: 13, color: COLORS.primary, fontWeight: '700' }}>
                      🔥 {streakDays}d
                    </Text>
                    {moneySaved > 0 && (
                      <Text style={{ fontSize: 13, color: COLORS.secondary, fontWeight: '700' }}>
                        💰 {formatMoney(moneySaved)}
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            </GlassCard>
          </Animated.View>

          {/* Share progress */}
          <Animated.View entering={FadeInUp.delay(150).duration(500)} style={{ marginBottom: 20 }}>
            <Button
              title="Share My Progress 🎉"
              onPress={handleShareProgress}
              variant="outline"
              size="sm"
              icon="📤"
            />
          </Animated.View>

          {/* Quit Details */}
          <Animated.View entering={FadeInUp.delay(200).duration(500)} style={{ marginBottom: 20 }}>
            <SectionHeader title="Quit Details" />
            <GlassCard>
              {isEditing ? (
                <View style={{ gap: 16 }}>
                  <EditField
                    label="Display Name"
                    value={editName}
                    onChangeText={(t) => { setEditName(sanitizeDisplayName(t)); setNameError(''); }}
                    placeholder="Your name"
                    error={nameError}
                    maxLength={50}
                  />
                  <EditField
                    label="Quit Date"
                    value={editQuitDate}
                    onChangeText={(t) => { setEditQuitDate(t); setDateError(''); }}
                    placeholder="YYYY-MM-DD"
                    keyboardType="default"
                    error={dateError}
                  />
                  <EditField
                    label="Cost per Day ($)"
                    value={editCost}
                    onChangeText={(t) => { setEditCost(sanitizeNumericInput(t)); setCostError(''); }}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    error={costError}
                  />
                  <EditField
                    label="Why I'm Quitting"
                    value={editWhy}
                    onChangeText={(t) => setEditWhy(sanitizeText(t, 500))}
                    placeholder="My reason..."
                    multiline
                    maxLength={500}
                  />

                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Button
                        title={isSaving ? 'Saving...' : 'Save'}
                        onPress={handleSave}
                        variant="primary"
                        size="sm"
                        loading={isSaving}
                        disabled={isSaving}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        title="Cancel"
                        onPress={() => {
                          setIsEditing(false);
                          setEditName(profile.display_name || '');
                          setEditCost((profile.cost_per_day || 0).toString());
                          setEditQuitDate(new Date(profile.quit_date).toISOString().split('T')[0]);
                          setEditWhy(profile.why_quitting || '');
                          setNameError('');
                          setDateError('');
                          setCostError('');
                        }}
                        variant="ghost"
                        size="sm"
                        disabled={isSaving}
                      />
                    </View>
                  </View>
                </View>
              ) : (
                <View style={{ gap: 14 }}>
                  <DetailRow label="Habit" value={`${habitOption?.emoji || '✨'} ${habitOption?.label || profile.custom_habit || 'Custom'}`} />
                  <Divider />
                  <DetailRow label="Quit Date" value={new Date(profile.quit_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} />
                  <Divider />
                  <DetailRow label="Cost/Day" value={profile.cost_per_day > 0 ? `$${profile.cost_per_day}` : 'Free'} />
                  <Divider />
                  <DetailRow label="Why" value={profile.why_quitting || 'Not set'} />
                  <View style={{ marginTop: 4 }}>
                    <Button title="Edit Details" onPress={() => setIsEditing(true)} variant="outline" size="sm" />
                  </View>
                </View>
              )}
            </GlassCard>
          </Animated.View>

          {/* Preferences */}
          <Animated.View entering={FadeInUp.delay(300).duration(500)} style={{ marginBottom: 20 }}>
            <SectionHeader title="Preferences" />
            <GlassCard>
              <View style={{ gap: 16 }}>
                <ToggleRow
                  icon={theme === 'dark' ? '🌙' : '☀️'}
                  title="Dark Mode"
                  subtitle="Toggle light/dark theme"
                  value={theme === 'dark'}
                  onToggle={() => {
                    toggleTheme();
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                />
                <Divider />
                <ToggleRow
                  icon="🔔"
                  title="Notifications"
                  subtitle="Daily check-in reminders"
                  value={notificationsEnabled}
                  onToggle={() => {
                    setNotificationsEnabled(!notificationsEnabled);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    toast.info(
                      notificationsEnabled ? 'Notifications off' : 'Notifications on',
                      notificationsEnabled ? 'You won\'t receive reminders' : 'You\'ll get daily check-in reminders'
                    );
                  }}
                />
              </View>
            </GlassCard>
          </Animated.View>

          {/* Account */}
          <Animated.View entering={FadeInUp.delay(400).duration(500)} style={{ marginBottom: 20 }}>
            <SectionHeader title="Account" />
            <GlassCard>
              <View style={{ gap: 12 }}>
                <Button
                  title="Sign In / Create Account"
                  onPress={() => router.push('/auth')}
                  variant="outline"
                  size="sm"
                  icon="🔐"
                />
                <Button
                  title="Export My Data"
                  onPress={handleExport}
                  variant="ghost"
                  size="sm"
                  icon="📤"
                />
              </View>
            </GlassCard>
          </Animated.View>

          {/* Danger Zone */}
          <Animated.View entering={FadeInUp.delay(500).duration(500)} style={{ marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <View style={{ width: 4, height: 16, borderRadius: 2, backgroundColor: COLORS.danger }} />
              <Text style={{ fontSize: 14, fontWeight: '800', color: COLORS.danger, letterSpacing: 0.5 }}>
                DANGER ZONE
              </Text>
            </View>
            <GlassCard>
              <Text style={{ fontSize: 13, color: COLORS.white50, marginBottom: 12, lineHeight: 20 }}>
                This will permanently delete your streak of {streakDays} days, all {checkins.length} check-ins, and {messages.length} chat messages.
              </Text>
              <Button
                title="Reset All Data"
                onPress={handleReset}
                variant="danger"
                size="sm"
                icon="⚠️"
              />
            </GlassCard>
          </Animated.View>

          {/* App Info */}
          <Animated.View entering={FadeIn.delay(600).duration(500)}>
            <View style={{ alignItems: 'center', paddingVertical: 24, gap: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: COLORS.white30 }}>🌱 QuitBuddy</Text>
              <Text style={{ fontSize: 12, color: COLORS.white10 }}>Version 1.0.0</Text>
              <Text style={{ fontSize: 11, color: COLORS.white10, marginTop: 8 }}>
                Built with 💚 for your journey to freedom
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>

      {/* Reset Confirmation Dialog */}
      <ConfirmDialog
        visible={showResetDialog}
        title="Reset Everything?"
        message={`This will permanently delete:\n\n• Your ${streakDays}-day streak\n• ${checkins.length} check-ins\n• ${messages.length} chat messages\n• All achievements\n\nThis cannot be undone.`}
        confirmLabel="Reset Everything"
        cancelLabel="Keep My Data"
        variant="danger"
        icon="🗑️"
        onConfirm={confirmReset}
        onCancel={() => setShowResetDialog(false)}
        loading={isResetting}
      />
    </LinearGradient>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}
      accessibilityLabel={`${label}: ${value}`}
    >
      <Text style={{ fontSize: 14, color: COLORS.white50, flex: 1 }}>{label}</Text>
      <Text
        style={{ fontSize: 14, color: COLORS.white, fontWeight: '700', flex: 2, textAlign: 'right' }}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

function EditField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  error,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'decimal-pad' | 'email-address';
  multiline?: boolean;
  error?: string;
  maxLength?: number;
}) {
  return (
    <View>
      <Text style={{ fontSize: 12, color: COLORS.white50, marginBottom: 6, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.white30}
        keyboardType={keyboardType}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        maxLength={maxLength}
        accessibilityLabel={label}
        accessibilityHint={error || placeholder}
        style={{
          backgroundColor: COLORS.glassLight,
          borderRadius: 14,
          padding: 14,
          fontSize: 15,
          color: COLORS.white,
          borderWidth: 1.5,
          borderColor: error ? COLORS.danger : COLORS.white10,
          minHeight: multiline ? 80 : undefined,
        }}
      />
      {error ? (
        <Text style={{ fontSize: 12, color: COLORS.danger, marginTop: 4, fontWeight: '600' }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function ToggleRow({
  icon,
  title,
  subtitle,
  value,
  onToggle,
}: {
  icon: string;
  title: string;
  subtitle: string;
  value: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 20 }} accessibilityElementsHidden>{icon}</Text>
        <View>
          <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.white }}>{title}</Text>
          <Text style={{ fontSize: 12, color: COLORS.white30 }}>{subtitle}</Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: COLORS.white10, true: 'rgba(0,255,135,0.3)' }}
        thumbColor={value ? COLORS.primary : COLORS.white50}
        accessibilityRole="switch"
        accessibilityLabel={`${title}: ${value ? 'on' : 'off'}`}
        accessibilityState={{ checked: value }}
      />
    </View>
  );
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: COLORS.white10 }} />;
}
