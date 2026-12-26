import React, { useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, G } from './theme';
import { BottomNav } from './components';
import HomeScreen from './HomeScreen';
import ChatScreen from './ChatScreen';
import VoiceScreen from './VoiceScreen';
import MemoryScreen from './MemoryScreen';
import NotificationsScreen from './NotificationsScreen';
import ProfileScreen from './ProfileScreen';
import ConfirmSheet from './ConfirmSheet';
import SettingsModal from './SettingsModal';
import { useAssistant } from './useAssistant';

export default function RootApp() {
  const A = useAssistant();
  const [tab, setTab] = useState('home');
  const [draft, setDraft] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  const goChatWith = useCallback((text) => { A.send(text); setTab('chat'); }, [A]);
  const goChatDraft = useCallback((text) => { setDraft(text || ''); setTab('chat'); }, []);
  const openVoice = useCallback(() => setTab('voice'), []);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg0 }}>
      <LinearGradient colors={G.bg} style={StyleSheet.absoluteFill} />

      <View style={{ flex: 1 }}>
        {tab === 'home' && (
          <HomeScreen assistant={A} onQuick={goChatWith} onAsk={goChatDraft} onVoice={openVoice} onOpenChat={() => setTab('chat')} />
        )}
        {tab === 'chat' && (
          <ChatScreen assistant={A} draft={draft} clearDraft={() => setDraft('')} onVoice={openVoice} />
        )}
        {tab === 'voice' && (
          <VoiceScreen assistant={A} onClose={() => setTab('chat')} />
        )}
        {tab === 'memory' && (
          <MemoryScreen onBack={() => setTab('home')} />
        )}
        {tab === 'notifs' && (
          <NotificationsScreen onBack={() => setTab('profile')} />
        )}
        {tab === 'profile' && (
          <ProfileScreen assistant={A} onOpenSettings={() => setShowSettings(true)} onOpenMemory={() => setTab('memory')} onOpenNotifications={() => setTab('notifs')} />
        )}
      </View>

      {tab !== 'voice' && (
        <BottomNav tab={tab} onTab={setTab} onMic={openVoice} />
      )}

      <ConfirmSheet
        visible={!!A.confirm}
        preview={A.confirm && A.confirm.preview}
        assistantName={A.confirm && A.confirm.assistantName}
        onConfirm={A.onConfirm}
        onCancel={A.onCancel}
      />
      <SettingsModal visible={showSettings} onClose={() => { setShowSettings(false); A.reloadCfg(); }} />
    </View>
  );
}
