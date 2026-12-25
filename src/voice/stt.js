import { useState, useRef, useCallback } from 'react';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent
} from 'expo-speech-recognition';

const ERROR_MESSAGES = {
  'not-allowed': 'I need microphone permission. Open Settings \u2192 Apps \u2192 (this app) \u2192 Permissions and allow the Microphone, then try again. Meanwhile you can just type.',
  'service-not-allowed': 'Voice isn\u2019t set up on this phone. Install/enable the Google app, or set a voice service in Settings \u2192 System \u2192 Languages \u2192 Voice input. You can type any time instead.',
  'no-recognizer': 'This phone has no voice-typing service installed, so I can\u2019t listen. Please type your message instead \u2014 everything still works.',
  'language-not-supported': 'That language isn\u2019t supported for voice here. Please type instead.',
  'network': 'Voice needs internet. Turn on your data/Wi-Fi, or just type instead.',
  'no-speech': 'I didn\u2019t catch that \u2014 tap the mic and speak again, or type it.',
  'audio-capture': 'I couldn\u2019t use the microphone (another app may be using it). Close it and retry, or type instead.',
  'timeout': 'Voice didn\u2019t respond on this phone. Please type your message instead \u2014 I\u2019ll still help.',
  'aborted': ''
};

export function useSpeech(onFinal, onError) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const activeRef = useRef(false);
  const gotResult = useRef(false);
  const watchdog = useRef(null);

  const clearWatchdog = () => { if (watchdog.current) { clearTimeout(watchdog.current); watchdog.current = null; } };
  const finish = (silent) => { activeRef.current = false; clearWatchdog(); setListening(false); return silent; };
  const fail = (code) => {
    if (!activeRef.current) return;
    activeRef.current = false; clearWatchdog(); setListening(false);
    const msg = ERROR_MESSAGES[code] != null ? ERROR_MESSAGES[code] : 'Voice error \u2014 please type instead.';
    if (msg && typeof onError === 'function') onError(code, msg);
  };

  useSpeechRecognitionEvent('start', () => { if (activeRef.current) { clearWatchdog(); setListening(true); } });
  useSpeechRecognitionEvent('audiostart', () => { if (activeRef.current) clearWatchdog(); });
  useSpeechRecognitionEvent('speechstart', () => { if (activeRef.current) clearWatchdog(); });
  useSpeechRecognitionEvent('end', () => {
    if (!activeRef.current) return;
    finish();
    if (!gotResult.current) fail('no-speech');
  });
  useSpeechRecognitionEvent('error', (e) => { fail((e && e.error) || 'aborted'); });
  useSpeechRecognitionEvent('result', (e) => {
    if (!activeRef.current) return;
    clearWatchdog();
    const r = e.results && e.results[0];
    const text = r && r.transcript;
    if (!text) return;
    gotResult.current = true;
    setPartial(text);
    if (e.isFinal) { finish(); if (typeof onFinal === 'function') onFinal(text); }
  });

  const start = useCallback(async () => {
    try {
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm || !perm.granted) { fail('not-allowed'); return; }

      // Is there any recognizer we can use?
      let onDevice = false;
      try {
        const services = ExpoSpeechRecognitionModule.getSpeechRecognitionServices() || [];
        onDevice = !!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
        const available = ExpoSpeechRecognitionModule.isRecognitionAvailable();
        if (!available && !onDevice && services.length === 0) {
          activeRef.current = true; // so fail() surfaces
          fail('no-recognizer');
          return;
        }
      } catch {}

      setPartial('');
      gotResult.current = false;
      activeRef.current = true;
      setListening(true);

      // Watchdog: if NOTHING happens (no start/audio/result/end/error) the
      // phone's recognizer is dead — tell the user instead of hanging forever.
      clearWatchdog();
      watchdog.current = setTimeout(() => fail('timeout'), 9000);

      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: true,
        continuous: false,
        requiresOnDeviceRecognition: onDevice,
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 4000,
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 2500
        }
      });
    } catch (err) {
      fail('audio-capture');
    }
  }, [onError]);

  const stop = useCallback(async () => {
    finish();
    try { ExpoSpeechRecognitionModule.stop(); } catch {}
  }, []);

  return { listening, partial, start, stop };
}
