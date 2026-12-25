import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Non-secret preferences (secrets live in config.js / SecureStore).
 *  - setupDone     : has first-run onboarding finished
 *  - assistantName : what the user named the AI (display + spoken back)
 *  - wakeWord      : which built-in hotword triggers it (key of WAKE_WORDS)
 *  - wakeEnabled   : is always-listening turned on
 */
const DEFAULTS = {
  setupDone: false,
  assistantName: 'Jarvis',
  wakeWord: 'jarvis',
  wakeEnabled: false
};

export async function getPrefs() {
  try {
    const raw = await AsyncStorage.getItem('jarvis.prefs');
    return { ...DEFAULTS, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

export async function setPrefs(patch) {
  const cur = await getPrefs();
  const next = { ...cur, ...patch };
  try {
    await AsyncStorage.setItem('jarvis.prefs', JSON.stringify(next));
  } catch {}
  return next;
}
