import './src/notifications/headless';
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootApp from './src/ui/RootApp';
import OnboardingScreen from './src/onboarding/OnboardingScreen';
import { getPrefs } from './src/store/prefs';

export default function App() {
  const [ready, setReady] = useState(false);
  const [setupDone, setSetupDone] = useState(false);

  useEffect(() => {
    (async () => {
      try { const p = await getPrefs(); setSetupDone(p.setupDone); } catch (e) {}
      setReady(true);
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!ready ? (
        <View style={{ flex: 1, backgroundColor: '#070510', justifyContent: 'center' }}>
          <ActivityIndicator color="#8B5CF6" />
        </View>
      ) : setupDone ? (
        <RootApp />
      ) : (
        <OnboardingScreen onDone={() => setSetupDone(true)} />
      )}
    </SafeAreaProvider>
  );
}
