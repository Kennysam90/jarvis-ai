import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator, AppState
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { askJarvis } from '../ai/brain';
import { previewAction, runAction } from '../actions/registry';
import { getSecret } from '../config';
import { getPrefs, setPrefs } from '../store/prefs';
import { speak } from '../voice/tts';
import { useSpeech } from '../voice/stt';
import { startWake, stopWake, wakeAvailable } from '../wake/service';
import ConfirmSheet from './ConfirmSheet';
import SettingsModal from './SettingsModal';

export default function ChatScreen() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [wakeOn, setWakeOn] = useState(false);
  const [assistantName, setAssistantName] = useState('Jarvis');

  const pending = useRef(null);
  const scroller = useRef(null);
  const cfg = useRef({ picoKey: '', wakeWord: 'jarvis', wakeEnabled: false, assistantName: 'Jarvis' });

  const push = (role, text) => setMessages((m) => [...m, { role, text }]);

  // ---- wake word lifecycle ----
  const beginWake = useCallback(async () => {
    const c = cfg.current;
    if (!c.wakeEnabled || !c.picoKey || !wakeAvailable()) { setWakeOn(false); return; }
    const ok = await startWake(c.picoKey, c.wakeWord, onWakeDetected);
    setWakeOn(ok);
  }, []);

  const onWakeDetected = useCallback(async () => {
    await stopWake();            // free the mic for speech recognition
    setWakeOn(false);
    speak('Yes?');
    push('assistant', 'Yes? I\u2019m listening\u2026');
    setTimeout(() => start(), 400); // start STT after the prompt
  }, []);

  const resumeWake = useCallback(() => {
    if (cfg.current.wakeEnabled) setTimeout(beginWake, 600);
  }, [beginWake]);

  useEffect(() => {
    (async () => {
      const p = await getPrefs();
      const picoKey = (await getSecret('picovoiceKey')) || '';
      cfg.current = { picoKey, wakeWord: p.wakeWord, wakeEnabled: p.wakeEnabled, assistantName: p.assistantName };
      setAssistantName(p.assistantName);
      setMessages([{ role: 'assistant', text: `Hi, I\u2019m ${p.assistantName}. Call my name or tap the mic, then tell me what you need.` }]);
      beginWake();
    })();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') resumeWake();
    });
    return () => { stopWake(); sub.remove(); };
  }, []);

  async function toggleWake() {
    const next = !cfg.current.wakeEnabled;
    cfg.current.wakeEnabled = next;
    await setPrefs({ wakeEnabled: next });
    if (next) beginWake(); else { await stopWake(); setWakeOn(false); }
  }

  // ---- core send ----
  const handleSend = useCallback(async (text) => {
    const q = (text != null ? text : input).trim();
    if (!q || busy) return;
    setInput('');
    push('user', q);
    setBusy(true);
    try {
      const userName = await getSecret('userName');
      const history = messages.slice(-6);
      const { say, action } = await askJarvis(q, {
        userName, assistantName: cfg.current.assistantName, history
      });
      push('assistant', say);
      speak(say);

      if (action && action.type && action.type !== 'none') {
        const prev = await previewAction(action.type, action.params || {});
        if (!prev.ok) { push('assistant', prev.error); speak(prev.error); }
        else if (prev.needsConfirm) {
          pending.current = { type: action.type, payload: prev.payload };
          setConfirm({ preview: prev });
        } else {
          const r = await runAction(action.type, prev.payload);
          if (!r.ok && r.error) push('assistant', r.error);
        }
      }
    } catch (e) {
      push('assistant', 'Something went wrong: ' + (e.message || 'unknown error'));
    } finally {
      setBusy(false);
      resumeWake();
      setTimeout(() => scroller.current && scroller.current.scrollToEnd({ animated: true }), 80);
    }
  }, [input, busy, messages, resumeWake]);

  const onConfirm = useCallback(async () => {
    const p = pending.current; setConfirm(null);
    if (!p) return;
    const r = await runAction(p.type, p.payload);
    if (!r.ok && r.error) { push('assistant', r.error); speak(r.error); }
    else push('assistant', 'Done \u2705');
    pending.current = null;
  }, []);

  const onCancel = useCallback(() => {
    setConfirm(null); pending.current = null; push('assistant', 'Okay, cancelled.');
  }, []);

  const { listening, start, stop } = useSpeech((finalText) => {
    setInput(finalText);
    handleSend(finalText);
  });

  async function micTap() {
    if (listening) { stop(); return; }
    await stopWake(); setWakeOn(false);
    start();
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.brand}>{assistantName.toUpperCase()}</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={toggleWake} style={styles.wakePill}>
            <View style={[styles.dot, wakeOn ? styles.dotOn : styles.dotOff]} />
            <Text style={styles.wakeText}>{wakeOn ? 'Listening' : 'Wake off'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowSettings(true)}>
            <Text style={styles.gear}>{'\u2699\uFE0F'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        ref={scroller}
        style={styles.chat}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        onContentSizeChange={() => scroller.current && scroller.current.scrollToEnd({ animated: true })}
      >
        {messages.map((m, i) => (
          <View key={i} style={[styles.bubble, m.role === 'user' ? styles.user : styles.bot]}>
            <Text style={m.role === 'user' ? styles.userText : styles.botText}>{m.text}</Text>
          </View>
        ))}
        {busy ? <ActivityIndicator color="#4f7cff" style={{ marginTop: 10 }} /> : null}
      </ScrollView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputRow}>
          <TouchableOpacity style={[styles.mic, listening && styles.micOn]} onPress={micTap}>
            <Text style={styles.micIcon}>{listening ? '\u25A0' : '\uD83C\uDFA4'}</Text>
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder={listening ? 'Listening\u2026' : `Ask ${assistantName}\u2026`}
            placeholderTextColor="#666"
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
          />
          <TouchableOpacity style={styles.send} onPress={() => handleSend()}>
            <Text style={styles.sendIcon}>{'\u27A4'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <ConfirmSheet visible={!!confirm} preview={confirm && confirm.preview} onConfirm={onConfirm} onCancel={onCancel} />
      <SettingsModal visible={showSettings} onClose={() => setShowSettings(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0e0e13' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14 },
  brand: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  wakePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1c1c26', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { backgroundColor: '#3ddc84' },
  dotOff: { backgroundColor: '#666' },
  wakeText: { color: '#c7c7d1', fontSize: 12 },
  gear: { fontSize: 22 },
  chat: { flex: 1 },
  bubble: { maxWidth: '82%', padding: 13, borderRadius: 16, marginBottom: 10 },
  user: { alignSelf: 'flex-end', backgroundColor: '#4f7cff', borderBottomRightRadius: 4 },
  bot: { alignSelf: 'flex-start', backgroundColor: '#1c1c26', borderBottomLeftRadius: 4 },
  userText: { color: '#fff', fontSize: 16, lineHeight: 22 },
  botText: { color: '#e7e7ee', fontSize: 16, lineHeight: 22 },
  inputRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8, backgroundColor: '#13131a' },
  mic: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#1c1c26', alignItems: 'center', justifyContent: 'center' },
  micOn: { backgroundColor: '#e5484d' },
  micIcon: { fontSize: 20, color: '#fff' },
  input: { flex: 1, backgroundColor: '#1c1c26', color: '#fff', borderRadius: 24, paddingHorizontal: 18, paddingVertical: 12, fontSize: 16 },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#4f7cff', alignItems: 'center', justifyContent: 'center' },
  sendIcon: { color: '#fff', fontSize: 18 }
});
