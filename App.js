import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ChatScreen from './src/ui/ChatScreen';
import OnboardingScreen from './src/onboarding/OnboardingScreen';
import { getPrefs } from './src/store/prefs';

export default function App() {
  const [ready, setReady] = useState(false);
  const [setupDone, setSetupDone] = useState(false);

  async function load() {
    const p = await getPrefs();
    setSetupDone(p.setupDone);
    setReady(true);
  }
  useEffect(() => { load(); }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!ready ? (
        <View style={{ flex: 1, backgroundColor: '#0e0e13', justifyContent: 'center' }}>
          <ActivityIndicator color="#4f7cff" />
        </View>
      ) : setupDone ? (
        <ChatScreen />
      ) : (
        <OnboardingScreen onDone={() => setSetupDone(true)} />
      )}
    </SafeAreaProvider>
  );
}
