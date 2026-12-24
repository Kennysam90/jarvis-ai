/**
 * Always-listening wake word, powered by Picovoice Porcupine.
 *
 * Why Porcupine: it runs a tiny on-device model that listens ONLY for the
 * hotword (not your conversations) using very little battery/CPU — the right
 * way to do "just call its name". The device's full speech recognizer only
 * turns on AFTER the wake word fires.
 *
 * Setup the user does once (in onboarding):
 *   - get a FREE AccessKey at https://console.picovoice.ai
 *   - pick a built-in wake word (Jarvis, Computer, etc.)
 *   - for a fully custom name, train a .ppn on the Picovoice Console (free) and
 *     drop it in — see loadCustom() below.
 *
 * NOTE: to keep listening with the app closed / screen off, Android needs a
 * foreground service (a permanent notification). Configure that on the native
 * side; while the app is open or recently backgrounded this works as-is.
 */
let PorcupineManager = null;
let BuiltInKeywords = null;
try {
  // Lazy require so the JS still loads even before the native module is built.
  const pv = require('@picovoice/porcupine-react-native');
  PorcupineManager = pv.PorcupineManager;
  BuiltInKeywords = pv.BuiltInKeywords;
} catch (e) {
  // Native module not present yet (e.g. before prebuild). startWake() will no-op.
}

// Map our stored wake-word keys -> Porcupine built-in keywords.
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
  jarvis: 'Jarvis',
  computer: 'Computer',
  bumblebee: 'Bumblebee',
  picovoice: 'Picovoice',
  terminator: 'Terminator'
};

let manager = null;

export function wakeAvailable() {
  return !!PorcupineManager;
}

/**
 * Start listening for the chosen wake word. Calls onWake() when it fires.
 * Returns true if listening started.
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
        if (keywordIndex >= 0 && typeof onWake === 'function') onWake();
      },
      (err) => {
        // engine error — stop so we can be restarted cleanly
        console.warn('[wake] error', err && err.message);
      }
    );
    await manager.start();
    return true;
  } catch (e) {
    console.warn('[wake] start failed', e && e.message);
    manager = null;
    return false;
  }
}

export async function stopWake() {
  if (!manager) return;
  try {
    await manager.stop();
    await manager.delete();
  } catch {}
  manager = null;
}

/**
 * OPTIONAL: load a fully custom wake word (the user's own chosen name) from a
 * trained .ppn file bundled with the app.
 *   PorcupineManager.fromKeywordPaths(accessKey, ['custom.ppn'], cb, errCb)
 * Left as a Phase-2 hook.
 */
