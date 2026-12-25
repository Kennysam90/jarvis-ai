import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Orb, Icon, GlassCard } from './components';
import { C, G, R } from './theme';
import { getMemories, addMemory, removeMemory, clearMemories } from '../store/memory';

export default function MemoryScreen({ onBack }) {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState('');

  const load = useCallback(async () => setItems(await getMemories()), []);
  useEffect(() => { load(); }, [load]);

  const add = async () => { if (!draft.trim()) return; setItems(await addMemory(draft)); setDraft(''); };
  const del = async (i) => setItems(await removeMemory(i));
  const clearAll = () => Alert.alert('Clear memory?', 'This forgets everything the assistant has learned about you.', [
    { text: 'Cancel' },
    { text: 'Clear', style: 'destructive', onPress: async () => setItems(await clearMemories()) }
  ]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.iconBtn}><Icon name="chevron-back" size={22} color={C.textDim} /></TouchableOpacity>
        <Text style={styles.title}>Memory</Text>
        <TouchableOpacity onPress={clearAll} style={styles.iconBtn}><Icon name="trash-outline" size={19} color={C.red} /></TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Orb size={70} hero />
          <Text style={styles.heroTitle}>What I remember</Text>
          <Text style={styles.heroSub}>Your assistant uses these to give you answers that fit you. Stored only on this phone.</Text>
        </View>

        <View style={styles.addRow}>
          <TextInput style={styles.input} value={draft} onChangeText={setDraft} placeholder="Add something to remember…" placeholderTextColor={C.textFaint} />
          <TouchableOpacity onPress={add} style={styles.addBtn}><Icon name="add" size={24} color={C.white} /></TouchableOpacity>
        </View>

        {items.length === 0 ? (
          <GlassCard style={styles.empty}>
            <Icon name="sparkles-outline" size={26} color={C.violetLite} />
            <Text style={styles.emptyText}>Nothing yet. Tell the assistant things like “I bank with GTBank” or “my sister’s name is Ada” and it’ll remember.</Text>
          </GlassCard>
        ) : (
          items.map((m, i) => (
            <GlassCard key={i} style={styles.item}>
              <View style={styles.itemDot} />
              <Text style={styles.itemText}>{m.text}</Text>
              <TouchableOpacity onPress={() => del(i)} hitSlop={10}><Icon name="close" size={18} color={C.textFaint} /></TouchableOpacity>
            </GlassCard>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  title: { color: C.text, fontSize: 18, fontWeight: '800' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center', justifyContent: 'center' },
  hero: { alignItems: 'center', marginBottom: 22 },
  heroTitle: { color: C.text, fontSize: 20, fontWeight: '800', marginTop: 16 },
  heroSub: { color: C.textDim, fontSize: 13.5, textAlign: 'center', marginTop: 8, lineHeight: 19, paddingHorizontal: 10 },
  addRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  input: { flex: 1, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, color: C.text, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15 },
  addBtn: { width: 50, height: 50, borderRadius: R.md, backgroundColor: C.violet, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', padding: 24 },
  emptyText: { color: C.textDim, fontSize: 14, textAlign: 'center', marginTop: 12, lineHeight: 20 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 15, marginBottom: 10 },
  itemDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.violetLite, marginRight: 12 },
  itemText: { color: C.text, fontSize: 15, flex: 1, lineHeight: 20 }
});
