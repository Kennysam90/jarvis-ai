import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert
} from 'react-native';
import { setSecret } from '../config';
import { setPrefs } from '../store/prefs';
import { WAKE_LABELS } from '../wake/service';
import { ensureMic, ensureContacts } from '../permissions/manager';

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
    if (!assistantName.trim()) {
      Alert.alert('Name needed', 'Give your assistant a name.');
      return;
    }
    setSaving(true);
    try {
      await ensureMic();
      await ensureContacts();
      await setSecret('userName', userName);
      await setSecret('picovoiceKey', picovoiceKey.trim());
      await setSecret('geminiKey', geminiKey.trim());
      await setSecret('bankTemplate', bankTemplate.trim());
      await setPrefs({
        setupDone: true,
        assistantName: assistantName.trim(),
        wakeWord,
        wakeEnabled: true
      });
      onDone();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 24, paddingTop: 70, paddingBottom: 60 }}>
      <Text style={styles.logo}>🤖</Text>
      <Text style={styles.h1}>Let's set up your assistant</Text>
      <Text style={styles.sub}>Takes 30 seconds. You can change everything later in Settings.</Text>

      <Text style={styles.label}>1 · Name your assistant</Text>
      <TextInput style={styles.input} value={assistantName} onChangeText={setAssistantName}
        placeholder="e.g. Jarvis, Nova, Max" placeholderTextColor="#666" />

      <Text style={styles.label}>2 · Wake word (what you call out)</Text>
      <Text style={styles.hint}>Pick the word that wakes it when your data is on — no need to open the app.</Text>
      <View style={styles.chips}>
        {Object.keys(WAKE_LABELS).map((k) => (
          <TouchableOpacity key={k} onPress={() => setWakeWord(k)}
            style={[styles.chip, wakeWord === k && styles.chipOn]}>
            <Text style={[styles.chipText, wakeWord === k && styles.chipTextOn]}>{WAKE_LABELS[k]}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.hint}>
        Want it to answer to your custom name exactly? That needs a free trained
        model from the Picovoice Console (you can add it later). For now pick the
        closest built-in word above.
      </Text>

      <Text style={styles.label}>3 · Your name (so it knows you)</Text>
      <TextInput style={styles.input} value={userName} onChangeText={setUserName}
        placeholder="e.g. Kenny" placeholderTextColor="#666" />

      <Text style={styles.label}>4 · Wake-word key (free)</Text>
      <Text style={styles.hint}>Get a free AccessKey at console.picovoice.ai — enables always-listening.</Text>
      <TextInput style={styles.input} value={picovoiceKey} onChangeText={setPicovoiceKey}
        autoCapitalize="none" placeholder="Picovoice AccessKey" placeholderTextColor="#666" />

      <Text style={styles.label}>5 · Money transfer (optional)</Text>
      <Text style={styles.hint}>Your bank's USSD code. PIN is never stored. e.g. GTB *737*1*{'{amount}'}*{'{account}'}#</Text>
      <TextInput style={styles.input} value={bankTemplate} onChangeText={setBankTemplate}
        autoCapitalize="none" placeholder="*737*1*{amount}*{account}#" placeholderTextColor="#666" />

      <Text style={styles.label}>6 · AI key (optional for testing)</Text>
      <Text style={styles.hint}>Leave empty if your app is built with a broker URL (recommended).</Text>
      <TextInput style={styles.input} value={geminiKey} onChangeText={setGeminiKey}
        autoCapitalize="none" secureTextEntry placeholder="Gemini key (dev only)" placeholderTextColor="#666" />

      <TouchableOpacity style={styles.cta} onPress={finish} disabled={saving}>
        <Text style={styles.ctaText}>{saving ? 'Setting up…' : 'Finish setup'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0e0e13' },
  logo: { fontSize: 52, textAlign: 'center', marginBottom: 8 },
  h1: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center' },
  sub: { color: '#9a9aa5', fontSize: 14, textAlign: 'center', marginTop: 8, marginBottom: 10 },
  label: { color: '#cfcfe0', fontSize: 15, fontWeight: '700', marginTop: 26, marginBottom: 6 },
  hint: { color: '#6f6f7a', fontSize: 12.5, lineHeight: 17, marginBottom: 8 },
  input: { backgroundColor: '#1a1a22', color: '#fff', borderRadius: 12, padding: 14, fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 4 },
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#1a1a22' },
  chipOn: { backgroundColor: '#4f7cff' },
  chipText: { color: '#c7c7d1', fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  cta: { backgroundColor: '#4f7cff', borderRadius: 16, padding: 17, alignItems: 'center', marginTop: 36 },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 17 }
});
