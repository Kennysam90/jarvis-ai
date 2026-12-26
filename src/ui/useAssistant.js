import { useState, useRef, useCallback, useEffect } from 'react';
import { AppState, Alert } from 'react-native';
import { askJarvis, askJarvisVision } from '../ai/brain';
import { captureImage } from '../vision/pickImage';
import { getNotifications } from '../store/notifStore';
import { previewAction, runAction } from '../actions/registry';
import { getSecret } from '../config';
import { getPrefs, setPrefs } from '../store/prefs';
import { speak, stopSpeaking, warmUpTts } from '../voice/tts';
import { useSpeech } from '../voice/stt';
import { startWake, stopWake, wakeAvailable, consumePendingWake, setAssistantLabel, isModelReady, downloadModel } from '../wake/service';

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
  const [assistantName, setAssistantName] = useState('Nova');
  const [userName, setUserName] = useState('');
  const [ready, setReady] = useState(false);
  const [voiceTick, setVoiceTick] = useState(0);
  const [wakeDownloading, setWakeDownloading] = useState(false);
  const [wakeProgress, setWakeProgress] = useState(0);

  const pending = useRef(null);
  const queue = useRef([]);
  const cfg = useRef({ wakeWord: 'nova', wakeEnabled: false, assistantName: 'Nova' });

  const push = (role, text) => setMessages((m) => [...m, { role, text, t: Date.now() }]);

  const beginWake = useCallback(async () => {
    const c = cfg.current;
    if (!c.wakeEnabled || !wakeAvailable()) { setWakeOn(false); return false; }
    const trigger = c.wakeWord || c.assistantName || 'nova';
    const ok = await startWake(trigger, onWakeDetected);
    setWakeOn(ok);
    return ok;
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
    if (cfg.current.wakeEnabled) setTimeout(beginWake, 700);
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
      warmUpTts();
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

  // Run the queued actions one by one. Stops to ask for confirmation when an
  // action needs it (money, calls, etc.) and resumes from onConfirm/onCancel.
  const runQueue = useCallback(async () => {
    while (queue.current.length) {
      const a = queue.current.shift();
      if (!a || !a.type || a.type === 'none') continue;
      let prev;
      try { prev = await previewAction(a.type, a.params || {}); } catch { continue; }
      if (!prev.ok) { if (prev.error) push('assistant', prev.error); continue; }
      if (prev.needsConfirm) {
        pending.current = { type: a.type, payload: prev.payload };
        setConfirm({ preview: prev, assistantName: cfg.current.assistantName });
        return; // wait for the user; onConfirm/onCancel calls runQueue again
      }
      const r = await runAction(a.type, prev.payload);
      if (r && !r.ok && r.error) push('assistant', r.error);
    }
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
      let context = '';
      if (/notif|notificat|miss|alert|any (new )?message|what.*(happen|new)/i.test(q)) {
        try {
          const ns = await getNotifications();
          if (ns.length) {
            context = 'The user\u2019s recent phone notifications (newest first) \u2014 use these to answer:\n' +
              ns.slice(0, 15).map((n) => `- [${n.app || 'App'}] ${n.title}${n.text ? ': ' + n.text : ''}`).join('\n');
          } else {
            context = 'The user has no saved notifications (either none arrived or notification access is off).';
          }
        } catch {}
      }
      const { say, actions } = await askJarvis(q, { userName: uName, assistantName: cfg.current.assistantName, history: hist, context });
      push('assistant', say);
      speak(say);
      queue.current = Array.isArray(actions) ? actions.slice() : [];
      await runQueue();
    } catch (e) {
      const msg = (e && e.message) || 'Something went wrong. Please try again.';
      push('assistant', msg);
      speak(msg);
    } finally {
      setBusy(false);
      resumeWake();
    }
  }, [busy, resumeWake, runQueue]);

  const onConfirm = useCallback(async () => {
    const p = pending.current; setConfirm(null); pending.current = null;
    if (p) {
      const r = await runAction(p.type, p.payload);
      if (r && !r.ok && r.error) { push('assistant', r.error); speak(r.error); }
    }
    runQueue(); // continue any remaining steps
  }, [runQueue]);

  const onCancel = useCallback(() => { setConfirm(null); pending.current = null; push('assistant', 'Okay, cancelled.'); runQueue(); }, [runQueue]);

  // Vision: look at a photo (camera or gallery) and respond.
  const sendImage = useCallback(async (fromCamera) => {
    if (busy) return;
    await stopWake(); setWakeOn(false);
    const r = await captureImage(fromCamera);
    if (r.canceled) { resumeWake(); return; }
    if (r.error) { push('assistant', r.error); speak(r.error); resumeWake(); return; }
    push('user', fromCamera ? '\uD83D\uDCF7 Photo' : '\uD83D\uDDBC\uFE0F Photo');
    setBusy(true);
    try {
      const uName = await getSecret('userName');
      const { say, actions } = await askJarvisVision(r.base64, r.mimeType, '', { userName: uName, assistantName: cfg.current.assistantName });
      push('assistant', say); speak(say);
      queue.current = Array.isArray(actions) ? actions.slice() : [];
      await runQueue();
    } catch (e) {
      push('assistant', 'I couldn\u2019t analyse that image: ' + (e.message || 'error'));
    } finally {
      setBusy(false);
      resumeWake();
    }
  }, [busy, resumeWake, runQueue]);

  const seeImage = useCallback(() => {
    Alert.alert('Show ' + (cfg.current.assistantName || 'Nova') + ' a photo', 'Pick where the picture comes from.', [
      { text: 'Take a photo', onPress: () => sendImage(true) },
      { text: 'Choose from gallery', onPress: () => sendImage(false) },
      { text: 'Cancel', style: 'cancel' }
    ]);
  }, [sendImage]);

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
      Alert.alert('Voice not available', 'Your phone\u2019s speech recognition isn\u2019t available. Make sure a voice service (e.g. the Google app) is installed and enabled.');
      return;
    }
    if (next) {
      // One-time offline voice-model download (only if the user opts in).
      const ready0 = await isModelReady();
      if (!ready0) {
        const go = await new Promise((resolve) => {
          Alert.alert(
            'Enable silent wake word',
            'This downloads a one-time offline voice pack (about 40MB) so your phone can listen silently \u2014 no beeping, works offline, free. Download now?',
            [
              { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Download', onPress: () => resolve(true) }
            ]
          );
        });
        if (!go) return;
        setWakeDownloading(true); setWakeProgress(0);
        const ok = await downloadModel((f) => setWakeProgress(Math.max(0, Math.min(1, f))));
        setWakeDownloading(false);
        if (!ok) {
          Alert.alert('Download failed', 'Couldn\u2019t download the voice pack. Check your connection and try again.');
          return;
        }
      }
    }
    cfg.current.wakeEnabled = next;
    await setPrefs({ wakeEnabled: next });
    if (next) {
      const ok = await beginWake();
      Alert.alert(
        ok ? `${cfg.current.assistantName} is now listening` : 'Couldn\u2019t start listening',
        ok
          ? `Say "${cfg.current.wakeWord || 'computer'}" any time and it will answer \u2014 silently, no beep. Tip: clear English words like "Computer" are detected most reliably. You can change the wake word in Settings.`
          : 'Your phone blocked background listening. You can still tap the mic to talk.'
      );
    } else {
      await stopWake();
      setWakeOn(false);
    }
  }

  return {
    ready, messages, busy, confirm,
    assistantName, userName, wakeOn, wakeDownloading, wakeProgress,
    send: handleSend,
    onConfirm, onCancel,
    listening, partial, voiceTick, startListening, stopListening,
    seeImage, sendImage,
    toggleWake, reloadCfg,
    clearChat: () => { stopSpeaking(); setMessages([]); }
  };
}
