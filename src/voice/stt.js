import { useState, useCallback } from 'react';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from 'expo-speech-recognition';

/**
 * Speech-to-text using expo-speech-recognition (maintained, AndroidX-native).
 * Returns { listening, partial, start, stop }; onFinal(text) fires with the
 * final transcript.
 */
export function useSpeech(onFinal) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', () => setListening(false));
  useSpeechRecognitionEvent('result', (e) => {
    const r = e.results && e.results[0];
    const text = r && r.transcript;
    if (!text) return;
    setPartial(text);
    if (e.isFinal) {
      setListening(false);
      if (typeof onFinal === 'function') onFinal(text);
    }
  });

  const start = useCallback(async () => {
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) return;
      setPartial('');
      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false
      });
    } catch {
      setListening(false);
    }
  }, []);

  const stop = useCallback(async () => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {}
    setListening(false);
  }, []);

  return { listening, partial, start, stop };
}
