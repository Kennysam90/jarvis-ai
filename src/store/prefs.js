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
  assistantName: 'Nova',
  wakeWord: 'nova',
  wakeEnabled: false
};

export async function getPrefs() {
  try {
    const raw = await AsyncStorage.getItem('jarvis.prefs');
    const p = { ...DEFAULTS, ...(raw ? JSON.parse(raw) : {}) };
    // Rebrand migration: installs created before the Nova AI rename kept the old
    // default name. Flip them over so the app is consistently Nova.
    if (p.assistantName === 'Jarvis') p.assistantName = 'Nova';
    if (p.wakeWord === 'jarvis') p.wakeWord = 'nova';
    return p;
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
