import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Orb, Icon, TypingDots } from './components';
import { C, G, R } from './theme';

export default function ChatScreen({ assistant, draft, clearDraft, onVoice }) {
  const A = assistant;
  const [input, setInput] = useState('');
  const scroller = useRef(null);

  useEffect(() => {
    if (draft != null && draft !== '') { setInput(draft); clearDraft && clearDraft(); }
  }, [draft]);

  useEffect(() => {
    const id = setTimeout(() => scroller.current && scroller.current.scrollToEnd({ animated: true }), 90);
    return () => clearTimeout(id);
  }, [A.messages.length, A.busy]);

  const send = () => { const t = input.trim(); if (!t) return; setInput(''); A.send(t); };
  const micTap = () => { if (A.listening) A.stopListening(); else A.startListening(); };

  const empty = A.messages.length === 0;

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Orb size={38} />
          <View style={{ marginLeft: 11 }}>
            <Text style={styles.brand}>{A.assistantName}</Text>
            <View style={styles.statusRow}>
              <View style={styles.liveDot} />
              <Text style={styles.statusText}>{A.busy ? 'Thinking\u2026' : 'Online'}</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={A.toggleWake} style={[styles.iconBtn, A.wakeOn && styles.iconBtnOn]}>
            <Icon name={A.wakeOn ? 'radio' : 'radio-outline'} size={19} color={A.wakeOn ? C.green : C.textDim} />
          </TouchableOpacity>
          <TouchableOpacity onPress={A.clearChat} style={styles.iconBtn}>
            <Icon name="create-outline" size={19} color={C.textDim} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages */}
      {empty ? (
        <View style={styles.emptyWrap}>
          <Orb size={110} hero />
          <Text style={styles.emptyTitle}>Start a conversation</Text>
          <Text style={styles.emptySub}>Ask a question, or tell {A.assistantName} what to do.</Text>
        </View>
      ) : (
        <ScrollView
          ref={scroller}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 150 }}
          onContentSizeChange={() => scroller.current && scroller.current.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
        >
          {A.messages.map((m, i) =>
            m.role === 'user' ? (
              <View key={i} style={styles.rowUser}>
                <LinearGradient colors={G.user} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.userBubble}>
                  <Text style={styles.userText}>{m.text}</Text>
                </LinearGradient>
              </View>
            ) : (
              <View key={i} style={styles.rowBot}>
                <Orb size={26} style={{ marginRight: 8, marginTop: 2 }} />
                <View style={styles.botBubble}><Text style={styles.botText}>{m.text}</Text></View>
              </View>
            )
          )}
          {A.busy ? (
            <View style={styles.rowBot}>
              <Orb size={26} style={{ marginRight: 8, marginTop: 2 }} />
              <View style={styles.botBubble}><TypingDots /></View>
            </View>
          ) : null}
        </ScrollView>
      )}

      {/* Input */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputWrap}>
          <TouchableOpacity activeOpacity={0.85} onPress={A.seeImage} style={styles.plainBtn}>
            <Icon name="camera" size={22} color={C.violetLite} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} onPress={micTap} style={styles.micBtn}>
            <LinearGradient colors={A.listening ? G.danger : G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.round}>
              <Icon name={A.listening ? 'stop' : 'mic'} size={19} color={C.white} />
            </LinearGradient>
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            value={A.listening ? (A.partial || '') : input}
            onChangeText={setInput}
            editable={!A.listening}
            placeholder={A.listening ? 'Listening\u2026' : `Message ${A.assistantName}`}
            placeholderTextColor={C.textFaint}
            onSubmitEditing={send}
            returnKeyType="send"
            multiline
          />
          <TouchableOpacity activeOpacity={0.85} onPress={send} style={styles.micBtn}>
            <LinearGradient colors={G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.round}>
              <Icon name="arrow-up" size={20} color={C.white} />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.cardBorder },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  brand: { color: C.text, fontSize: 18, fontWeight: '800', letterSpacing: 0.3 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.green, marginRight: 5 },
  statusText: { color: C.textDim, fontSize: 12 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  iconBtnOn: { backgroundColor: 'rgba(52,211,153,0.12)', borderColor: 'rgba(52,211,153,0.4)' },

  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 120 },
  emptyTitle: { color: C.text, fontSize: 20, fontWeight: '800', marginTop: 28 },
  emptySub: { color: C.textDim, fontSize: 14, marginTop: 8, textAlign: 'center', paddingHorizontal: 40 },

  rowUser: { alignItems: 'flex-end', marginBottom: 12 },
  rowBot: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, paddingRight: 34 },
  userBubble: { maxWidth: '84%', paddingVertical: 12, paddingHorizontal: 15, borderRadius: R.lg, borderBottomRightRadius: 6 },
  userText: { color: C.white, fontSize: 15.5, lineHeight: 22, fontWeight: '500' },
  botBubble: { flex: 1, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, paddingVertical: 12, paddingHorizontal: 15, borderRadius: R.lg, borderBottomLeftRadius: 6 },
  botText: { color: C.text, fontSize: 15.5, lineHeight: 22 },

  inputWrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 9, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 96, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.cardBorder, backgroundColor: 'rgba(8,6,16,0.92)' },
  micBtn: { width: 46, height: 46, borderRadius: 23, overflow: 'hidden' },
  plainBtn: { width: 42, height: 46, alignItems: 'center', justifyContent: 'center' },
  round: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, maxHeight: 120, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, color: C.text, borderRadius: R.lg, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 15.5 }
});
