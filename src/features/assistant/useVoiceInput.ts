import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudio } from './assistant.api';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export type VoiceEngine = 'llm' | 'browser';
export type VoiceEnginePreference = 'auto' | 'groq' | 'openai' | 'browser';

export interface UseVoiceInputOptions {
  hasWhisperProvider: boolean;
  aiProviderConfigId?: string;
  forcedMode?: VoiceEnginePreference;
  autoStopOnSilence?: boolean;
  silenceTimeoutMs?: number;
  onTranscript: (text: string, engineUsed: VoiceEngine) => void;
  onError?: (message: string) => void;
  onFallbackNotice?: (reason: string) => void;
}

export function useVoiceInput({
  hasWhisperProvider,
  aiProviderConfigId,
  forcedMode = 'auto',
  autoStopOnSilence = false,
  silenceTimeoutMs = 3000,
  onTranscript,
  onError,
  onFallbackNotice,
}: UseVoiceInputOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [llmFailed, setLlmFailed] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const browserTranscriptRef = useRef('');
  const cancelledRef = useRef(false);
  const silenceTimerRef = useRef<number | null>(null);
  const silenceIntervalRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const autoStopRef = useRef(autoStopOnSilence);
  autoStopRef.current = autoStopOnSilence;

  const speechRecognitionSupported = Boolean(getSpeechRecognitionCtor());
  const mediaRecorderSupported =
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  const activeEngine: VoiceEngine =
    forcedMode === 'browser'
      ? 'browser'
      : forcedMode === 'groq' || forcedMode === 'openai'
        ? 'llm'
        : hasWhisperProvider && !llmFailed && mediaRecorderSupported
          ? 'llm'
          : 'browser';

  const clearSilenceMonitors = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (silenceIntervalRef.current !== null) {
      window.clearInterval(silenceIntervalRef.current);
      silenceIntervalRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  const cleanupMediaStream = useCallback(() => {
    clearSilenceMonitors();
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
  }, [clearSilenceMonitors]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      mediaRecorderRef.current?.stop();
      cleanupMediaStream();
      recognitionRef.current?.abort();
    };
  }, [cleanupMediaStream]);

  const stopRecording = useCallback(() => {
    clearSilenceMonitors();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, [clearSilenceMonitors]);

  const resetBrowserSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (!autoStopRef.current) return;
    silenceTimerRef.current = window.setTimeout(() => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    }, silenceTimeoutMs);
  }, [silenceTimeoutMs]);

  const startBrowserRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onError?.('Speech recognition is not supported in this browser.');
      return;
    }

    cancelledRef.current = false;
    browserTranscriptRef.current = '';
    setInterimTranscript('');

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || 'en-US';

    recognition.onresult = (event) => {
      resetBrowserSilenceTimer();
      let finalText = '';
      let interimText = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += `${result[0].transcript} `;
        } else {
          interimText += result[0].transcript;
        }
      }
      browserTranscriptRef.current = finalText.trim();
      setInterimTranscript(`${finalText}${interimText}`.trim());
    };

    recognition.onerror = (event) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        onError?.(`Voice recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      clearSilenceMonitors();
      setIsRecording(false);
      recognitionRef.current = null;
      const text = browserTranscriptRef.current.trim();
      setInterimTranscript('');
      if (!cancelledRef.current && text) {
        onTranscript(text, 'browser');
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
    resetBrowserSilenceTimer();
  }, [clearSilenceMonitors, onError, onTranscript, resetBrowserSilenceTimer]);

  const startLlmRecording = useCallback(async () => {
    try {
      cancelledRef.current = false;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        cleanupMediaStream();
        mediaRecorderRef.current = null;
        setIsRecording(false);

        if (cancelledRef.current) return;

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size === 0) return;

        setIsTranscribing(true);
        try {
          const explicitProvider =
            forcedMode === 'groq' || forcedMode === 'openai'
              ? forcedMode
              : undefined;
          const result = await transcribeAudio(
            blob,
            aiProviderConfigId,
            explicitProvider,
          );
          if (result.text) {
            onTranscript(result.text, 'llm');
          } else {
            onError?.('No speech was detected in the recording.');
          }
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'LLM transcription failed';
          if (forcedMode === 'auto' && speechRecognitionSupported) {
            setLlmFailed(true);
            onFallbackNotice?.(
              `${message}. Switched to browser Web Speech API fallback.`,
            );
          } else {
            onError?.(message);
          }
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);

      // Monitor microphone volume for silence auto-stop
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        try {
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 512;
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.fftSize);
          let lastSpeechAt = Date.now();

          silenceIntervalRef.current = window.setInterval(() => {
            if (!autoStopRef.current) {
              lastSpeechAt = Date.now();
              return;
            }
            analyser.getByteTimeDomainData(dataArray);
            let sumSquares = 0;
            for (let i = 0; i < dataArray.length; i += 1) {
              const normalized = (dataArray[i] - 128) / 128;
              sumSquares += normalized * normalized;
            }
            const rms = Math.sqrt(sumSquares / dataArray.length);
            if (rms > 0.02) {
              lastSpeechAt = Date.now();
            } else if (Date.now() - lastSpeechAt >= silenceTimeoutMs) {
              stopRecording();
            }
          }, 150);
        } catch {
          // Ignore AudioContext errors; manual stop still works
        }
      }
    } catch (error) {
      cleanupMediaStream();
      if (speechRecognitionSupported) {
        setLlmFailed(true);
        onFallbackNotice?.(
          'Microphone recording unavailable; using Web Speech API fallback.',
        );
        startBrowserRecognition();
      } else {
        onError?.(
          error instanceof Error
            ? error.message
            : 'Could not access microphone',
        );
      }
    }
  }, [
    aiProviderConfigId,
    cleanupMediaStream,
    forcedMode,
    onError,
    onFallbackNotice,
    onTranscript,
    speechRecognitionSupported,
    startBrowserRecognition,
    silenceTimeoutMs,
    stopRecording,
  ]);

  const startRecording = useCallback(() => {
    if (isRecording || isTranscribing) return;
    if (activeEngine === 'llm') {
      void startLlmRecording();
    } else {
      startBrowserRecognition();
    }
  }, [
    activeEngine,
    isRecording,
    isTranscribing,
    startBrowserRecognition,
    startLlmRecording,
  ]);

  const cancelRecording = useCallback(() => {
    clearSilenceMonitors();
    cancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }
    cleanupMediaStream();
    setIsRecording(false);
    setInterimTranscript('');
  }, [cleanupMediaStream]);

  const isSupported =
    forcedMode === 'browser'
      ? speechRecognitionSupported
      : forcedMode === 'groq' || forcedMode === 'openai'
        ? mediaRecorderSupported
        : (hasWhisperProvider && mediaRecorderSupported) ||
          speechRecognitionSupported;

  return {
    activeEngine,
    isSupported,
    isRecording,
    isTranscribing,
    interimTranscript,
    startRecording,
    stopRecording,
    cancelRecording,
    resetLlmFallback: () => setLlmFailed(false),
  };
}
