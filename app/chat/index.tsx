import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInUp,
  FadeIn,
  FadeInLeft,
  FadeInRight,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants';
import { useApp } from '@/contexts/AppContext';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useToast } from '@/components/Toast';
import { sendChatMessage } from '@/lib/openrouter';
import { NetworkBanner } from '@/components/EmptyState';
import { sanitizeText, validateChatMessage } from '@/lib/validation';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rateLimit';
import { logger } from '@/lib/logger';
import { Message } from '@/types';

const log = logger('ChatScreen');

export default function ChatScreen() {
  const params = useLocalSearchParams<{ sos?: string }>();
  const isSOS = params.sos === 'true';
  const { profile, messages, addMessage, streakDays } = useApp();
  const { isConnected } = useNetworkStatus();
  const toast = useToast();
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  // Auto-send SOS message on mount (only once)
  useEffect(() => {
    if (isSOS && profile && !sosSent) {
      setSosSent(true);
      handleSend('I\'m having a strong urge right now. I need help.', true);
    }
  }, [isSOS, profile]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 150);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);

  const handleSend = async (overrideText?: string, forceSOS?: boolean) => {
    const rawText = overrideText || inputText.trim();
    if (!rawText || !profile || isLoading) return;

    // Validate message
    const validation = validateChatMessage(rawText);
    if (!validation.valid) {
      toast.warning('Invalid message', validation.error);
      return;
    }

    // Rate limit
    const sos = forceSOS || isSOS;
    const rateLimitKey = sos ? 'sos_message' : 'chat_message';
    const rateLimitConfig = sos ? RATE_LIMITS.SOS_MESSAGE : RATE_LIMITS.CHAT_MESSAGE;
    const rateCheck = checkRateLimit(rateLimitKey, rateLimitConfig);

    if (!rateCheck.allowed) {
      const waitSecs = Math.ceil(rateCheck.retryAfterMs / 1000);
      toast.warning('Slow down', `Please wait ${waitSecs}s before sending another message.`);
      log.warn('Chat rate limited', { key: rateLimitKey, retryAfterMs: rateCheck.retryAfterMs });
      return;
    }

    // Sanitize input
    const text = sanitizeText(rawText, 2000);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInputText('');
    Keyboard.dismiss();
    setIsLoading(true);

    // Add user message
    const userMessage: Message = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      user_id: profile.id,
      role: 'user',
      content: text,
      is_sos: sos,
      created_at: new Date().toISOString(),
    };
    await addMessage(userMessage);
    scrollToBottom();

    try {
      const history = [...messages, userMessage].map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

      const response = await sendChatMessage(history, profile, streakDays, sos);

      const assistantMessage: Message = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}_resp`,
        user_id: profile.id,
        role: 'assistant',
        content: response,
        is_sos: sos,
        created_at: new Date().toISOString(),
      };
      await addMessage(assistantMessage);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      log.debug('Chat message exchanged');
    } catch (error) {
      log.error('Chat error', error);
      const errorMessage: Message = {
        id: `msg_${Date.now()}_err`,
        user_id: profile.id,
        role: 'assistant',
        content: 'I\'m having trouble connecting right now, but I\'m still here for you. Take a deep breath — you\'re doing great. 💚',
        is_sos: false,
        created_at: new Date().toISOString(),
      };
      await addMessage(errorMessage);
      toast.error('Connection issue', 'AI response failed but a fallback was provided');
    } finally {
      setIsLoading(false);
      scrollToBottom();
    }
  };

  const quickReplies = isSOS
    ? [
        { text: 'I\'m struggling right now', emoji: '😰' },
        { text: 'I need a distraction', emoji: '🎯' },
        { text: 'Breathing exercise please', emoji: '🌬️' },
        { text: 'Remind me why I quit', emoji: '💡' },
      ]
    : [
        { text: 'How am I doing?', emoji: '📊' },
        { text: 'I need motivation', emoji: '💪' },
        { text: 'Let\'s check in', emoji: '✏️' },
        { text: 'I\'m feeling grateful', emoji: '🙏' },
        { text: 'I had a tough day', emoji: '😔' },
      ];

  const sendButtonScale = useSharedValue(1);
  const sendButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendButtonScale.value }],
  }));

  return (
    <LinearGradient colors={[COLORS.dark900, '#0D1B2A', COLORS.dark800]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 14,
            borderBottomWidth: 1,
            borderBottomColor: 'rgba(255,255,255,0.06)',
            gap: 12,
          }}
        >
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={{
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

          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: isSOS ? 'rgba(255,68,68,0.15)' : 'rgba(0,255,135,0.12)',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1.5,
              borderColor: isSOS ? 'rgba(255,68,68,0.3)' : 'rgba(0,255,135,0.2)',
            }}
            accessibilityElementsHidden
          >
            <Text style={{ fontSize: 22 }}>{isSOS ? '🆘' : '🤖'}</Text>
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={{ fontSize: 16, fontWeight: '800', color: COLORS.white, letterSpacing: -0.2 }}
              accessibilityRole="header"
            >
              {isSOS ? 'SOS Support' : 'QuitBuddy AI'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 }}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: isConnected ? COLORS.primary : COLORS.secondary,
                }}
                accessibilityElementsHidden
              />
              <Text style={{ fontSize: 12, color: isSOS ? COLORS.danger : COLORS.white50, fontWeight: '500' }}>
                {isSOS ? 'Immediate urge support' : isConnected ? 'Online' : 'Offline mode'}
              </Text>
            </View>
          </View>
        </View>

        {/* SOS Banner */}
        {isSOS && (
          <Animated.View entering={FadeIn.duration(300)}>
            <LinearGradient
              colors={['rgba(255,68,68,0.15)', 'transparent']}
              style={{ paddingHorizontal: 16, paddingVertical: 10 }}
            >
              <Text
                style={{ fontSize: 13, color: COLORS.danger, textAlign: 'center', fontWeight: '700', letterSpacing: 0.3 }}
                accessibilityRole="alert"
              >
                🔴 SOS MODE — I'm here to help you through this
              </Text>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Offline banner */}
        <NetworkBanner visible={!isConnected} />

        {/* Messages */}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 16,
              gap: 8,
              flexGrow: 1,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            accessibilityRole="list"
            accessibilityLabel="Chat messages"
          >
            {/* Welcome message */}
            {messages.length === 0 && !isSOS && (
              <Animated.View entering={FadeIn.duration(600)} style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 12 }}>
                <View
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: 'rgba(0,255,135,0.1)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 20,
                    borderWidth: 2,
                    borderColor: 'rgba(0,255,135,0.15)',
                  }}
                  accessibilityElementsHidden
                >
                  <Text style={{ fontSize: 40 }}>🤖</Text>
                </View>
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
                  Hey{profile?.display_name ? `, ${profile.display_name}` : ''}! 👋
                </Text>
                <Text
                  style={{
                    fontSize: 15,
                    color: COLORS.white50,
                    textAlign: 'center',
                    lineHeight: 24,
                  }}
                >
                  I'm your AI accountability partner. I'm here to support you 24/7.{'\n\n'}
                  Ask me anything, vent, or just check in.
                </Text>
              </Animated.View>
            )}

            {/* Chat messages */}
            {messages.map((message, index) => (
              <ChatBubble key={message.id} message={message} index={index} />
            ))}

            {/* Typing indicator */}
            {isLoading && <TypingIndicator />}
          </ScrollView>

          {/* Quick Replies */}
          {messages.length === 0 && !isLoading && (
            <Animated.View entering={FadeInUp.delay(200).duration(400)}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 8 }}
                accessibilityRole="toolbar"
                accessibilityLabel="Quick reply suggestions"
              >
                {quickReplies.map((reply, index) => (
                  <Animated.View key={index} entering={FadeInUp.delay(300 + index * 50).duration(300)}>
                    <Pressable
                      onPress={() => handleSend(reply.text)}
                      disabled={isLoading}
                      accessibilityRole="button"
                      accessibilityLabel={reply.text}
                      style={({ pressed }) => ({
                        backgroundColor: pressed ? 'rgba(0,255,135,0.1)' : COLORS.glassLight,
                        borderRadius: 20,
                        paddingVertical: 10,
                        paddingHorizontal: 16,
                        borderWidth: 1,
                        borderColor: COLORS.white10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      })}
                    >
                      <Text style={{ fontSize: 14 }} accessibilityElementsHidden>{reply.emoji}</Text>
                      <Text style={{ fontSize: 13, color: COLORS.white70, fontWeight: '500' }}>{reply.text}</Text>
                    </Pressable>
                  </Animated.View>
                ))}
              </ScrollView>
            </Animated.View>
          )}

          {/* Input Area */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              paddingHorizontal: 12,
              paddingVertical: 12,
              paddingBottom: Platform.OS === 'ios' ? 12 : 12,
              borderTopWidth: 1,
              borderTopColor: 'rgba(255,255,255,0.06)',
              gap: 8,
              backgroundColor: COLORS.dark800,
            }}
          >
            <TextInput
              ref={inputRef}
              value={inputText}
              onChangeText={(text) => setInputText(text.slice(0, 2000))}
              placeholder={isSOS ? "Tell me what you're feeling..." : 'Message your buddy...'}
              placeholderTextColor={COLORS.white30}
              multiline
              maxLength={2000}
              accessibilityLabel="Chat message input"
              accessibilityHint="Type your message and press the send button"
              style={{
                flex: 1,
                backgroundColor: COLORS.glassLight,
                borderRadius: 22,
                paddingHorizontal: 18,
                paddingVertical: 12,
                fontSize: 15,
                color: COLORS.white,
                maxHeight: 120,
                borderWidth: 1,
                borderColor: COLORS.white10,
                lineHeight: 21,
              }}
              onFocus={scrollToBottom}
            />
            <Pressable
              onPress={() => handleSend()}
              onPressIn={() => {
                sendButtonScale.value = withSpring(0.9, { damping: 15, stiffness: 300 });
              }}
              onPressOut={() => {
                sendButtonScale.value = withSpring(1, { damping: 15, stiffness: 300 });
              }}
              disabled={!inputText.trim() || isLoading}
              accessibilityRole="button"
              accessibilityLabel="Send message"
              accessibilityState={{ disabled: !inputText.trim() || isLoading }}
            >
              <Animated.View
                style={[
                  sendButtonStyle,
                  {
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                    backgroundColor: inputText.trim() && !isLoading
                      ? COLORS.primary
                      : COLORS.glassLight,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: inputText.trim() ? COLORS.primary : 'transparent',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: inputText.trim() ? 0.3 : 0,
                    shadowRadius: 6,
                    elevation: inputText.trim() ? 3 : 0,
                  },
                ]}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color={COLORS.white50} />
                ) : (
                  <Text
                    style={{
                      fontSize: 20,
                      color: inputText.trim() ? COLORS.dark900 : COLORS.white30,
                      fontWeight: '800',
                    }}
                    accessibilityElementsHidden
                  >
                    ↑
                  </Text>
                )}
              </Animated.View>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function ChatBubble({ message, index }: { message: Message; index: number }) {
  const isUser = message.role === 'user';
  const isSOS = message.is_sos;

  // Parse simple markdown-like formatting
  const renderContent = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <Text key={i} style={{ fontWeight: '800' }}>
            {part.slice(2, -2)}
          </Text>
        );
      }
      return <Text key={i}>{part}</Text>;
    });
  };

  const entering = isUser
    ? FadeInRight.delay(Math.min(index * 30, 150)).duration(300).springify()
    : FadeInLeft.delay(Math.min(index * 30, 150)).duration(300).springify();

  return (
    <Animated.View
      entering={entering}
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        maxWidth: '82%',
      }}
      accessibilityRole="text"
      accessibilityLabel={`${isUser ? 'You' : 'QuitBuddy'}: ${message.content}`}
    >
      <View
        style={{
          backgroundColor: isUser
            ? COLORS.primary
            : isSOS
            ? 'rgba(255,68,68,0.1)'
            : COLORS.glassMedium,
          borderRadius: 20,
          borderTopRightRadius: isUser ? 6 : 20,
          borderTopLeftRadius: isUser ? 20 : 6,
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderWidth: isSOS && !isUser ? 1 : 0,
          borderColor: 'rgba(255,68,68,0.25)',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 1,
        }}
      >
        <Text
          style={{
            fontSize: 15,
            color: isUser ? COLORS.dark900 : COLORS.white,
            lineHeight: 23,
            fontWeight: isUser ? '500' : '400',
          }}
        >
          {renderContent(message.content)}
        </Text>
      </View>
      <Text
        style={{
          fontSize: 11,
          color: COLORS.white30,
          marginTop: 4,
          alignSelf: isUser ? 'flex-end' : 'flex-start',
          paddingHorizontal: 6,
          fontVariant: ['tabular-nums'],
        }}
        accessibilityElementsHidden
      >
        {new Date(message.created_at).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </Text>
    </Animated.View>
  );
}

function TypingIndicator() {
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      style={{
        alignSelf: 'flex-start',
        maxWidth: '60%',
      }}
      accessibilityRole="alert"
      accessibilityLabel="QuitBuddy is typing"
    >
      <View
        style={{
          backgroundColor: COLORS.glassMedium,
          borderRadius: 20,
          borderTopLeftRadius: 6,
          paddingHorizontal: 18,
          paddingVertical: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        }}
      >
        {[0, 1, 2].map((i) => (
          <TypingDot key={i} delay={i * 200} />
        ))}
      </View>
    </Animated.View>
  );
}

function TypingDot({ delay }: { delay: number }) {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const cycle = ((now + delay) % 1200) / 1200;
      opacity.value = 0.3 + Math.sin(cycle * Math.PI) * 0.7;
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        style,
        {
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: COLORS.primary,
        },
      ]}
    />
  );
}
