import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Long-term memory: facts the assistant remembers about the user (name habits,
 * preferences, important people, accounts described in words, etc.). These are
 * injected into the system prompt so the AI feels like it "knows" the user.
 */
const KEY = 'jarvis.memory';

export async function getMemories() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addMemory(text) {
  const t = String(text || '').trim();
  if (!t) return getMemories();
  const list = await getMemories();
  // de-dupe (case-insensitive)
  if (list.some((m) => m.text.toLowerCase() === t.toLowerCase())) return list;
  list.push({ text: t, at: Date.now() });
  const trimmed = list.slice(-50);
  try { await AsyncStorage.setItem(KEY, JSON.stringify(trimmed)); } catch {}
  return trimmed;
}

export async function removeMemory(index) {
  const list = await getMemories();
  list.splice(index, 1);
  try { await AsyncStorage.setItem(KEY, JSON.stringify(list)); } catch {}
  return list;
}

export async function clearMemories() {
  try { await AsyncStorage.removeItem(KEY); } catch {}
  return [];
}
