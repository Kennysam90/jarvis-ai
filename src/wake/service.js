/**
 * Always-listening wake word — powered by an OFFLINE engine (Vosk).
 *
 * Why offline: the phone's built-in Google recognizer plays a "beep" every time
 * it restarts, which makes continuous listening noisy. Vosk runs fully on-device,
 * listens continuously and SILENTLY (no beep, no internet), so it is the right
 * tool for a background hotword. When it hears the wake word it hands off to the
 * normal (Google) recognizer to capture the actual command.
 *
 * The ~40MB voice model is downloaded once, only when the user turns this on
 * (see voskModel.js), so the app stays small and no data is spent otherwise.
 *
 * Note: Vosk recognizes English words, so clear words ("Computer", "Assistant")
 * detect more reliably than unusual names. The wake word is configurable.
 */
import { isModelReady, downloadModel, modelDir } from './voskModel';

let Vosk = null;
try { Vosk = require('react-native-vosk').default; } catch (e) {}

let notifee = null;
let AndroidImportance = null;
let AndroidForegroundServiceType = null;
try {
  const n = require('@notifee/react-native');
  notifee = n.default;
  AndroidImportance = n.AndroidImportance;
  AndroidForegroundServiceType = n.AndroidForegroundServiceType;
} catch (e) {}

export const WAKE_LABELS = {
  computer: 'Computer', assistant: 'Assistant', jarvis: 'Jarvis', nova: 'Nova', max: 'Max'
};

let vosk = null;
let subs = [];
let running = false;
let modelLoaded = false;
let triggerWord = 'computer';
let onWakeCb = null;
let lastFire = 0;
let fgRunning = false;
let channelReady = false;
let pendingWake = false;
let assistantLabel = 'Jarvis';

function getVosk() {
  if (!Vosk) return null;
  if (!vosk) { try { vosk = new Vosk(); } catch (e) { vosk = null; } }
  return vosk;
}

export function wakeAvailable() { return !!Vosk; }
export function consumePendingWake() { const v = pendingWake; pendingWake = false; return v; }
export function setAssistantLabel(name) { if (name) assistantLabel = name; }
export function isWakeRunning() { return running; }

// Re-exported so the UI can check / trigger the one-time model download.
export { isModelReady, downloadModel };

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
function matches(text) {
  if (!text || !triggerWord) return false;
  const t = text.toLowerCase();
  if (t.includes(triggerWord)) return true;
  // tolerate common mishearings of unusual names
  const aliases = WAKE_ALIASES[triggerWord];
  if (aliases) { for (const a of aliases) if (t.includes(a)) return true; }
  return false;
}

const WAKE_ALIASES = {
  jarvis: ['jarvis', 'travis', 'harvest', 'service', 'jarvis'],
  nova: ['nova', 'no up', 'novo'],
  max: ['max', 'mex']
};

function fireWake() {
  const now = Date.now();
  if (now - lastFire < 3000) return;
  lastFire = now;
  pendingWake = true;
  bringToFront();
  if (typeof onWakeCb === 'function') onWakeCb();
}

function handleText(raw) {
  if (!running) return;
  let text = raw;
  // onResult / onPartialResult may deliver JSON or a bare string
  try { const o = JSON.parse(raw); text = o.text || o.partial || raw; } catch {}
  if (matches(text)) fireWake();
}

async function startRecognizer() {
  const v = getVosk();
  if (!v || !running) return;
  try { await v.start({ grammar: undefined }); } catch (e) {}
}

export async function startWake(wakeWord, onWake) {
  const v = getVosk();
  if (!v) return false;
  triggerWord = String(wakeWord || 'computer').toLowerCase().trim();
  onWakeCb = onWake;
  if (!(await isModelReady())) return false;
  await stopWake();
  try {
    if (!modelLoaded) {
      await v.loadModel(modelDir());
      modelLoaded = true;
    }
    running = true;
    subs.push(v.onResult((txt) => handleText(txt)));
    subs.push(v.onPartialResult((txt) => handleText(txt)));
    subs.push(v.onFinalResult(() => { if (running) setTimeout(startRecognizer, 150); }));
    subs.push(v.onTimeout(() => { if (running) setTimeout(startRecognizer, 150); }));
    subs.push(v.onError(() => { if (running) setTimeout(startRecognizer, 600); }));
    await startRecognizer();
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
  try { vosk && vosk.stop(); } catch {}
  // Keep the model loaded so the next start (after a command) is instant.
}
