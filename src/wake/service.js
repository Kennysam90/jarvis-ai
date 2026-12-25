/**
 * Always-listening wake word, powered by Picovoice Porcupine, kept alive in the
 * background by an Android foreground service (notifee).
 *
 * Why Porcupine: a tiny on-device model that listens ONLY for the hotword (not
 * your conversations), using very little battery/CPU. The full speech recognizer
 * only turns on AFTER the wake word fires.
 *
 * Background behaviour:
 *   - When wake is enabled we start a foreground service (a permanent
 *     "listening" notification). Android keeps the process + microphone alive
 *     even with the screen off, as long as battery optimisation is disabled for
 *     the app on that phone.
 *   - When the wake word fires while the app is in the background, we post a
 *     full-screen notification that brings the app forward and it starts
 *     listening for your command.
 *
 * Everything here is defensive: if a native module is missing or a background
 * start is blocked by the OS, we fall back to in-app listening and never crash.
 */
let PorcupineManager = null;
let BuiltInKeywords = null;
try {
  const pv = require('@picovoice/porcupine-react-native');
  PorcupineManager = pv.PorcupineManager;
  BuiltInKeywords = pv.BuiltInKeywords;
} catch (e) {}

let notifee = null;
let AndroidImportance = null;
let AndroidForegroundServiceType = null;
try {
  const n = require('@notifee/react-native');
  notifee = n.default;
  AndroidImportance = n.AndroidImportance;
  AndroidForegroundServiceType = n.AndroidForegroundServiceType;
} catch (e) {}

export const WAKE_WORDS = BuiltInKeywords
  ? {
      jarvis: BuiltInKeywords.JARVIS,
      computer: BuiltInKeywords.COMPUTER,
      bumblebee: BuiltInKeywords.BUMBLEBEE,
      picovoice: BuiltInKeywords.PICOVOICE,
      terminator: BuiltInKeywords.TERMINATOR
    }
  : { jarvis: 'jarvis', computer: 'computer', bumblebee: 'bumblebee', picovoice: 'picovoice', terminator: 'terminator' };

export const WAKE_LABELS = {
  jarvis: 'Jarvis', computer: 'Computer', bumblebee: 'Bumblebee', picovoice: 'Picovoice', terminator: 'Terminator'
};

let manager = null;
let fgRunning = false;
let channelReady = false;
let pendingWake = false;
let assistantLabel = 'Jarvis';

export function wakeAvailable() { return !!PorcupineManager; }

/** The UI calls this on resume to see if a background wake is waiting to talk. */
export function consumePendingWake() { const v = pendingWake; pendingWake = false; return v; }

export function setAssistantLabel(name) { if (name) assistantLabel = name; }

// Register the foreground-service runner once. It stays alive until stopped.
if (notifee) {
  try {
    notifee.registerForegroundService(() => new Promise(() => {}));
  } catch (e) {}
}

async function ensureChannel() {
  if (!notifee || channelReady) return 'wake';
  try {
    await notifee.createChannel({ id: 'wake', name: 'Wake word', importance: AndroidImportance ? AndroidImportance.LOW : 2 });
    await notifee.createChannel({ id: 'wake-alert', name: 'Assistant', importance: AndroidImportance ? AndroidImportance.HIGH : 4 });
    channelReady = true;
  } catch (e) {}
  return 'wake';
}

async function startForeground() {
  if (!notifee || fgRunning) return;
  try {
    await ensureChannel();
    try { await notifee.requestPermission(); } catch (e) {}
    const android = {
      channelId: 'wake',
      asForegroundService: true,
      ongoing: true,
      smallIcon: 'ic_launcher',
      pressAction: { id: 'default', launchActivity: 'default' },
      colorized: true
    };
    if (AndroidForegroundServiceType) {
      android.foregroundServiceTypes = [AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MICROPHONE];
    }
    await notifee.displayNotification({
      id: 'wake-fgs',
      title: `${assistantLabel} is listening`,
      body: 'Say the wake word anytime \u2014 tap to open',
      android
    });
    fgRunning = true;
  } catch (e) {
    // Background start blocked (e.g. Android 14 restriction) -> in-app listening still works.
    fgRunning = false;
  }
}

async function stopForeground() {
  if (!notifee || !fgRunning) return;
  try { await notifee.stopForegroundService(); } catch (e) {}
  try { await notifee.cancelNotification('wake-fgs'); } catch (e) {}
  fgRunning = false;
}

// When the wake word fires in the background, bring the app to the front.
async function bringToFront() {
  if (!notifee) return;
  try {
    await ensureChannel();
    await notifee.displayNotification({
      id: 'wake-alert',
      title: `${assistantLabel}`,
      body: 'Yes? Tap to talk.',
      android: {
        channelId: 'wake-alert',
        importance: AndroidImportance ? AndroidImportance.HIGH : 4,
        smallIcon: 'ic_launcher',
        fullScreenAction: { id: 'default', launchActivity: 'default' },
        pressAction: { id: 'default', launchActivity: 'default' },
        timeoutAfter: 15000
      }
    });
  } catch (e) {}
}

/**
 * Start listening for the chosen wake word. Calls onWake() when it fires.
 * Returns true if listening started. A foreground service keeps it alive in the
 * background when possible.
 */
export async function startWake(accessKey, wakeKey, onWake) {
  if (!PorcupineManager || !accessKey) return false;
  await stopWake();
  const keyword = WAKE_WORDS[wakeKey] || WAKE_WORDS.jarvis;
  try {
    manager = await PorcupineManager.fromBuiltInKeywords(
      accessKey,
      [keyword],
      (keywordIndex) => {
        if (keywordIndex >= 0) {
          pendingWake = true;
          bringToFront();
          if (typeof onWake === 'function') onWake();
        }
      },
      (err) => { console.warn('[wake] error', err && err.message); }
    );
    await manager.start();
    await startForeground();
    return true;
  } catch (e) {
    console.warn('[wake] start failed', e && e.message);
    manager = null;
    await stopForeground();
    return false;
  }
}

export async function stopWake() {
  await stopForeground();
  if (!manager) return;
  try { await manager.stop(); await manager.delete(); } catch {}
  manager = null;
}
