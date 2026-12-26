import { AppRegistry } from 'react-native';
import { RNAndroidNotificationListenerHeadlessJsName } from 'react-native-android-notification-listener';
import { addNotification } from '../store/notifStore';

/**
 * Runs in the background whenever a notification arrives (even with the app
 * closed), and saves it so Jarvis can tell the user what they missed.
 */
const headlessNotificationListener = async ({ notification } = {}) => {
  try {
    if (!notification) return;
    const n = typeof notification === 'string' ? JSON.parse(notification) : notification;
    await addNotification({
      app: n.app,
      title: n.title,
      text: n.text || n.bigText || n.subText || '',
      time: n.time ? Number(n.time) : Date.now()
    });
  } catch (e) {}
};

try {
  AppRegistry.registerHeadlessTask(RNAndroidNotificationListenerHeadlessJsName, () => headlessNotificationListener);
} catch (e) {}
