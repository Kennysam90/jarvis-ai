import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Icon, GlassCard } from './components';
import { C, R } from './theme';

export default function ProfileScreen({ assistant, onOpenSettings, onOpenMemory, onOpenNotifications }) {
  const A = assistant;

  const Row = ({ icon, color, title, sub, onPress, right }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: color + '22' }]}><Icon name={icon} size={19} color={color} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {right || <Icon name="chevron-forward" size={17} color={C.textFaint} />}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>Profile</Text>

        <GlassCard style={styles.profileCard}>
          <Avatar name={A.userName || A.assistantName} size={64} />
          <View style={{ marginLeft: 16, flex: 1 }}>
            <Text style={styles.profileName}>{A.userName || 'Your name'}</Text>
            <Text style={styles.profileSub}>Powered by {A.assistantName}</Text>
          </View>
          <TouchableOpacity onPress={onOpenSettings} style={styles.editBtn}><Icon name="pencil" size={17} color={C.violetLite} /></TouchableOpacity>
        </GlassCard>

        <Text style={styles.section}>Assistant</Text>
        <GlassCard style={styles.group}>
          <Row icon="sparkles" color={C.violet} title="Memory" sub="What the assistant remembers" onPress={onOpenMemory} />
          <View style={styles.divider} />
          <Row icon="information-circle" color={C.cyan} title="Phone notifications" sub="Let Jarvis read what you missed" onPress={onOpenNotifications} />
          <View style={styles.divider} />
          <Row icon="radio" color={C.green} title="Wake word"
            sub={A.wakeDownloading ? `Downloading voice pack\u2026 ${Math.round((A.wakeProgress || 0) * 100)}%` : (A.wakeOn ? 'Listening silently \u2014 no beep' : 'Tap to turn on (silent, offline)')}
            onPress={A.wakeDownloading ? undefined : A.toggleWake}
            right={A.wakeDownloading
              ? <Text style={{ color: C.green, fontSize: 13, fontWeight: '700' }}>{Math.round((A.wakeProgress || 0) * 100)}%</Text>
              : <View style={[styles.toggle, A.wakeOn && styles.toggleOn]}><View style={[styles.knob, A.wakeOn && styles.knobOn]} /></View>} />
          <View style={styles.divider} />
          <Row icon="options" color={C.cyan} title="Settings" sub="Name, wake word, bank, keys" onPress={onOpenSettings} />
        </GlassCard>

        <Text style={styles.section}>About</Text>
        <GlassCard style={styles.group}>
          <Row icon="shield-checkmark" color={C.green} title="Privacy" sub="Actions need your approval; PIN never stored" onPress={() => {}} />
          <View style={styles.divider} />
          <Row icon="information-circle" color={C.violetLite} title="Version" sub="Jarvis AI 1.0" onPress={() => {}} right={<Text style={styles.ver}>1.0</Text>} />
        </GlassCard>

        <Text style={styles.footer}>Your data stays on your phone.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  h1: { color: C.text, fontSize: 30, fontWeight: '800', marginBottom: 18 },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  profileName: { color: C.text, fontSize: 19, fontWeight: '800' },
  profileSub: { color: C.textDim, fontSize: 13.5, marginTop: 3 },
  editBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  section: { color: C.textFaint, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 26, marginBottom: 10 },
  group: { paddingHorizontal: 6 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 10 },
  rowIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  rowTitle: { color: C.text, fontSize: 15.5, fontWeight: '600' },
  rowSub: { color: C.textFaint, fontSize: 12.5, marginTop: 2 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: C.cardBorder, marginLeft: 61 },
  toggle: { width: 46, height: 28, borderRadius: 14, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, justifyContent: 'center', paddingHorizontal: 3 },
  toggleOn: { backgroundColor: 'rgba(52,211,153,0.3)', borderColor: C.green },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.textFaint },
  knobOn: { backgroundColor: C.green, alignSelf: 'flex-end' },
  ver: { color: C.textFaint, fontSize: 13 },
  footer: { color: C.textFaint, fontSize: 12.5, textAlign: 'center', marginTop: 24 }
});
