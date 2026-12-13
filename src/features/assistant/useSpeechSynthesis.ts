import { useCallback, useEffect, useRef, useState } from 'react';

function splitIntoSentences(text: string): string[] {
  const cleaned = text
    .replace(/```[\s\S]*?```/g, ' code block ')
    .replace(/[*_`#>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
  return matches ? matches.map((s) => s.trim()).filter(Boolean) : [cleaned];
}

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const cancelledRef = useRef(false);
  const isSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stop = useCallback(() => {
    cancelledRef.current = true;
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [isSupported]);

  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  const speak = useCallback(
    (text: string, onComplete?: () => void) => {
      if (!isSupported) {
        onComplete?.();
        return;
      }

      window.speechSynthesis.cancel();
      cancelledRef.current = false;

      const sentences = splitIntoSentences(text);
      if (sentences.length === 0) {
        setIsSpeaking(false);
        onComplete?.();
        return;
      }

      setIsSpeaking(true);
      let index = 0;

      const speakNext = () => {
        if (cancelledRef.current || index >= sentences.length) {
          setIsSpeaking(false);
          if (!cancelledRef.current) {
            onComplete?.();
          }
          return;
        }

        const utterance = new SpeechSynthesisUtterance(sentences[index]);
        index += 1;
        utterance.rate = 1.02;
        utterance.onend = speakNext;
        utterance.onerror = () => {
          setIsSpeaking(false);
        };
        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    },
    [isSupported],
  );

  return {
    isSupported,
    isSpeaking,
    speak,
    stop,
  };
}
