import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Recent phone notifications captured by the notification listener. Stored so the
 * user (and the AI) can read "what did I miss?". Capped to the latest 60.
 */
const KEY = 'jarvis.notifications';
const MAX = 60;

export async function getNotifications() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addNotification(n) {
  try {
    const list = await getNotifications();
    const item = {
      app: String(n.app || '').slice(0, 80),
      title: String(n.title || '').slice(0, 200),
      text: String(n.text || '').slice(0, 500),
      time: n.time || Date.now()
    };
    if (!item.title && !item.text) return;
    // Skip our own foreground-service / ongoing notifications.
    if (/nova|jarvis|listening/i.test(item.title) && /tap to/i.test(item.text)) return;
    list.unshift(item);
    await AsyncStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {}
}

export async function clearNotifications() {
  try { await AsyncStorage.removeItem(KEY); } catch {}
}
