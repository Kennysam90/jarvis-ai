import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Orb, Icon } from './components';
import { C, G } from './theme';

export default function VoiceScreen({ assistant, onClose }) {
  const A = assistant;
  const baseTick = useRef(A.voiceTick);

  useEffect(() => { baseTick.current = A.voiceTick; A.startListening(); }, []);

  // Only leave once we've actually captured something you said (voiceTick bumps).
  useEffect(() => {
    if (A.voiceTick > baseTick.current) {
      const id = setTimeout(() => onClose && onClose(), 700);
      return () => clearTimeout(id);
    }
  }, [A.voiceTick]);

  const close = () => { A.stopListening(); onClose && onClose(); };
  const retap = () => { if (A.listening) A.stopListening(); else A.startListening(); };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
      <LinearGradient colors={['rgba(139,92,246,0.18)', 'rgba(7,5,16,0)']} style={styles.topGlow} />
      <View style={styles.header}>
        <TouchableOpacity onPress={close} style={styles.closeBtn}>
          <Icon name="chevron-down" size={24} color={C.textDim} />
        </TouchableOpacity>
        <Text style={styles.title}>{A.assistantName}</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.center}>
        <Orb size={220} hero />
        <Text style={styles.status}>{A.listening ? 'Listening…' : A.busy ? 'Thinking…' : 'Tap the mic to talk'}</Text>
        {A.partial ? (
          <Text style={styles.partial}>{A.partial}</Text>
        ) : (
          <Text style={styles.hint}>Say something like “call Mum” or “what’s the time?”</Text>
        )}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity onPress={retap} style={styles.sideBtn}>
          <Icon name={A.listening ? 'stop' : 'mic'} size={22} color={C.textDim} />
        </TouchableOpacity>
        <TouchableOpacity activeOpacity={0.9} onPress={retap} style={styles.micBtn}>
          <LinearGradient colors={A.listening ? G.danger : G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.micInner}>
            <Icon name={A.listening ? 'stop' : 'mic'} size={32} color={C.white} />
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity onPress={close} style={styles.sideBtn}>
          <Icon name="close" size={24} color={C.textDim} />
        </TouchableOpacity>
      </View>

      {/* Always-available way out for people who’d rather type */}
      <TouchableOpacity onPress={close} activeOpacity={0.85} style={styles.typeBtn}>
        <Icon name="keyboard-outline" size={18} color={C.violetLite} />
        <Text style={styles.typeText}>Type instead</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontSize: 17, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  status: { color: C.violetLite, fontSize: 18, fontWeight: '700', marginTop: 44 },
  partial: { color: C.text, fontSize: 20, textAlign: 'center', marginTop: 18, lineHeight: 28, fontWeight: '500' },
  hint: { color: C.textFaint, fontSize: 14, textAlign: 'center', marginTop: 16, lineHeight: 20 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, paddingBottom: 16 },
  typeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 22, marginBottom: 22, borderRadius: 24, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder },
  typeText: { color: C.violetLite, fontSize: 15, fontWeight: '700' },
  sideBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  micBtn: { width: 86, height: 86, borderRadius: 43, overflow: 'hidden' },
  micInner: { flex: 1, alignItems: 'center', justifyContent: 'center' }
});
