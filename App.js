import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Font from 'expo-font';
import { Ionicons, Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import RootApp from './src/ui/RootApp';
import OnboardingScreen from './src/onboarding/OnboardingScreen';
import { getPrefs } from './src/store/prefs';

export default function App() {
  const [ready, setReady] = useState(false);
  const [setupDone, setSetupDone] = useState(false);

  async function load() {
    try {
      // Embed + load the icon fonts BEFORE rendering so icons always show in
      // release builds (otherwise they render as blank boxes).
      await Font.loadAsync({
        ...Ionicons.font,
        ...Feather.font,
        ...MaterialCommunityIcons.font
      });
    } catch (e) {}
    try {
      const p = await getPrefs();
      setSetupDone(p.setupDone);
    } catch (e) {}
    setReady(true);
  }
  useEffect(() => { load(); }, []);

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
