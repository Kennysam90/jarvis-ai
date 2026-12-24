import React from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';

/**
 * The approval gate. Jarvis NEVER performs a sensitive action without the user
 * tapping "Confirm" here. Money transfers show a red danger style.
 */
export default function ConfirmSheet({ visible, preview, onConfirm, onCancel }) {
  if (!preview) return null;
  const danger = preview.danger;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>{preview.title}</Text>
          <Text style={styles.detail}>{preview.detail}</Text>

          <View style={styles.row}>
            <TouchableOpacity style={[styles.btn, styles.cancel]} onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, danger ? styles.danger : styles.confirm]}
              onPress={onConfirm}
            >
              <Text style={styles.confirmText}>{danger ? 'Confirm transfer' : 'Confirm'}</Text>
            </TouchableOpacity>
          </View>
          {danger ? (
            <Text style={styles.note}>You still enter your PIN on your SIM to approve.</Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#15151b', padding: 22, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 10 },
  detail: { color: '#c7c7d1', fontSize: 16, lineHeight: 23, marginBottom: 22 },
  row: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  cancel: { backgroundColor: '#2a2a33' },
  confirm: { backgroundColor: '#4f7cff' },
  danger: { backgroundColor: '#e5484d' },
  cancelText: { color: '#c7c7d1', fontWeight: '600', fontSize: 16 },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  note: { color: '#8a8a95', fontSize: 13, marginTop: 14, textAlign: 'center' }
});
