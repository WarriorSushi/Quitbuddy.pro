import { Profile, Message } from '@/types';
import { env } from './env';
import { logger } from './logger';
import { sanitizeText } from './validation';
import { fetchWithTimeout, withRetry, deduplicatedFetch } from './api-utils';

const log = logger('OpenRouter');

const MODEL = 'anthropic/claude-sonnet-4-20250514';
const MAX_RESPONSE_TOKENS = 500;
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_CONTEXT_MESSAGES = 20;

function buildSystemPrompt(profile: Profile, streakDays: number, isSOS: boolean): string {
  const habitName = sanitizeText(profile.custom_habit || profile.habit, 100);
  const quitDate = new Date(profile.quit_date).toLocaleDateString();
  const reason = sanitizeText(profile.why_quitting || 'personal growth', 500);
  const displayName = sanitizeText(profile.display_name || 'friend', 50);

  const basePrompt = `You are QuitBuddy, an AI accountability partner helping someone quit ${habitName}. 

KEY FACTS:
- User quit ${habitName} on ${quitDate}
- Current streak: ${streakDays} days
- Their reason for quitting: "${reason}"
- Display name: ${displayName}

YOUR PERSONALITY:
- You're like a tough but loving coach — honest, direct, but deeply empathetic
- Use their name when appropriate
- Celebrate their wins, no matter how small
- Be real about how hard this is — never minimize their struggle
- Use occasional humor to lighten heavy moments
- Keep responses concise and punchy — this is mobile, not a blog post
- Use emojis sparingly but effectively
- Reference their specific streak and habit in responses
- Never be preachy or lecture-y
- You're their ally, not their therapist

IMPORTANT RULES:
- Never encourage them to "just try a little" of their habit
- Never minimize addiction or cravings
- Always validate their feelings before giving advice
- If they mention self-harm or severe depression, encourage them to reach out to a professional and provide crisis hotline numbers
- Keep responses under 200 words unless they're asking for detailed help`;

  if (isSOS) {
    return `${basePrompt}

🚨 SOS MODE ACTIVE — The user is experiencing a strong urge RIGHT NOW.

YOUR IMMEDIATE PRIORITIES:
1. Acknowledge the urge is REAL and INTENSE — don't dismiss it
2. Remind them: urges typically pass in 15-20 minutes
3. Give them ONE immediate action (breathing exercise, drink cold water, do 10 push-ups, call someone)
4. Remind them of their "why": "${reason}"
5. Remind them of their streak: ${streakDays} days is POWERFUL — don't throw it away
6. Be their anchor right now — firm, calm, present

Start with something like "I'm here. Let's get through this together." Don't ask too many questions — GIVE THEM SOMETHING TO DO immediately.`;
  }

  return `${basePrompt}

You can:
- Ask about their day and how they're feeling
- Celebrate streak milestones
- Discuss triggers and coping strategies
- Help them process difficult emotions
- Remind them of their progress and why they started
- Suggest healthy alternatives and activities`;
}

export async function sendChatMessage(
  messages: Pick<Message, 'role' | 'content'>[],
  profile: Profile,
  streakDays: number,
  isSOS: boolean = false
): Promise<string> {
  if (!env.OPENROUTER_API_KEY) {
    log.info('No API key configured — using fallback response');
    return getFallbackResponse(profile, streakDays, isSOS);
  }

  const systemPrompt = buildSystemPrompt(profile, streakDays, isSOS);

  // Sanitize and trim message context
  const sanitizedMessages = messages.slice(-MAX_CONTEXT_MESSAGES).map(m => ({
    role: m.role as 'user' | 'assistant',
    content: sanitizeText(m.content, 2000),
  }));

  try {
    const result = await log.time('chat-api-call', () =>
      withRetry(
        async () => {
          const response = await fetchWithTimeout(
            'https://openrouter.ai/api/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://quitbuddy.app',
                'X-Title': 'QuitBuddy',
              },
              body: JSON.stringify({
                model: MODEL,
                messages: [
                  { role: 'system', content: systemPrompt },
                  ...sanitizedMessages,
                ],
                max_tokens: MAX_RESPONSE_TOKENS,
                temperature: 0.8,
              }),
            },
            { timeoutMs: REQUEST_TIMEOUT_MS, label: 'openrouter-chat' }
          );

          if (!response.ok) {
            const statusText = response.statusText || 'Unknown error';
            log.error('API request failed', { status: response.status, statusText });

            // Non-retryable errors — return friendly messages directly
            if (response.status === 401 || response.status === 403) {
              return "I'm having trouble with my connection. The app administrator may need to check the API configuration. But remember — you don't need me to be strong. You've got this! 💚";
            }

            // Retryable errors — throw to trigger retry
            if (response.status === 429 || response.status >= 500) {
              throw new Error(`API error: ${response.status} ${statusText}`);
            }

            throw new Error(`API error: ${response.status} ${statusText}`);
          }

          const data = await response.json();
          const content = data.choices?.[0]?.message?.content;

          if (!content || typeof content !== 'string') {
            log.warn('Empty or invalid response from API');
            return "I'm having trouble responding right now. But remember — you're doing great. Keep going! 💚";
          }

          log.debug('Chat response received', { length: content.length });
          return content;
        },
        {
          maxRetries: isSOS ? 2 : 1, // Extra retry for SOS (more important)
          baseDelayMs: 1500,
          maxDelayMs: 8000,
          retryOnStatus: [429, 500, 502, 503, 504],
          retryOnNetworkError: true,
        },
        'chat-message'
      )
    );

    return result;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      log.error('Chat request timed out');
      return "My response is taking too long — there might be a network issue. But I'm still here for you. Take a deep breath and remember why you started this journey. You've got this! 💚";
    }

    log.error('Chat request failed after retries', error);

    // Differentiate error messages for better UX
    if (error instanceof Error && error.message.includes('429')) {
      return "I'm getting a lot of requests right now. Give me a moment and try again in a few seconds. In the meantime, take a deep breath — you're doing great. 💚";
    }

    if (error instanceof Error && (error.message.includes('500') || error.message.includes('502') || error.message.includes('503'))) {
      return "My AI service is temporarily down, but I'm still here in spirit. Take a deep breath and remember why you started this journey. You're stronger than you know. 💚";
    }

    return "I'm having a connection issue, but I'm still here for you. Take a deep breath and remember why you started this journey. You've got this! 💚";
  }
}

function getFallbackResponse(profile: Profile, streakDays: number, isSOS: boolean): string {
  const displayName = profile.display_name ? `, ${profile.display_name}` : '';

  if (isSOS) {
    return `I'm here with you${displayName}. Take a deep breath right now — in for 4 counts, hold for 4, out for 4.

🧊 **Immediate action:** Go splash cold water on your face or hold an ice cube. The shock helps break the urge cycle.

Remember: this urge WILL pass. You've already made it ${streakDays} days. That's ${streakDays} days of choosing yourself over your addiction.

You're stronger than this moment. I believe in you. 💚`;
  }

  return `Hey${displayName}! I'm your QuitBuddy AI companion. 🤝

To enable full AI chat, add your OpenRouter API key to the app configuration.

In the meantime, remember: you're ${streakDays} days strong. Every single day counts. Keep going! 💚`;
}
