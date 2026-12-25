import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { setSecret } from '../config';
import { setPrefs } from '../store/prefs';
import { ensureMic, ensureContacts } from '../permissions/manager';
import { Orb } from '../ui/components';
import { C, G, R } from '../ui/theme';

/**
 * First-run setup. The user names the assistant, sets the wake word, grants
 * mic/contacts, and (optionally) adds their bank USSD template.
 */
export default function OnboardingScreen({ onDone }) {
  const [assistantName, setAssistantName] = useState('Jarvis');
  const [wakeWord, setWakeWord] = useState('');
  const [userName, setUserName] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [bankTemplate, setBankTemplate] = useState('');
  const [saving, setSaving] = useState(false);

  async function finish() {
    const name = assistantName.trim();
    if (!name) { Alert.alert('Name needed', 'Give your assistant a name.'); return; }
    setSaving(true);
    try {
      await ensureMic();
      await ensureContacts();
      await setSecret('userName', userName.trim());
      await setSecret('geminiKey', geminiKey.trim());
      await setSecret('bankTemplate', bankTemplate.trim());
      await setPrefs({ setupDone: true, assistantName: name, wakeWord: (wakeWord.trim() || name), wakeEnabled: false });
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

          <Step n="2" title="Wake word (hands-free)">
            <View style={styles.freeBadge}><Text style={styles.freeBadgeText}>{'\u2713'} Free {'\u2014'} no account, no key</Text></View>
            <Text style={styles.hint}>
              The word you call out to wake it. Uses your phone's own voice recognition {'\u2014'} nothing to sign up for. Leave blank to use the name above.
            </Text>
            <TextInput style={styles.input} value={wakeWord} onChangeText={setWakeWord} placeholder={assistantName || 'Jarvis'} placeholderTextColor={C.textFaint} />
          </Step>

          <Step n="3" title="Your name">
            <TextInput style={styles.input} value={userName} onChangeText={setUserName} placeholder="e.g. Kenny" placeholderTextColor={C.textFaint} />
          </Step>

          <Step n="4" title="Money transfer (optional)">
            <Text style={styles.hint}>Your bank's USSD code. PIN is never stored. GTB: *737*1*{'{amount}'}*{'{account}'}#</Text>
            <TextInput style={styles.input} value={bankTemplate} onChangeText={setBankTemplate} autoCapitalize="none" placeholder="*737*1*{amount}*{account}#" placeholderTextColor={C.textFaint} />
          </Step>

          <Step n="5" title="AI key (optional)">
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
  freeBadge: { alignSelf: 'flex-start', backgroundColor: 'rgba(52,211,154,0.14)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(52,211,154,0.4)', borderRadius: R.pill, paddingHorizontal: 11, paddingVertical: 5, marginBottom: 10 },
  freeBadgeText: { color: C.green, fontSize: 12.5, fontWeight: '700' },
  hint: { color: C.textFaint, fontSize: 12.5, lineHeight: 17, marginBottom: 10 },
  input: { backgroundColor: 'rgba(0,0,0,0.25)', color: C.text, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16 },
  cta: { marginTop: 30, borderRadius: R.lg, overflow: 'hidden' },
  ctaGrad: { paddingVertical: 18, alignItems: 'center' },
  ctaText: { color: C.white, fontWeight: '800', fontSize: 17 }
});
