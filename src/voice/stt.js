import { useState, useRef, useCallback } from 'react';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from 'expo-speech-recognition';

/**
 * Speech-to-text for capturing a command AFTER the wake word fires.
 *
 * The wake listener (src/wake/service.js) uses the same underlying recognizer,
 * so we gate every event behind `activeRef` — we only react to results while
 * WE started a command capture, never to the background wake stream.
 */
export function useSpeech(onFinal) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const activeRef = useRef(false);

  useSpeechRecognitionEvent('start', () => { if (activeRef.current) setListening(true); });
  useSpeechRecognitionEvent('end', () => { if (activeRef.current) { activeRef.current = false; setListening(false); } });
  useSpeechRecognitionEvent('error', () => { if (activeRef.current) { activeRef.current = false; setListening(false); } });
  useSpeechRecognitionEvent('result', (e) => {
    if (!activeRef.current) return;
    const r = e.results && e.results[0];
    const text = r && r.transcript;
    if (!text) return;
    setPartial(text);
    if (e.isFinal) {
      activeRef.current = false;
      setListening(false);
      if (typeof onFinal === 'function') onFinal(text);
    }
  });

  const start = useCallback(async () => {
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) return;
      setPartial('');
      activeRef.current = true;
      ExpoSpeechRecognitionModule.start({ lang: 'en-US', interimResults: true, continuous: false });
    } catch {
      activeRef.current = false;
      setListening(false);
    }
  }, []);

  const stop = useCallback(async () => {
    activeRef.current = false;
    try { ExpoSpeechRecognitionModule.stop(); } catch {}
    setListening(false);
  }, []);

  return { listening, partial, start, stop };
}
