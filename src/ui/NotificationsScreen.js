import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, AppState } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, GlassCard } from './components';
import { C, G, R } from './theme';
import { getNotifications, clearNotifications } from '../store/notifStore';
import { getNotifPermission, requestNotifPermission, notifAvailable } from '../notifications/service';

export default function NotificationsScreen({ onBack }) {
  const [list, setList] = useState([]);
  const [perm, setPerm] = useState('unknown');

  const refresh = useCallback(async () => {
    setList(await getNotifications());
    setPerm(await getNotifPermission());
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const granted = perm === 'authorized';
  const when = (t) => {
    const d = Date.now() - t;
    if (d < 60000) return 'just now';
    if (d < 3600000) return Math.floor(d / 60000) + 'm ago';
    if (d < 86400000) return Math.floor(d / 3600000) + 'h ago';
    return new Date(t).toLocaleDateString();
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}><Icon name="chevron-back" size={22} color={C.text} /></TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity onPress={async () => { await clearNotifications(); refresh(); }} style={styles.backBtn}><Icon name="trash-outline" size={19} color={C.textDim} /></TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        {!notifAvailable() ? (
          <GlassCard style={styles.info}><Text style={styles.infoText}>Notification reading isn\u2019t available on this device.</Text></GlassCard>
        ) : !granted ? (
          <GlassCard style={styles.permCard}>
            <Icon name="information-circle" size={30} color={C.violetLite} />
            <Text style={styles.permTitle}>Let Jarvis read your notifications</Text>
            <Text style={styles.permSub}>
              Grant “Notification access” so Jarvis can tell you what you missed (WhatsApp, calls, SMS, apps). You can turn this off any time in phone Settings.
            </Text>
            <TouchableOpacity activeOpacity={0.9} onPress={requestNotifPermission} style={styles.grantBtn}>
              <LinearGradient colors={G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.grantInner}>
                <Text style={styles.grantText}>Grant access</Text>
              </LinearGradient>
            </TouchableOpacity>
            <Text style={styles.permHint}>After granting, come back here — new notifications will appear.</Text>
          </GlassCard>
        ) : list.length === 0 ? (
          <GlassCard style={styles.info}><Text style={styles.infoText}>No notifications captured yet. New ones will show here, and you can ask Jarvis “what did I miss?”.</Text></GlassCard>
        ) : (
          list.map((n, i) => (
            <GlassCard key={i} style={styles.item}>
              <View style={styles.itemTop}>
                <Text style={styles.app}>{n.app || 'App'}</Text>
                <Text style={styles.time}>{when(n.time)}</Text>
              </View>
              {!!n.title && <Text style={styles.nTitle}>{n.title}</Text>}
              {!!n.text && <Text style={styles.nText}>{n.text}</Text>}
            </GlassCard>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontSize: 18, fontWeight: '800' },
  info: { padding: 18 },
  infoText: { color: C.textDim, fontSize: 14, lineHeight: 20 },
  permCard: { padding: 22, alignItems: 'center' },
  permTitle: { color: C.text, fontSize: 18, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  permSub: { color: C.textDim, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  grantBtn: { marginTop: 18, borderRadius: R.pill, overflow: 'hidden', width: '100%' },
  grantInner: { paddingVertical: 15, alignItems: 'center' },
  grantText: { color: C.white, fontSize: 16, fontWeight: '800' },
  permHint: { color: C.textFaint, fontSize: 12.5, textAlign: 'center', marginTop: 14 },
  item: { padding: 14, marginBottom: 10 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  app: { color: C.violetLite, fontSize: 12.5, fontWeight: '700' },
  time: { color: C.textFaint, fontSize: 12 },
  nTitle: { color: C.text, fontSize: 15, fontWeight: '700' },
  nText: { color: C.textDim, fontSize: 14, lineHeight: 20, marginTop: 2 }
});
