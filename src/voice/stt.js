import { useEffect, useState, useCallback } from 'react';
import Voice from '@react-native-voice/voice';
import { ensureMic } from '../permissions/manager';

/**
 * Hook for speech-to-text using the device's recognizer.
 * Returns { listening, partial, start, stop }.
 * onFinal(text) fires with the final transcript.
 *
 * NOTE: @react-native-voice/voice needs a dev build (not Expo Go).
 */
export function useSpeech(onFinal) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');

  useEffect(() => {
    Voice.onSpeechResults = (e) => {
      const text = e.value && e.value[0];
      if (text) {
        setPartial(text);
        onFinal && onFinal(text);
      }
      setListening(false);
    };
    Voice.onSpeechPartialResults = (e) => {
      const text = e.value && e.value[0];
      if (text) setPartial(text);
    };
    Voice.onSpeechError = () => setListening(false);
    Voice.onSpeechEnd = () => setListening(false);
    return () => {
      Voice.destroy().then(Voice.removeAllListeners).catch(() => {});
    };
  }, [onFinal]);

  const start = useCallback(async () => {
    if (!(await ensureMic())) return;
    setPartial('');
    try {
      await Voice.start('en-US');
      setListening(true);
    } catch {
      setListening(false);
    }
  }, []);

  const stop = useCallback(async () => {
    try {
      await Voice.stop();
    } catch {}
    setListening(false);
  }, []);

  return { listening, partial, start, stop };
}
