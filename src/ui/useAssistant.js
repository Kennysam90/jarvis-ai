import { useState, useRef, useCallback, useEffect } from 'react';
import { AppState, Alert } from 'react-native';
import { askJarvis } from '../ai/brain';
import { previewAction, runAction } from '../actions/registry';
import { getSecret } from '../config';
import { getPrefs, setPrefs } from '../store/prefs';
import { speak, stopSpeaking } from '../voice/tts';
import { useSpeech } from '../voice/stt';
import { startWake, stopWake, wakeAvailable, consumePendingWake, setAssistantLabel } from '../wake/service';

/**
 * Single source of truth for the assistant: conversation, sending, confirm gate,
 * voice capture and the background wake word. One instance is created at the app
 * root and shared by every screen.
 */
export function useAssistant() {
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [wakeOn, setWakeOn] = useState(false);
  const [assistantName, setAssistantName] = useState('Jarvis');
  const [userName, setUserName] = useState('');
  const [ready, setReady] = useState(false);
  const [voiceTick, setVoiceTick] = useState(0);

  const pending = useRef(null);
  const cfg = useRef({ wakeWord: 'jarvis', wakeEnabled: false, assistantName: 'Jarvis' });

  const push = (role, text) => setMessages((m) => [...m, { role, text, t: Date.now() }]);

  const beginWake = useCallback(async () => {
    const c = cfg.current;
    if (!c.wakeEnabled || !wakeAvailable()) { setWakeOn(false); return; }
    const trigger = c.wakeWord || c.assistantName || 'jarvis';
    const ok = await startWake(trigger, onWakeDetected);
    setWakeOn(ok);
  }, []);

  const startTalk = useCallback(async () => {
    consumePendingWake();
    await stopWake();
    setWakeOn(false);
    speak('Yes?');
    setTimeout(() => startListening(), 350);
  }, []);

  const onWakeDetected = useCallback(async () => {
    if (AppState.currentState !== 'active') return;
    startTalk();
  }, [startTalk]);

  const resumeWake = useCallback(() => {
    if (cfg.current.wakeEnabled) setTimeout(beginWake, 600);
  }, [beginWake]);

  const reloadCfg = useCallback(async () => {
    const p = await getPrefs();
    const uName = (await getSecret('userName')) || '';
    cfg.current = { wakeWord: p.wakeWord, wakeEnabled: p.wakeEnabled, assistantName: p.assistantName };
    setAssistantName(p.assistantName);
    setUserName(uName);
    setAssistantLabel(p.assistantName);
  }, []);

  useEffect(() => {
    (async () => {
      await reloadCfg();
      setReady(true);
      beginWake();
    })();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (consumePendingWake()) startTalk();
        else resumeWake();
      }
    });
    return () => { stopWake(); sub.remove(); };
  }, []);

  const handleSend = useCallback(async (text) => {
    const q = String(text || '').trim();
    if (!q || busy) return;
    push('user', q);
    setBusy(true);
    try {
      const uName = await getSecret('userName');
      let hist = [];
      setMessages((m) => { hist = m.slice(-6); return m; });
      const { say, action } = await askJarvis(q, { userName: uName, assistantName: cfg.current.assistantName, history: hist });
      push('assistant', say);
      speak(say);
      if (action && action.type && action.type !== 'none') {
        const prev = await previewAction(action.type, action.params || {});
        if (!prev.ok) { if (prev.error) { push('assistant', prev.error); } }
        else if (prev.needsConfirm) { pending.current = { type: action.type, payload: prev.payload }; setConfirm({ preview: prev, assistantName: cfg.current.assistantName }); }
        else { await runAction(action.type, prev.payload); }
      }
    } catch (e) {
      push('assistant', 'Something went wrong: ' + (e.message || 'unknown error'));
    } finally {
      setBusy(false);
      resumeWake();
    }
  }, [busy, resumeWake]);

  const onConfirm = useCallback(async () => {
    const p = pending.current; setConfirm(null);
    if (!p) return;
    const r = await runAction(p.type, p.payload);
    if (!r.ok && r.error) { push('assistant', r.error); speak(r.error); }
    else push('assistant', 'Done.');
    pending.current = null;
  }, []);

  const onCancel = useCallback(() => { setConfirm(null); pending.current = null; push('assistant', 'Okay, cancelled.'); }, []);

  const { listening, partial, start, stop } = useSpeech(
    (finalText) => { setVoiceTick((t) => t + 1); handleSend(finalText); },
    (code, message) => {
      setVoiceTick((t) => t + 1);
      if (message) { push('assistant', message); speak(message); }
      resumeWake();
    }
  );

  const startListening = useCallback(async () => {
    await stopWake(); setWakeOn(false);
    start();
  }, [start]);

  const stopListening = useCallback(() => { stop(); resumeWake(); }, [stop, resumeWake]);

  async function toggleWake() {
    const next = !cfg.current.wakeEnabled;
    if (next && !wakeAvailable()) {
      Alert.alert('Voice not available', 'Your phone\u2019s speech recognition isn\u2019t available. Make sure Google app / voice services are installed and enabled.');
      return;
    }
    cfg.current.wakeEnabled = next;
    await setPrefs({ wakeEnabled: next });
    if (next) beginWake(); else { await stopWake(); setWakeOn(false); }
  }

  return {
    ready, messages, busy, confirm,
    assistantName, userName, wakeOn,
    send: handleSend,
    onConfirm, onCancel,
    listening, partial, voiceTick, startListening, stopListening,
    toggleWake, reloadCfg,
    clearChat: () => { stopSpeaking(); setMessages([]); }
  };
}
