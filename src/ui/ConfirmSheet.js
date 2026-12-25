import React from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from './components';
import { C, G, R } from './theme';

/**
 * The approval gate. The assistant NEVER performs a sensitive action without the
 * user tapping "Approve" here. Money transfers show a red danger style.
 */
function iconFor(preview) {
  if (preview.danger) return 'cash';
  const t = String(preview.title || '').toLowerCase();
  if (t.includes('call')) return 'call';
  if (t.includes('message') || t.includes('sms')) return 'chatbubble-ellipses';
  if (t.includes('appoint') || t.includes('calendar') || t.includes('remind')) return 'calendar';
  if (t.includes('open')) return 'apps';
  return 'checkmark-circle';
}

export default function ConfirmSheet({ visible, preview, assistantName, onConfirm, onCancel }) {
  if (!preview) return null;
  const danger = preview.danger;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <View style={[styles.iconWrap, danger && styles.iconWrapDanger]}>
            <Icon name={iconFor(preview)} size={28} color={danger ? C.red : C.violetLite} />
          </View>
          <Text style={styles.title}>{preview.title}</Text>
          <Text style={styles.detail}>{preview.detail}</Text>

          {danger ? (
            <View style={styles.warnBox}>
              <Icon name="lock-closed" size={15} color="#FFB4BC" style={{ marginRight: 8 }} />
              <Text style={styles.warnText}>You enter your PIN on your SIM to approve. {assistantName || 'Jarvis'} never sees it.</Text>
            </View>
          ) : null}

          <View style={styles.row}>
            <TouchableOpacity style={styles.cancel} onPress={onCancel} activeOpacity={0.8}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmBtn} onPress={onConfirm} activeOpacity={0.88}>
              <LinearGradient colors={danger ? G.danger : G.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.confirmGrad}>
                <Icon name={danger ? 'arrow-forward-circle' : 'checkmark'} size={19} color={C.white} style={{ marginRight: 7 }} />
                <Text style={styles.confirmText}>{danger ? 'Confirm transfer' : 'Approve'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.66)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.bg1, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 32, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder, alignItems: 'center' },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: C.textFaint, marginBottom: 20 },
  iconWrap: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(139,92,246,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  iconWrapDanger: { backgroundColor: 'rgba(251,94,107,0.16)' },
  title: { color: C.text, fontSize: 21, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  detail: { color: C.textDim, fontSize: 16, lineHeight: 23, marginBottom: 20, textAlign: 'center' },
  warnBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(251,94,107,0.1)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(251,94,107,0.3)', borderRadius: R.md, padding: 13, marginBottom: 20 },
  warnText: { color: '#FFB4BC', fontSize: 13, lineHeight: 18, flex: 1 },
  row: { flexDirection: 'row', gap: 12, width: '100%' },
  cancel: { flex: 1, paddingVertical: 16, borderRadius: R.md, alignItems: 'center', backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.cardBorder },
  cancelText: { color: C.textDim, fontWeight: '700', fontSize: 16 },
  confirmBtn: { flex: 1.3, borderRadius: R.md, overflow: 'hidden' },
  confirmGrad: { flexDirection: 'row', paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: C.white, fontWeight: '800', fontSize: 16 }
});
