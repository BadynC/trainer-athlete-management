import { useEffect, useRef, useState } from 'react';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import * as Speech from 'expo-speech';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AppButton,
  EmptyState,
  ErrorNotice,
  Notice,
  Page,
  PageHeader,
  Surface,
  TextField,
} from '../../components/ui';
import { createId } from '../../data/database';
import { buildCoachContext, isCoachConfigured, requestCoachReply } from '../../services/coach';
import { useAppData } from '../../state/AppDataProvider';
import { colors, radius, spacing } from '../../theme';
import type { CoachMessage } from '../../types';

interface BrowserSpeechResult {
  transcript: string;
}

interface BrowserSpeechResultEvent extends Event {
  resultIndex: number;
  results: ArrayLike<ArrayLike<BrowserSpeechResult>>;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: BrowserSpeechResultEvent) => void) | null;
  onerror: ((event: Event & { error?: string; message?: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
};

const suggestions = [
  'Help me plan a balanced 30-minute session.',
  'What should I consider when returning after a rest day?',
  'How can I make my warm-up more consistent?',
];

export default function CoachScreen() {
  const { snapshot, error: dataError, refresh, saveCoachMessage, clearCoachHistory } = useAppData();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryContent, setRetryContent] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [recognizing, setRecognizing] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [ephemeralMessages, setEphemeralMessages] = useState<CoachMessage[]>([]);
  const sendingRef = useRef(false);
  const speechBaseRef = useRef('');
  const browserRecognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const messages = [...(snapshot?.coachMessages ?? []), ...ephemeralMessages];

  useSpeechRecognitionEvent('start', () => {
    setRecognizing(true);
    setVoiceError(null);
  });
  useSpeechRecognitionEvent('end', () => setRecognizing(false));
  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript?.trim();
    if (transcript) {
      setDraft([speechBaseRef.current, transcript].filter(Boolean).join(' ').slice(0, 2000));
      setVoiceError(null);
    }
  });
  useSpeechRecognitionEvent('error', (event) => {
    setRecognizing(false);
    setVoiceError(event.message || 'Speech recognition stopped. Check microphone and speech permissions.');
  });

  useEffect(
    () => () => {
      if (Platform.OS !== 'web') {
        ExpoSpeechRecognitionModule.abort();
      } else {
        browserRecognitionRef.current?.abort();
        browserRecognitionRef.current = null;
      }
      void Speech.stop();
    },
    [],
  );

  async function startVoiceInput() {
    setVoiceError(null);
    speechBaseRef.current = draft.trim();
    if (Platform.OS === 'web') {
      const speechWindow = window as SpeechRecognitionWindow;
      const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      if (!Recognition) {
        setVoiceError('Voice dictation is not supported in this browser. You can still type your message.');
        return;
      }
      try {
        const recognition = new Recognition();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.onstart = () => {
          setRecognizing(true);
          setVoiceError(null);
        };
        recognition.onresult = (event) => {
          const transcript = Array.from(
            { length: event.results.length },
            (_, index) => event.results[index]?.[0]?.transcript ?? '',
          )
            .join(' ')
            .trim();
          if (transcript) {
            setDraft([speechBaseRef.current, transcript].filter(Boolean).join(' ').slice(0, 2000));
            setVoiceError(null);
          }
        };
        recognition.onerror = (event) => {
          setRecognizing(false);
          setVoiceError(event.message || `Browser voice dictation stopped${event.error ? ` (${event.error})` : ''}. You can type your message instead.`);
        };
        recognition.onend = () => {
          setRecognizing(false);
          if (browserRecognitionRef.current === recognition) {
            browserRecognitionRef.current = null;
          }
        };
        browserRecognitionRef.current = recognition;
        recognition.start();
      } catch (recognitionError) {
        browserRecognitionRef.current = null;
        setRecognizing(false);
        setVoiceError(
          recognitionError instanceof Error
            ? recognitionError.message
            : 'Browser voice dictation could not start. Check microphone permission and try again.',
        );
      }
      return;
    }

    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setVoiceError('Microphone and speech-recognition permissions are needed for voice input.');
        return;
      }
      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false,
        addsPunctuation: true,
      });
    } catch (permissionError) {
      setVoiceError(
        permissionError instanceof Error
          ? permissionError.message
          : 'Voice input could not start on this device.',
      );
    }
  }

  async function stopVoiceInput() {
    if (Platform.OS === 'web') {
      try {
        browserRecognitionRef.current?.stop();
      } catch (stopError) {
        setRecognizing(false);
        setVoiceError(
          stopError instanceof Error ? stopError.message : 'Voice dictation could not be stopped.',
        );
      }
      return;
    }
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch (stopError) {
      setRecognizing(false);
      setVoiceError(
        stopError instanceof Error ? stopError.message : 'Voice input could not be stopped.',
      );
    }
  }

  async function sendMessage(text = draft, retryExisting = false) {
    const content = text.trim();
    if (!isCoachConfigured || !content || sendingRef.current || !snapshot) return;

    sendingRef.current = true;
    setSending(true);
    setError(null);
    setRetryContent(null);
    if (recognizing) await stopVoiceInput();

    let conversation = [...snapshot.coachMessages, ...ephemeralMessages];
    if (!retryExisting) {
      const userMessage: CoachMessage = {
        id: createId('coach'),
        role: 'user',
        content,
        createdAt: new Date().toISOString(),
      };
      if (!(await saveCoachMessage(userMessage))) {
        setError(dataError ?? 'Your message could not be saved, so it was not sent.');
        sendingRef.current = false;
        setSending(false);
        return;
      }
      conversation = [...conversation, userMessage];
      setDraft('');
    }

    try {
      const reply = await requestCoachReply(
        conversation.slice(-20).map(({ role, content: messageContent }) => ({
          role,
          content: messageContent,
        })),
        buildCoachContext(snapshot),
      );
      const assistantMessage: CoachMessage = {
        id: createId('coach'),
        role: 'assistant',
        content: reply,
        createdAt: new Date().toISOString(),
      };
      if (await saveCoachMessage(assistantMessage)) {
        setEphemeralMessages([]);
      } else {
        setEphemeralMessages((current) => [...current, assistantMessage]);
        setError('The coach replied, but the answer could not be saved. It will remain visible until you leave this screen.');
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The coach request failed. Check your connection and try again.',
      );
      setRetryContent(content);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  async function speakMessage(message: CoachMessage) {
    setSpeechError(null);
    try {
      if (speakingId === message.id) {
        await Speech.stop();
        setSpeakingId(null);
        return;
      }
      await Speech.stop();
      setSpeakingId(message.id);
      Speech.speak(message.content, {
        language: 'en-US',
        onDone: () => setSpeakingId(null),
        onStopped: () => setSpeakingId(null),
        onError: (speechFailure) => {
          setSpeakingId(null);
          setSpeechError(speechFailure.message || 'The spoken reply could not be played.');
        },
      });
    } catch (speechFailure) {
      setSpeakingId(null);
      setSpeechError(
        speechFailure instanceof Error ? speechFailure.message : 'The spoken reply could not be played.',
      );
    }
  }

  async function clearHistory() {
    const cleared = await clearCoachHistory();
    if (cleared) {
      setEphemeralMessages([]);
      setConfirmClear(false);
      setRetryContent(null);
      setError(null);
    } else {
      setError(dataError ?? 'Coach history could not be cleared.');
    }
  }

  if (!snapshot) {
    return (
      <Page>
        {dataError ? (
          <ErrorNotice message={dataError} onRetry={() => void refresh()} />
        ) : (
          <Text style={styles.pendingText}>Loading saved coach messages…</Text>
        )}
      </Page>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.keyboardRoot} behavior="padding">
      <Page>
        <PageHeader
          title="AI Coach"
          subtitle="A real connection, never a canned answer."
          trailing={
            messages.length > 0 ? (
              <AppButton variant="quiet" onPress={() => setConfirmClear(true)}>
                Clear
              </AppButton>
            ) : null
          }
        />

        {!isCoachConfigured ? (
          <Surface style={styles.configSurface}>
            <Text style={styles.statusLine}>SERVICE NOT CONNECTED</Text>
            <Text style={styles.configTitle}>Your coach needs a secure endpoint.</Text>
            <Text style={styles.configBody}>
              Set EXPO_PUBLIC_COACH_API_URL in the mobile environment and configure OPENAI_API_KEY
              and OPENAI_MODEL on the server. No simulated answers are shown while it is offline.
            </Text>
          </Surface>
        ) : (
          <Surface style={styles.configSurface}>
            <Text style={styles.statusLine}>ENDPOINT CONFIGURED</Text>
            <Text style={styles.configBody}>
              Replies come from the configured Arcform server. The server receives this conversation plus
              your recent logged sessions, upcoming schedule, weekly goal, and favorite movements.
            </Text>
          </Surface>
        )}

        {dataError || error ? (
          <ErrorNotice
            message={error ?? dataError ?? ''}
            onRetry={
              retryContent
                ? () => void sendMessage(retryContent, true)
                : dataError
                  ? () => void refresh()
                  : undefined
            }
          />
        ) : null}
        {voiceError ? <ErrorNotice message={voiceError} /> : null}
        {speechError ? <ErrorNotice message={speechError} /> : null}

        {confirmClear ? (
          <Surface style={styles.clearSurface}>
            <Text style={styles.configTitle}>Clear saved coach history?</Text>
            <Text style={styles.configBody}>This removes the locally saved conversation from this device.</Text>
            <View style={styles.clearActions}>
              <AppButton variant="secondary" style={styles.clearAction} onPress={() => setConfirmClear(false)}>
                Keep history
              </AppButton>
              <AppButton variant="danger" style={styles.clearAction} onPress={() => void clearHistory()}>
                Clear history
              </AppButton>
            </View>
          </Surface>
        ) : null}

        <View style={styles.conversation}>
          {messages.length === 0 ? (
            <EmptyState
              title={isCoachConfigured ? 'Start with a useful question.' : 'No coach replies yet.'}
              detail={
                isCoachConfigured
                  ? 'Ask about your training history, scheduled sessions, movement options, or how to make a routine easier to follow.'
                  : 'Connect a secure coach service to use this space. Example prompts do not generate answers.'
              }
            />
          ) : (
            messages.map((message) => (
              <View
                key={message.id}
                style={[
                  styles.message,
                  message.role === 'user' ? styles.userMessage : styles.assistantMessage,
                ]}
                accessibilityLabel={`${message.role === 'user' ? 'You' : 'Coach'}: ${message.content}`}
              >
                <Text style={styles.messageRole}>{message.role === 'user' ? 'YOU' : 'COACH'}</Text>
                <Text style={styles.messageText}>{message.content}</Text>
                {message.role === 'assistant' ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={speakingId === message.id ? 'Stop spoken reply' : 'Speak coach reply'}
                    onPress={() => void speakMessage(message)}
                    style={styles.speakButton}
                  >
                    <Text style={styles.speakLabel}>
                      {speakingId === message.id ? 'Stop audio' : 'Speak reply'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
          {sending ? (
            <View style={styles.pending}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.pendingText}>Waiting for the coach service…</Text>
            </View>
          ) : null}
        </View>

        {messages.length === 0 ? (
          <View style={styles.suggestionBlock}>
            <Text style={styles.suggestionTitle}>TRY ASKING</Text>
            {suggestions.map((suggestion) => (
              <Pressable
                key={suggestion}
                accessibilityRole="button"
                disabled={!isCoachConfigured || sending}
                onPress={() => void sendMessage(suggestion)}
                style={[styles.suggestion, (!isCoachConfigured || sending) && styles.suggestionDisabled]}
              >
                <Text style={styles.suggestionText}>{suggestion}</Text>
                <Text style={styles.suggestionArrow}>↗</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.composer}>
          <TextField
            accessibilityLabel="Message the AI coach"
            value={draft}
            onChangeText={setDraft}
            placeholder={isCoachConfigured ? 'Write or dictate a message…' : 'Connect the coach service first'}
            editable={!sending}
            multiline
            maxLength={2000}
            inputStyle={styles.messageInput}
            style={styles.composerField}
          />
          <AppButton
            variant="secondary"
            disabled={sending}
            style={styles.voiceButton}
            onPress={() => void (recognizing ? stopVoiceInput() : startVoiceInput())}
            accessibilityLabel={recognizing ? 'Stop voice input' : 'Start voice input'}
          >
            {recognizing ? 'Stop mic' : 'Voice'}
          </AppButton>
          <AppButton
            disabled={!isCoachConfigured || !draft.trim() || sending || recognizing}
            style={styles.sendButton}
            onPress={() => void sendMessage()}
            accessibilityLabel="Send message to AI coach"
          >
            Send
          </AppButton>
        </View>
        {Platform.OS === 'web' ? (
          <Notice>
            Voice dictation requires a supported browser and microphone permission. Audio may be processed by
            your browser or its speech provider; Arcform does not save recordings. Review the transcript; text is
            sent to the configured coach service only when you tap Send.
          </Notice>
        ) : (
          <Notice>
            Voice recognition uses the device&apos;s speech service and requires permission; the operating system
            may process the audio. Arcform does not save voice recordings. Review the transcript; its text is sent
            with your conversation to the configured coach endpoint only when you tap Send.
          </Notice>
        )}
        <Text style={styles.coachDisclaimer}>
          {Platform.OS === 'web'
            ? 'Saved chat stays in this browser’s local storage.'
            : 'Saved chat stays in this device’s local database.'}{' '}
          Coaching is informational, not medical care.
          Stop if an activity causes pain and seek a qualified professional when needed.
        </Text>
      </Page>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardRoot: {
    flex: 1,
    backgroundColor: colors.background,
  },
  configSurface: {
    gap: spacing.sm,
    backgroundColor: '#0E151D',
  },
  statusLine: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  configTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  configBody: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
  },
  clearSurface: {
    gap: spacing.sm,
  },
  clearActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  clearAction: {
    flexGrow: 1,
  },
  conversation: {
    gap: spacing.md,
  },
  message: {
    maxWidth: '92%',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accentDim,
    borderWidth: 1,
    borderColor: '#22506D',
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  messageRole: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  messageText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  speakButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
  },
  speakLabel: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  pending: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pendingText: {
    color: colors.muted,
    fontSize: 13,
  },
  suggestionBlock: {
    gap: spacing.xs,
  },
  suggestionTitle: {
    color: colors.subtle,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  suggestion: {
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  suggestionDisabled: {
    opacity: 0.52,
  },
  suggestionText: {
    flex: 1,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  suggestionArrow: {
    color: colors.accent,
    fontSize: 16,
    paddingHorizontal: spacing.xs,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  composerField: {
    flex: 1,
    minWidth: 0,
  },
  messageInput: {
    minHeight: 48,
    maxHeight: 120,
    textAlignVertical: 'center',
  },
  voiceButton: {
    minWidth: 64,
    paddingHorizontal: spacing.xs,
  },
  sendButton: {
    minWidth: 68,
    paddingHorizontal: spacing.xs,
  },
  coachDisclaimer: {
    color: colors.subtle,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
});
