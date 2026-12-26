/**
 * Always-listening wake word — powered by the phone's OWN built-in speech
 * recognizer (via expo-speech-recognition). No account, no API key, no company
 * email, completely free.
 *
 * How it works: we run continuous recognition in the background and watch the
 * transcript for your assistant's name. When it hears the name, it wakes up and
 * starts listening for your command. A foreground service (notifee) keeps it
 * alive with the screen off when the OS allows it.
 *
 * Trade-offs vs. a dedicated hotword engine: continuous recognition uses more
 * battery and may beep on some phones, but it needs no signup and listens for
 * YOUR chosen name, not a fixed list.
 */
let SR = null;
try {
  SR = require('expo-speech-recognition').ExpoSpeechRecognitionModule;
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

// Kept for backwards compatibility with older callers (no longer a fixed list).
export const WAKE_LABELS = {
  jarvis: 'Jarvis', computer: 'Computer', bumblebee: 'Bumblebee', nova: 'Nova', max: 'Max'
};

let subs = [];
let running = false;
let triggerWord = 'jarvis';
let onWakeCb = null;
let lastFire = 0;
let fgRunning = false;
let channelReady = false;
let pendingWake = false;
let assistantLabel = 'Jarvis';

// Built fresh on each start so we can prefer the on-device recognizer (no beep,
// no network, far smoother for always-listening) when the phone supports it.
function buildOpts() {
  let onDevice = false;
  try { onDevice = !!(SR && SR.supportsOnDeviceRecognition && SR.supportsOnDeviceRecognition()); } catch (e) {}
  return {
    lang: 'en-US',
    interimResults: true,
    continuous: true,
    addsPunctuation: false,
    requiresOnDeviceRecognition: onDevice,
    androidIntentOptions: {
      EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 1000,
      EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 8000,
      EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 8000
    }
  };
}

export function wakeAvailable() { return !!SR; }
export function consumePendingWake() { const v = pendingWake; pendingWake = false; return v; }
export function setAssistantLabel(name) { if (name) assistantLabel = name; }

/** True when the engine is running as a background wake listener. */
export function isWakeRunning() { return running; }

// ---- foreground service (notifee) ----
if (notifee) {
  try { notifee.registerForegroundService(() => new Promise(() => {})); } catch (e) {}
}

async function ensureChannel() {
  if (!notifee || channelReady) return;
  try {
    await notifee.createChannel({ id: 'wake', name: 'Wake word', importance: AndroidImportance ? AndroidImportance.LOW : 2 });
    await notifee.createChannel({ id: 'wake-alert', name: 'Assistant', importance: AndroidImportance ? AndroidImportance.HIGH : 4 });
    channelReady = true;
  } catch (e) {}
}

async function startForeground() {
  if (!notifee || fgRunning) return;
  try {
    await ensureChannel();
    try { await notifee.requestPermission(); } catch (e) {}
    const android = { channelId: 'wake', asForegroundService: true, ongoing: true, smallIcon: 'ic_launcher', pressAction: { id: 'default', launchActivity: 'default' } };
    if (AndroidForegroundServiceType) android.foregroundServiceTypes = [AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_MICROPHONE];
    await notifee.displayNotification({ id: 'wake-fgs', title: `${assistantLabel} is listening`, body: `Say "${triggerWord}" anytime \u2014 tap to open`, android });
    fgRunning = true;
  } catch (e) { fgRunning = false; }
}

async function stopForeground() {
  if (!notifee || !fgRunning) return;
  try { await notifee.stopForegroundService(); } catch (e) {}
  try { await notifee.cancelNotification('wake-fgs'); } catch (e) {}
  fgRunning = false;
}

async function bringToFront() {
  if (!notifee) return;
  try {
    await ensureChannel();
    await notifee.displayNotification({
      id: 'wake-alert', title: assistantLabel, body: 'Yes? Tap to talk.',
      android: { channelId: 'wake-alert', importance: AndroidImportance ? AndroidImportance.HIGH : 4, smallIcon: 'ic_launcher', fullScreenAction: { id: 'default', launchActivity: 'default' }, pressAction: { id: 'default', launchActivity: 'default' }, timeoutAfter: 15000 }
    });
  } catch (e) {}
}

// ---- wake detection ----
function onResult(e) {
  if (!running) return;
  const r = e && e.results && e.results[0];
  const t = (r && r.transcript ? String(r.transcript) : '').toLowerCase();
  if (!t || !triggerWord) return;
  if (t.includes(triggerWord)) {
    const now = Date.now();
    if (now - lastFire < 3000) return;
    lastFire = now;
    pendingWake = true;
    bringToFront();
    if (typeof onWakeCb === 'function') onWakeCb();
  }
}

function restart() {
  if (!running || !SR) return;
  try { SR.start(buildOpts()); } catch (e) {}
}

/**
 * Start listening for the wake word (the assistant's name). Calls onWake() when
 * it fires. Returns true if listening started.
 */
export async function startWake(wakeWord, onWake) {
  if (!SR) return false;
  triggerWord = String(wakeWord || 'jarvis').toLowerCase().trim();
  onWakeCb = onWake;
  await stopWake();
  try {
    const perm = await SR.requestPermissionsAsync();
    if (!perm || !perm.granted) return false;
    running = true;
    subs.push(SR.addListener('result', onResult));
    subs.push(SR.addListener('end', () => { if (running) setTimeout(restart, 900); }));
    subs.push(SR.addListener('error', () => { if (running) setTimeout(restart, 1400); }));
    SR.start(buildOpts());
    await startForeground();
    return true;
  } catch (e) {
    running = false;
    await stopForeground();
    return false;
  }
}

export async function stopWake() {
  running = false;
  await stopForeground();
  subs.forEach((s) => { try { s && s.remove && s.remove(); } catch {} });
  subs = [];
  try { SR && SR.stop(); } catch {}
  try { SR && SR.abort && SR.abort(); } catch {}
}
