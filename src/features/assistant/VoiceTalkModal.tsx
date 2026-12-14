import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioLines, Loader2, Mic, Square, Volume2, VolumeX } from 'lucide-react';
import {
  Button,
  Checkbox,
  MarkdownMessage,
  Modal,
  Select,
  useToast,
} from '../../components/common';
import type { AiChatResponse } from '../../types/assistant';
import { useSpeechSynthesis } from './useSpeechSynthesis';
import { useVoiceInput, type VoiceEnginePreference } from './useVoiceInput';

const voiceEngineOptions: { label: string; value: VoiceEnginePreference }[] = [
  { label: 'Auto (Whisper → Web Speech fallback)', value: 'auto' },
  { label: 'Groq Whisper (whisper-large-v3-turbo)', value: 'groq' },
  { label: 'OpenAI Whisper (whisper-1)', value: 'openai' },
  { label: 'Web Speech API (Browser)', value: 'browser' },
];

export interface VoiceTalkModalProps {
  open: boolean;
  onClose: () => void;
  hasWhisperProvider: boolean;
  aiProviderConfigId?: string;
  onSendMessage: (text: string) => Promise<AiChatResponse>;
}

export function VoiceTalkModal({
  open,
  onClose,
  hasWhisperProvider,
  aiProviderConfigId,
  onSendMessage,
}: VoiceTalkModalProps) {
  const { showToast } = useToast();
  const [autoListen, setAutoListen] = useState(true);
  const [autoStopOnSilence, setAutoStopOnSilence] = useState(true);
  const [voiceEngine, setVoiceEngine] = useState<VoiceEnginePreference>('auto');
  const [isThinking, setIsThinking] = useState(false);
  const [lastUserText, setLastUserText] = useState('');
  const [lastAiReply, setLastAiReply] = useState('');
  const openRef = useRef(open);
  openRef.current = open;

  const speech = useSpeechSynthesis();
  const startRecordingRef = useRef<() => void>(() => { });

  const handleTranscript = useCallback(
    async (text: string) => {
      if (!openRef.current) return;
      setLastUserText(text);
      setIsThinking(true);
      try {
        const response = await onSendMessage(text);
        if (!openRef.current) return;
        setLastAiReply(response.reply);
        speech.speak(response.reply, () => {
          if (openRef.current && autoListen) {
            startRecordingRef.current();
          }
        });
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : 'AI request failed',
          'error',
        );
      } finally {
        setIsThinking(false);
      }
    },
    [autoListen, onSendMessage, showToast, speech],
  );

  const voiceInput = useVoiceInput({
    hasWhisperProvider,
    aiProviderConfigId,
    forcedMode: voiceEngine,
    autoStopOnSilence,
    silenceTimeoutMs: 3000,
    onTranscript: (text) => void handleTranscript(text),
    onError: (msg) => showToast(msg, 'error'),
    onFallbackNotice: (reason) => showToast(reason, 'info'),
  });

  startRecordingRef.current = voiceInput.startRecording;

  useEffect(() => {
    if (!open) {
      voiceInput.cancelRecording();
      speech.stop();
      setIsThinking(false);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  function handlePrimaryAction() {
    if (speech.isSpeaking) {
      speech.stop();
      return;
    }
    if (voiceInput.isRecording) {
      voiceInput.stopRecording();
      return;
    }
    if (!voiceInput.isTranscribing && !isThinking) {
      voiceInput.startRecording();
    }
  }

  let statusLabel = 'Tap the microphone to start talking';
  if (voiceInput.isRecording) {
    statusLabel =
      voiceInput.activeEngine === 'llm'
        ? 'Listening... Tap stop when finished'
        : 'Listening (Web Speech API)... Tap stop when finished';
  } else if (voiceInput.isTranscribing) {
    statusLabel = 'Transcribing your voice...';
  } else if (isThinking) {
    statusLabel = 'Assistant is thinking...';
  } else if (speech.isSpeaking) {
    statusLabel = 'Assistant is speaking...';
  }

  const isBusy = voiceInput.isTranscribing || isThinking;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Direct AI Voice Talk"
      description={`Voice input: ${voiceInput.activeEngine === 'llm'
          ? 'LLM Whisper (Primary)'
          : 'Browser Web Speech API (Fallback)'
        }`}
      size="md"
    >
      <div className="flex flex-col space-y-3">
        <div className="w-full shrink-0">
          <Select
            label="Voice Input Engine (Testing)"
            options={voiceEngineOptions}
            value={voiceEngine}
            disabled={voiceInput.isRecording || isBusy}
            onChange={(value) => {
              setVoiceEngine(value as VoiceEnginePreference);
              voiceInput.resetLlmFallback();
            }}
          />
        </div>

        {/* Scrollable conversation area */}
        <div className="min-h-[120px] max-h-[40dvh] space-y-2.5 overflow-y-auto rounded-xl border border-border bg-surface-card p-3 text-sm">
          {!voiceInput.interimTranscript && !lastUserText && !lastAiReply ? (
            <p className="py-6 text-center text-xs text-text-muted">
              Conversation transcript will appear here as you speak.
            </p>
          ) : (
            <>
              {lastUserText && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                    You said
                  </p>
                  <p className="mt-0.5 text-text">{lastUserText}</p>
                </div>
              )}
              {voiceInput.interimTranscript && (
                <div className="rounded-lg bg-surface-hover px-2.5 py-2 text-xs text-text-muted">
                  {voiceInput.interimTranscript}
                </div>
              )}
              {lastAiReply && (
                <div className={lastUserText ? 'border-t border-border pt-2.5' : ''}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-soft">
                    Assistant replied
                  </p>
                  <MarkdownMessage
                    content={lastAiReply}
                    className="mt-1 text-text-secondary"
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Compact bottom controls with small mic button */}
        <div className="shrink-0 space-y-3 border-t border-border pt-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-text-secondary sm:text-sm">
              {speech.isSpeaking ? (
                <Volume2 size={16} className="shrink-0 text-primary-soft" />
              ) : voiceInput.isRecording ? (
                <AudioLines size={16} className="shrink-0 text-rose-400" />
              ) : null}
              <span className="truncate">{statusLabel}</span>
            </div>

            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
              <Button
                type="button"
                onClick={handlePrimaryAction}
                disabled={!voiceInput.isSupported || isBusy}
                aria-label={
                  speech.isSpeaking
                    ? 'Stop speaking'
                    : voiceInput.isRecording
                      ? 'Stop recording and send'
                      : 'Start talking'
                }
                className={`relative h-12 w-12 overflow-hidden rounded-full p-0 shadow-md ${voiceInput.isRecording
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : speech.isSpeaking
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : ''
                  }`}
              >
                {(voiceInput.isRecording || speech.isSpeaking) && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 animate-pulse rounded-full bg-white/20"
                  />
                )}
                {isBusy ? (
                  <Loader2 size={20} className="relative animate-spin" />
                ) : speech.isSpeaking ? (
                  <VolumeX size={20} className="relative animate-pulse" />
                ) : voiceInput.isRecording ? (
                  <Square size={18} className="relative animate-pulse" />
                ) : (
                  <Mic size={20} className="relative" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <Checkbox
                label="Auto-stop (3s)"
                checked={autoStopOnSilence}
                onChange={(event) => setAutoStopOnSilence(event.target.checked)}
              />
              <Checkbox
                label="Auto-listen"
                checked={autoListen}
                onChange={(event) => setAutoListen(event.target.checked)}
              />
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
