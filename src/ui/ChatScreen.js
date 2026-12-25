import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, StyleSheet, AppState, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { askJarvis } from '../ai/brain';
import { previewAction, runAction } from '../actions/registry';
import { getSecret } from '../config';
import { getPrefs, setPrefs } from '../store/prefs';
import { speak } from '../voice/tts';
import { useSpeech } from '../voice/stt';
import { startWake, stopWake, wakeAvailable, consumePendingWake, setAssistantLabel } from '../wake/service';
import ConfirmSheet from './ConfirmSheet';
import SettingsModal from './SettingsModal';
import { Orb, GradientButton, TypingDots } from './components';
import { C, G, R } from './theme';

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

  const push = (role, text) => setMessages((m) => [...m, { role, text, t: Date.now() }]);

  const beginWake = useCallback(async () => {
    const c = cfg.current;
    if (!c.wakeEnabled || !c.picoKey || !wakeAvailable()) { setWakeOn(false); return; }
    const ok = await startWake(c.picoKey, c.wakeWord, onWakeDetected);
    setWakeOn(ok);
  }, []);

  const startTalk = useCallback(async () => {
    consumePendingWake();
    await stopWake();
    setWakeOn(false);
    speak('Yes?');
    push('assistant', 'Yes? I\u2019m listening\u2026');
    setTimeout(() => start(), 400);
  }, []);

  const onWakeDetected = useCallback(async () => {
    // If fired while backgrounded, the resume handler runs the talk flow instead.
    if (AppState.currentState !== 'active') return;
    startTalk();
  }, [startTalk]);

  const resumeWake = useCallback(() => {
    if (cfg.current.wakeEnabled && cfg.current.picoKey) setTimeout(beginWake, 600);
  }, [beginWake]);

  useEffect(() => {
    (async () => {
      const p = await getPrefs();
      const picoKey = (await getSecret('picovoiceKey')) || '';
      cfg.current = { picoKey, wakeWord: p.wakeWord, wakeEnabled: p.wakeEnabled, assistantName: p.assistantName };
      setAssistantName(p.assistantName);
      setAssistantLabel(p.assistantName);
      push('assistant', `Hi Kenny \u2014 I\u2019m ${p.assistantName}. Ask me to call someone, send a message, book something, transfer money, or open an app.`);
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

  async function toggleWake() {
    const next = !cfg.current.wakeEnabled;
    if (next && !cfg.current.picoKey) {
      Alert.alert(
        'Turn on wake word',
        'To call it by name hands-free, add a free Picovoice key:\n\n1. Open Settings (\u2699\uFE0F)\n2. Paste your Picovoice AccessKey\n3. Get one free at console.picovoice.ai',
        [{ text: 'Open Settings', onPress: () => setShowSettings(true) }, { text: 'Later' }]
      );
      return;
    }
    cfg.current.wakeEnabled = next;
    await setPrefs({ wakeEnabled: next });
    if (next) beginWake(); else { await stopWake(); setWakeOn(false); }
  }

  const handleSend = useCallback(async (text) => {
    const q = (text != null ? text : input).trim();
    if (!q || busy) return;
    setInput('');
    push('user', q);
    setBusy(true);
    try {
      const userName = await getSecret('userName');
      const history = messages.slice(-6);
      const { say, action } = await askJarvis(q, { userName, assistantName: cfg.current.assistantName, history });
      push('assistant', say);
      speak(say);
      if (action && action.type && action.type !== 'none') {
        const prev = await previewAction(action.type, action.params || {});
        if (!prev.ok) { push('assistant', prev.error); speak(prev.error); }
        else if (prev.needsConfirm) { pending.current = { type: action.type, payload: prev.payload }; setConfirm({ preview: prev }); }
        else { const r = await runAction(action.type, prev.payload); if (!r.ok && r.error) push('assistant', r.error); }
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

  const onCancel = useCallback(() => { setConfirm(null); pending.current = null; push('assistant', 'Okay, cancelled.'); }, []);

  const { listening, start, stop } = useSpeech((finalText) => { setInput(finalText); handleSend(finalText); });

  async function micTap() {
    if (listening) { stop(); return; }
    await stopWake(); setWakeOn(false);
    start();
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg0 }}>
      <LinearGradient colors={G.bg} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Orb size={38} />
            <View style={{ marginLeft: 11 }}>
              <Text style={styles.brand}>{assistantName}</Text>
              <View style={styles.statusRow}>
                <View style={styles.liveDot} />
                <Text style={styles.statusText}>Online</Text>
              </View>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={toggleWake} style={[styles.wakePill, wakeOn && styles.wakePillOn]}>
              <View style={[styles.dot, wakeOn ? styles.dotOn : styles.dotOff]} />
              <Text style={[styles.wakeText, wakeOn && { color: C.text }]}>{wakeOn ? 'Listening' : 'Wake'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowSettings(true)} style={styles.gearBtn}>
              <Text style={styles.gear}>{'\u2699\uFE0F'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Messages */}
        <ScrollView
          ref={scroller}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 18 }}
          onContentSizeChange={() => scroller.current && scroller.current.scrollToEnd({ animated: true })}
        >
          {messages.map((m, i) =>
            m.role === 'user' ? (
              <View key={i} style={styles.rowUser}>
                <LinearGradient colors={G.user} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.userBubble}>
                  <Text style={styles.userText}>{m.text}</Text>
                </LinearGradient>
              </View>
            ) : (
              <View key={i} style={styles.rowBot}>
                <Orb size={26} style={{ marginRight: 8, marginTop: 2 }} />
                <View style={styles.botBubble}>
                  <Text style={styles.botText}>{m.text}</Text>
                </View>
              </View>
            )
          )}
          {busy ? (
            <View style={styles.rowBot}>
              <Orb size={26} style={{ marginRight: 8, marginTop: 2 }} />
              <View style={styles.botBubble}><TypingDots /></View>
            </View>
          ) : null}
        </ScrollView>

        {/* Input */}
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.inputWrap}>
            <TouchableOpacity activeOpacity={0.85} onPress={micTap} style={styles.micBtn}>
              <LinearGradient colors={listening ? G.mic : G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.micGrad}>
                <Text style={styles.micIcon}>{listening ? '\u25A0' : '\uD83C\uDFA4'}</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder={listening ? 'Listening\u2026' : `Message ${assistantName}`}
              placeholderTextColor={C.textFaint}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
            />
            <TouchableOpacity activeOpacity={0.85} onPress={() => handleSend()} style={styles.sendBtn}>
              <LinearGradient colors={G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sendGrad}>
                <Text style={styles.sendIcon}>{'\u2191'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ConfirmSheet visible={!!confirm} preview={confirm && confirm.preview} onConfirm={onConfirm} onCancel={onCancel} />
      <SettingsModal visible={showSettings} onClose={() => setShowSettings(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.cardBorder
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  brand: { color: C.text, fontSize: 19, fontWeight: '800', letterSpacing: 0.3 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.green, marginRight: 5 },
  statusText: { color: C.textDim, fontSize: 12 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wakePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, paddingHorizontal: 11, paddingVertical: 7, borderRadius: R.pill },
  wakePillOn: { backgroundColor: 'rgba(52,211,154,0.14)', borderColor: 'rgba(52,211,154,0.4)' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotOn: { backgroundColor: C.green },
  dotOff: { backgroundColor: C.textFaint },
  wakeText: { color: C.textDim, fontSize: 12.5, fontWeight: '600' },
  gearBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  gear: { fontSize: 18 },

  rowUser: { alignItems: 'flex-end', marginBottom: 12 },
  rowBot: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, paddingRight: 36 },
  userBubble: { maxWidth: '84%', paddingVertical: 12, paddingHorizontal: 15, borderRadius: R.lg, borderBottomRightRadius: 6 },
  userText: { color: C.white, fontSize: 15.5, lineHeight: 22, fontWeight: '500' },
  botBubble: { flex: 1, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, paddingVertical: 12, paddingHorizontal: 15, borderRadius: R.lg, borderBottomLeftRadius: 6 },
  botText: { color: C.text, fontSize: 15.5, lineHeight: 22 },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 9,
    paddingHorizontal: 12, paddingTop: 10, paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.cardBorder,
    backgroundColor: 'rgba(8,8,14,0.6)'
  },
  micBtn: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden' },
  micGrad: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  micIcon: { fontSize: 18, color: C.white },
  input: {
    flex: 1, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder,
    color: C.text, borderRadius: R.pill, paddingHorizontal: 18, paddingVertical: 12, fontSize: 15.5
  },
  sendBtn: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden' },
  sendGrad: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sendIcon: { fontSize: 22, color: C.white, fontWeight: '800', marginTop: -2 }
});
