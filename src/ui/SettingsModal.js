import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { getSecret, setSecret, BROKER_URL } from '../config';

export default function SettingsModal({ visible, onClose }) {
  const [userName, setUserName] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [bankTemplate, setBankTemplate] = useState('');

  useEffect(() => {
    if (!visible) return;
    (async () => {
      setUserName((await getSecret('userName')) || '');
      setGeminiKey((await getSecret('geminiKey')) || '');
      setBankTemplate((await getSecret('bankTemplate')) || '');
    })();
  }, [visible]);

  async function save() {
    await setSecret('userName', userName);
    await setSecret('geminiKey', geminiKey);
    await setSecret('bankTemplate', bankTemplate);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={styles.wrap} contentContainerStyle={{ padding: 22, paddingTop: 60 }}>
        <Text style={styles.h1}>Settings</Text>

        <Text style={styles.label}>Your name</Text>
        <TextInput style={styles.input} value={userName} onChangeText={setUserName}
          placeholder="e.g. Kenny" placeholderTextColor="#666" />

        <Text style={styles.label}>Bank USSD transfer template</Text>
        <TextInput style={styles.input} value={bankTemplate} onChangeText={setBankTemplate}
          autoCapitalize="none" placeholder="*737*1*{amount}*{account}#" placeholderTextColor="#666" />
        <Text style={styles.hint}>
          Use your bank's transfer code with {'{amount}'} and {'{account}'} placeholders.
          GTB: *737*1*{'{amount}'}*{'{account}'}#  •  Opay/others vary — check your bank.
          Your PIN is NEVER stored here.
        </Text>

        <Text style={styles.label}>AI key (dev mode)</Text>
        <TextInput style={styles.input} value={geminiKey} onChangeText={setGeminiKey}
          autoCapitalize="none" secureTextEntry placeholder="Gemini API key (testing only)" placeholderTextColor="#666" />
        <Text style={styles.hint}>
          {BROKER_URL
            ? 'A broker URL is configured, so this key is optional.'
            : 'For a public release, use a broker URL instead so the key never ships in the app.'}
        </Text>

        <TouchableOpacity style={styles.save} onPress={save}>
          <Text style={styles.saveText}>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancel} onPress={onClose}>
          <Text style={styles.cancelText}>Close</Text>
        </TouchableOpacity>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0e0e13' },
  h1: { color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 24 },
  label: { color: '#9a9aa5', fontSize: 13, marginTop: 18, marginBottom: 7, textTransform: 'uppercase', letterSpacing: 1 },
  input: { backgroundColor: '#1a1a22', color: '#fff', borderRadius: 12, padding: 14, fontSize: 16 },
  hint: { color: '#6f6f7a', fontSize: 12, marginTop: 6, lineHeight: 17 },
  save: { backgroundColor: '#4f7cff', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 30 },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cancel: { padding: 16, alignItems: 'center', marginTop: 4 },
  cancelText: { color: '#9a9aa5', fontSize: 15 }
});
