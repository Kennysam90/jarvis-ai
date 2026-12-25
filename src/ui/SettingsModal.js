import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { getSecret, setSecret, BROKER_URL } from '../config';
import { getPrefs, setPrefs } from '../store/prefs';
import { C, G, R } from './theme';

export default function SettingsModal({ visible, onClose }) {
  const [userName, setUserName] = useState('');
  const [assistantName, setAssistantName] = useState('');
  const [wakeWord, setWakeWord] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [bankTemplate, setBankTemplate] = useState('');

  useEffect(() => {
    if (!visible) return;
    (async () => {
      const p = await getPrefs();
      setUserName((await getSecret('userName')) || '');
      setAssistantName(p.assistantName || 'Jarvis');
      setWakeWord(p.wakeWord || p.assistantName || 'Jarvis');
      setGeminiKey((await getSecret('geminiKey')) || '');
      setBankTemplate((await getSecret('bankTemplate')) || '');
    })();
  }, [visible]);

  async function save() {
    const name = assistantName.trim() || 'Jarvis';
    await setSecret('userName', userName.trim());
    await setSecret('geminiKey', geminiKey.trim());
    await setSecret('bankTemplate', bankTemplate.trim());
    await setPrefs({ assistantName: name, wakeWord: (wakeWord.trim() || name) });
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg0 }}>
        <LinearGradient colors={G.bg} style={StyleSheet.absoluteFill} />
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 48 }}>
            <View style={styles.headerRow}>
              <Text style={styles.h1}>Settings</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}><Text style={styles.closeX}>{'\u2715'}</Text></TouchableOpacity>
            </View>

            <Text style={styles.section}>Identity</Text>
            <View style={styles.card}>
              <Text style={styles.label}>Your name</Text>
              <TextInput style={styles.input} value={userName} onChangeText={setUserName} placeholder="e.g. Kenny" placeholderTextColor={C.textFaint} />
              <Text style={[styles.label, { marginTop: 16 }]}>Assistant name</Text>
              <TextInput style={styles.input} value={assistantName} onChangeText={setAssistantName} placeholder="e.g. Jarvis" placeholderTextColor={C.textFaint} />
            </View>

            <Text style={styles.section}>Hands-free wake word</Text>
            <View style={styles.card}>
              <View style={styles.freeBadge}><Text style={styles.freeBadgeText}>{'\u2713'} Free {'\u2014'} no account needed</Text></View>
              <Text style={styles.labelLead}>
                Uses your phone's own voice recognition. Just say the word below and {assistantName || 'Jarvis'} answers {'\u2014'} no key, no sign-up.
              </Text>
              <Text style={[styles.label, { marginTop: 16 }]}>Word you call out</Text>
              <TextInput style={styles.input} value={wakeWord} onChangeText={setWakeWord} placeholder="e.g. Jarvis" placeholderTextColor={C.textFaint} />
              <Text style={styles.hint}>
                Tip: use a clear, 2+ syllable word so your phone hears it reliably. Then tap the Wake pill on the main screen.
              </Text>
            </View>

            <Text style={styles.section}>Money transfer</Text>
            <View style={styles.card}>
              <Text style={styles.label}>Bank USSD template</Text>
              <TextInput style={styles.input} value={bankTemplate} onChangeText={setBankTemplate} autoCapitalize="none" placeholder="*737*1*{amount}*{account}#" placeholderTextColor={C.textFaint} />
              <Text style={styles.hint}>
                Your bank's transfer code with {'{amount}'} and {'{account}'} placeholders. GTB: *737*1*{'{amount}'}*{'{account}'}#. Your PIN is NEVER stored {'\u2014'} you type it on your SIM.
              </Text>
            </View>

            <Text style={styles.section}>Advanced</Text>
            <View style={styles.card}>
              <Text style={styles.label}>AI key (dev only)</Text>
              <TextInput style={styles.input} value={geminiKey} onChangeText={setGeminiKey} autoCapitalize="none" secureTextEntry placeholder="Gemini API key (optional)" placeholderTextColor={C.textFaint} />
              <Text style={styles.hint}>
                {BROKER_URL ? 'Your NOVA server is connected, so this is optional.' : 'For release, use a broker URL so no key ships in the app.'}
              </Text>
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={save} activeOpacity={0.9}>
              <LinearGradient colors={G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveGrad}>
                <Text style={styles.saveText}>Save changes</Text>
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  h1: { color: C.text, fontSize: 30, fontWeight: '800', letterSpacing: 0.3 },
  closeBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  closeX: { color: C.textDim, fontSize: 16 },
  section: { color: C.textFaint, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 24, marginBottom: 10 },
  card: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, borderRadius: R.lg, padding: 16 },
  freeBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(52,211,154,0.14)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(52,211,154,0.4)', borderRadius: R.pill, paddingHorizontal: 11, paddingVertical: 5, marginBottom: 12 },
  freeBadgeText: { color: C.green, fontSize: 12.5, fontWeight: '700' },
  labelLead: { color: C.textDim, fontSize: 14, lineHeight: 20 },
  label: { color: C.textDim, fontSize: 12.5, marginBottom: 7, fontWeight: '600' },
  input: { backgroundColor: 'rgba(0,0,0,0.25)', color: C.text, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16 },
  hint: { color: C.textFaint, fontSize: 12, marginTop: 8, lineHeight: 17 },
  saveBtn: { marginTop: 28, borderRadius: R.md, overflow: 'hidden' },
  saveGrad: { paddingVertical: 17, alignItems: 'center' },
  saveText: { color: C.white, fontWeight: '800', fontSize: 16.5 }
});
