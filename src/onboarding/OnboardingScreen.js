import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { setSecret } from '../config';
import { setPrefs } from '../store/prefs';
import { WAKE_LABELS } from '../wake/service';
import { ensureMic, ensureContacts } from '../permissions/manager';
import { Orb } from '../ui/components';
import { C, G, R } from '../ui/theme';

/**
 * First-run setup. The user names the assistant, picks the wake word, grants
 * mic/contacts, and (optionally) adds their bank USSD template + keys.
 */
export default function OnboardingScreen({ onDone }) {
  const [assistantName, setAssistantName] = useState('Jarvis');
  const [wakeWord, setWakeWord] = useState('jarvis');
  const [userName, setUserName] = useState('');
  const [picovoiceKey, setPicovoiceKey] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [bankTemplate, setBankTemplate] = useState('');
  const [saving, setSaving] = useState(false);

  async function finish() {
    if (!assistantName.trim()) { Alert.alert('Name needed', 'Give your assistant a name.'); return; }
    setSaving(true);
    try {
      await ensureMic();
      await ensureContacts();
      await setSecret('userName', userName.trim());
      await setSecret('picovoiceKey', picovoiceKey.trim());
      await setSecret('geminiKey', geminiKey.trim());
      await setSecret('bankTemplate', bankTemplate.trim());
      await setPrefs({ setupDone: true, assistantName: assistantName.trim(), wakeWord, wakeEnabled: true });
      onDone();
    } finally {
      setSaving(false);
    }
  }

  const Step = ({ n, title, children }) => (
    <View style={styles.card}>
      <View style={styles.stepHead}>
        <View style={styles.stepNum}><Text style={styles.stepNumText}>{n}</Text></View>
        <Text style={styles.stepTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg0 }}>
      <LinearGradient colors={G.bg} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 56 }}>
          <View style={styles.hero}>
            <Orb size={76} />
            <Text style={styles.h1}>Meet your assistant</Text>
            <Text style={styles.sub}>30-second setup. Everything is editable later in Settings.</Text>
          </View>

          <Step n="1" title="Name your assistant">
            <TextInput style={styles.input} value={assistantName} onChangeText={setAssistantName} placeholder="e.g. Jarvis, Nova, Max" placeholderTextColor={C.textFaint} />
          </Step>

          <Step n="2" title="Wake word">
            <Text style={styles.hint}>What you call out to wake it hands-free when your data is on.</Text>
            <View style={styles.chips}>
              {Object.keys(WAKE_LABELS).map((k) => (
                <TouchableOpacity key={k} onPress={() => setWakeWord(k)} style={[styles.chip, wakeWord === k && styles.chipOn]}>
                  <Text style={[styles.chipText, wakeWord === k && styles.chipTextOn]}>{WAKE_LABELS[k]}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Step>

          <Step n="3" title="Your name">
            <TextInput style={styles.input} value={userName} onChangeText={setUserName} placeholder="e.g. Kenny" placeholderTextColor={C.textFaint} />
          </Step>

          <Step n="4" title="Wake-word key (free)">
            <Text style={styles.hint}>A free Picovoice AccessKey turns on always-listening.</Text>
            <TextInput style={styles.input} value={picovoiceKey} onChangeText={setPicovoiceKey} autoCapitalize="none" placeholder="Picovoice AccessKey" placeholderTextColor={C.textFaint} />
            <TouchableOpacity onPress={() => Linking.openURL('https://console.picovoice.ai/')} style={{ marginTop: 10 }}>
              <Text style={styles.link}>{'\uD83D\uDD11'}  Get a free key at console.picovoice.ai</Text>
            </TouchableOpacity>
          </Step>

          <Step n="5" title="Money transfer (optional)">
            <Text style={styles.hint}>Your bank's USSD code. PIN is never stored. GTB: *737*1*{'{amount}'}*{'{account}'}#</Text>
            <TextInput style={styles.input} value={bankTemplate} onChangeText={setBankTemplate} autoCapitalize="none" placeholder="*737*1*{amount}*{account}#" placeholderTextColor={C.textFaint} />
          </Step>

          <Step n="6" title="AI key (optional)">
            <Text style={styles.hint}>Leave empty {'\u2014'} your app already talks to your NOVA server.</Text>
            <TextInput style={styles.input} value={geminiKey} onChangeText={setGeminiKey} autoCapitalize="none" secureTextEntry placeholder="Gemini key (dev only)" placeholderTextColor={C.textFaint} />
          </Step>

          <TouchableOpacity style={styles.cta} onPress={finish} disabled={saving} activeOpacity={0.9}>
            <LinearGradient colors={G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.ctaGrad}>
              <Text style={styles.ctaText}>{saving ? 'Setting up\u2026' : 'Finish setup'}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginTop: 16, marginBottom: 20 },
  h1: { color: C.text, fontSize: 27, fontWeight: '800', textAlign: 'center', marginTop: 18 },
  sub: { color: C.textDim, fontSize: 14, textAlign: 'center', marginTop: 8, paddingHorizontal: 20, lineHeight: 20 },
  card: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, borderRadius: R.lg, padding: 16, marginTop: 14 },
  stepHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  stepNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(109,94,247,0.2)', borderWidth: StyleSheet.hairlineWidth, borderColor: C.violet, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  stepNumText: { color: C.text, fontSize: 13, fontWeight: '800' },
  stepTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  hint: { color: C.textFaint, fontSize: 12.5, lineHeight: 17, marginBottom: 10 },
  input: { backgroundColor: 'rgba(0,0,0,0.25)', color: C.text, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16 },
  link: { color: C.cyan, fontSize: 14, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: R.pill, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder },
  chipOn: { backgroundColor: 'rgba(109,94,247,0.22)', borderColor: C.violet },
  chipText: { color: C.textDim, fontWeight: '600' },
  chipTextOn: { color: C.text },
  cta: { marginTop: 30, borderRadius: R.lg, overflow: 'hidden' },
  ctaGrad: { paddingVertical: 18, alignItems: 'center' },
  ctaText: { color: C.white, fontWeight: '800', fontSize: 17 }
});
