/**
 * Phone-notification access via react-native-android-notification-listener.
 * The user must grant "Notification access" in a special Android settings screen;
 * requestPermission() opens it. Captured notifications are stored by the headless
 * task (see registerNotifTask) so Jarvis can tell the user what they missed.
 */
let RN = null;
try { RN = require('react-native-android-notification-listener').default; } catch (e) {}

export function notifAvailable() { return !!RN; }

export async function getNotifPermission() {
  if (!RN) return 'unavailable';
  try { return await RN.getPermissionStatus(); } catch { return 'unknown'; }
}

export function requestNotifPermission() {
  if (!RN) return;
  try { RN.requestPermission(); } catch (e) {}
}
