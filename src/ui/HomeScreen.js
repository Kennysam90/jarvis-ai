import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Orb, Icon, GlassCard, Avatar, Chip } from './components';
import { C, G, R, greeting } from './theme';

const QUICK = [
  { icon: 'create-outline', color: '#8B5CF6', title: 'Write', sub: 'email, message, post', prompt: 'Help me write ', draft: true },
  { icon: 'document-text-outline', color: '#38BDF8', title: 'Summarize', sub: 'shrink long text', prompt: 'Summarize this:\n', draft: true },
  { icon: 'bulb-outline', color: '#FBBF24', title: 'Ideas', sub: 'brainstorm anything', prompt: 'Give me 5 creative ideas about ', draft: true },
  { icon: 'language-outline', color: '#34D399', title: 'Translate', sub: 'any language', prompt: 'Translate this to English:\n', draft: true },
  { icon: 'help-circle-outline', color: '#EC4899', title: 'Explain', sub: 'simply, step by step', prompt: 'Explain this simply: ', draft: true },
  { icon: 'calendar-outline', color: '#A855F7', title: 'Plan', sub: 'organise my day', prompt: 'Help me plan my day and suggest a simple schedule.', draft: false }
];

const SUGGEST = [
  { label: 'What can you do?', icon: 'sparkles' },
  { label: 'Call Mum', icon: 'call' },
  { label: 'Set a reminder', icon: 'alarm' },
  { label: 'Open WhatsApp', icon: 'logo-whatsapp' }
];

export default function HomeScreen({ assistant, onQuick, onAsk, onVoice, onOpenChat }) {
  const name = assistant.userName || 'there';

  const runQuick = (q) => { if (q.draft) onAsk(q.prompt); else onQuick(q.prompt); };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greet}>{greeting()},</Text>
            <Text style={styles.name}>{name}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={assistant.toggleWake} style={[styles.wakeChip, assistant.wakeOn && styles.wakeChipOn]}>
              <Icon name={assistant.wakeOn ? 'radio' : 'radio-outline'} size={16} color={assistant.wakeOn ? C.green : C.textFaint} />
              <Text style={[styles.wakeText, assistant.wakeOn && { color: C.green }]}>{assistant.wakeOn ? 'Live' : 'Wake'}</Text>
            </TouchableOpacity>
            <Avatar name={assistant.userName || assistant.assistantName} size={42} />
          </View>
        </View>

        {/* Hero orb */}
        <View style={styles.hero}>
          <Orb size={150} hero />
          <Text style={styles.heroTitle}>How may I assist you{'\n'}today?</Text>
          <Text style={styles.heroSub}>Ask anything, or tap a shortcut below</Text>
        </View>

        {/* Suggestion chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {SUGGEST.map((s) => (
            <View key={s.label} style={{ marginRight: 9 }}>
              <Chip label={s.label} icon={s.icon} onPress={() => onQuick(s.label)} />
            </View>
          ))}
        </ScrollView>

        {/* Quick actions grid */}
        <Text style={styles.section}>Quick actions</Text>
        <View style={styles.grid}>
          {QUICK.map((q) => (
            <Pressable key={q.title} onPress={() => runQuick(q)} style={styles.cell}>
              <GlassCard style={styles.quickCard}>
                <View style={[styles.quickIcon, { backgroundColor: q.color + '22', borderColor: q.color + '55' }]}>
                  <Icon name={q.icon} size={22} color={q.color} />
                </View>
                <Text style={styles.quickTitle}>{q.title}</Text>
                <Text style={styles.quickSub}>{q.sub}</Text>
              </GlassCard>
            </Pressable>
          ))}
        </View>

        {/* Capability banner */}
        <Text style={styles.section}>Your assistant can</Text>
        <GlassCard style={styles.banner}>
          {[
            { icon: 'call', color: '#34D399', t: 'Call, text & WhatsApp your contacts' },
            { icon: 'cash', color: '#FBBF24', t: 'Transfer money (you approve + PIN)' },
            { icon: 'alarm', color: '#F472B6', t: 'Set alarms, timers & appointments' },
            { icon: 'navigate', color: '#38BDF8', t: 'Get directions & navigate' },
            { icon: 'logo-youtube', color: '#FB5E6B', t: 'Play music & videos on YouTube' },
            { icon: 'search', color: '#A78BFA', t: 'Search the web & answer questions' },
            { icon: 'apps', color: '#A855F7', t: 'Open any app on your phone' }
          ].map((row, i) => (
            <View key={i} style={[styles.bannerRow, i > 0 && styles.bannerDivider]}>
              <View style={[styles.bannerIcon, { backgroundColor: row.color + '22' }]}>
                <Icon name={row.icon} size={18} color={row.color} />
              </View>
              <Text style={styles.bannerText}>{row.t}</Text>
              <Icon name="chevron-forward" size={16} color={C.textFaint} />
            </View>
          ))}
        </GlassCard>
      </ScrollView>

      {/* Ask bar */}
      <View style={styles.askWrap}>
        <Pressable style={styles.askBar} onPress={() => onAsk('')}>
          <Icon name="sparkles" size={18} color={C.violetLite} />
          <Text style={styles.askPlaceholder}>Ask {assistant.assistantName} anything…</Text>
        </Pressable>
        <TouchableOpacity onPress={onVoice} activeOpacity={0.9} style={styles.askMic}>
          <LinearGradient colors={G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.askMicInner}>
            <Icon name="mic" size={20} color={C.white} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  greet: { color: C.textDim, fontSize: 15 },
  name: { color: C.text, fontSize: 25, fontWeight: '800', marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wakeChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, paddingHorizontal: 11, paddingVertical: 8, borderRadius: R.pill },
  wakeChipOn: { backgroundColor: 'rgba(52,211,153,0.12)', borderColor: 'rgba(52,211,153,0.4)' },
  wakeText: { color: C.textFaint, fontSize: 12.5, fontWeight: '700' },

  hero: { alignItems: 'center', marginTop: 18, marginBottom: 8, paddingHorizontal: 20 },
  heroTitle: { color: C.text, fontSize: 26, fontWeight: '800', textAlign: 'center', marginTop: 24, lineHeight: 32 },
  heroSub: { color: C.textDim, fontSize: 14, textAlign: 'center', marginTop: 8 },

  chipsRow: { paddingHorizontal: 20, paddingVertical: 16 },
  section: { color: C.text, fontSize: 17, fontWeight: '800', paddingHorizontal: 20, marginTop: 10, marginBottom: 12 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 },
  cell: { width: '50%', padding: 6 },
  quickCard: { padding: 15, minHeight: 118, justifyContent: 'flex-start' },
  quickIcon: { width: 44, height: 44, borderRadius: 13, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  quickTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  quickSub: { color: C.textFaint, fontSize: 12.5, marginTop: 3 },

  banner: { marginHorizontal: 20, paddingHorizontal: 16, paddingVertical: 4 },
  bannerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  bannerDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.cardBorder },
  bannerIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  bannerText: { color: C.text, fontSize: 14.5, flex: 1, fontWeight: '500' },

  askWrap: { position: 'absolute', left: 16, right: 16, bottom: 92, flexDirection: 'row', alignItems: 'center', gap: 10 },
  askBar: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(26,18,48,0.92)', borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorderStrong, borderRadius: R.pill, paddingHorizontal: 18, paddingVertical: 15 },
  askPlaceholder: { color: C.textFaint, fontSize: 15 },
  askMic: { width: 52, height: 52, borderRadius: 26, overflow: 'hidden' },
  askMicInner: { flex: 1, alignItems: 'center', justifyContent: 'center' }
});
