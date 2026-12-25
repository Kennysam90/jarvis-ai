import { useState, useRef, useCallback } from 'react';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from 'expo-speech-recognition';

const ERROR_MESSAGES = {
  'not-allowed': 'I need microphone permission. Open your phone Settings \u2192 Apps \u2192 and allow the microphone, then try again.',
  'service-not-allowed': 'Voice recognition isn\u2019t available on this phone. Make sure the Google app is installed and enabled, then try again.',
  'language-not-supported': 'That language isn\u2019t supported for voice here.',
  'network': 'I need an internet connection for voice. Turn on your data and try again.',
  'no-speech': 'I didn\u2019t catch anything \u2014 tap the mic and speak again.',
  'audio-capture': 'I couldn\u2019t access the microphone. Close other apps using it and try again.',
  'aborted': ''
};

/**
 * Speech-to-text for capturing a command. Shares the recognizer with the wake
 * listener, so we gate events behind `activeRef`. Errors are surfaced via
 * onError so voice never fails silently.
 */
export function useSpeech(onFinal, onError) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const activeRef = useRef(false);
  const gotResult = useRef(false);

  useSpeechRecognitionEvent('start', () => { if (activeRef.current) setListening(true); });
  useSpeechRecognitionEvent('end', () => {
    if (!activeRef.current) return;
    activeRef.current = false;
    setListening(false);
    if (!gotResult.current && typeof onError === 'function') onError('no-speech', ERROR_MESSAGES['no-speech']);
  });
  useSpeechRecognitionEvent('error', (e) => {
    if (!activeRef.current) return;
    activeRef.current = false;
    setListening(false);
    const code = (e && e.error) || 'aborted';
    const msg = ERROR_MESSAGES[code] != null ? ERROR_MESSAGES[code] : 'Voice error, please try again.';
    if (msg && typeof onError === 'function') onError(code, msg);
  });
  useSpeechRecognitionEvent('result', (e) => {
    if (!activeRef.current) return;
    const r = e.results && e.results[0];
    const text = r && r.transcript;
    if (!text) return;
    gotResult.current = true;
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
      if (!perm || !perm.granted) {
        if (typeof onError === 'function') onError('not-allowed', ERROR_MESSAGES['not-allowed']);
        return;
      }
      setPartial('');
      gotResult.current = false;
      activeRef.current = true;
      setListening(true);
      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false,
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 4000,
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 2500
        }
      });
    } catch (err) {
      activeRef.current = false;
      setListening(false);
      if (typeof onError === 'function') onError('audio-capture', 'I couldn\u2019t start listening. Please try again.');
    }
  }, [onError]);

  const stop = useCallback(async () => {
    activeRef.current = false;
    try { ExpoSpeechRecognitionModule.stop(); } catch {}
    setListening(false);
  }, []);

  return { listening, partial, start, stop };
}
