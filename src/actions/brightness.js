import { Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';

/**
 * Screen brightness control. Changes the WHOLE phone's brightness, which needs
 * the "Modify system settings" (WRITE_SETTINGS) special permission — we ask for
 * it the first time, and the user grants it on the settings screen that opens.
 *
 * expo-brightness is loaded lazily so this file is safe to ship over-the-air to
 * an older build that doesn't have the native module yet (it just falls back to
 * opening the display settings there).
 *
 * AI params:
 *   { level: 0-100 }                      set to an exact percentage
 *   { mode: "max" | "full" }              brightest
 *   { mode: "min" | "off" | "dim" }       lowest
 *   { mode: "brighter" | "up" }           step up
 *   { mode: "dimmer" | "down" }           step down
 *   { mode: "auto" }                      turn auto-brightness ON
 *   { mode: "manual" }                    turn auto-brightness OFF
 */

function getBrightness() {
  try { return require('expo-brightness'); } catch { return null; }
}

function describe(p) {
  const mode = String((p && p.mode) || '').toLowerCase();
  const hasLevel = p && p.level != null && !isNaN(parseInt(p.level, 10));
  if (mode === 'auto') return 'Turn ON auto-brightness';
  if (mode === 'manual') return 'Turn OFF auto-brightness';
  if (mode === 'max' || mode === 'full') return 'Brightness to maximum';
  if (mode === 'min' || mode === 'off' || mode === 'dim') return 'Brightness to lowest';
  if (mode === 'brighter' || mode === 'up') return 'Turn brightness up';
  if (mode === 'dimmer' || mode === 'down') return 'Turn brightness down';
  if (hasLevel) return `Brightness to ${Math.max(0, Math.min(100, parseInt(p.level, 10)))}%`;
  return 'Adjust brightness';
}

async function openDisplaySettings() {
  try { await IntentLauncher.startActivityAsync('android.settings.DISPLAY_SETTINGS'); return true; } catch { return false; }
}

async function ensurePermission(B) {
  try {
    let perm = await B.getPermissionsAsync();
    if (perm.granted) return true;
    perm = await B.requestPermissionsAsync();
    return !!perm.granted;
  } catch { return false; }
}

export async function preview(p) {
  return { ok: true, title: 'Screen brightness', detail: describe(p), payload: { ...(p || {}) } };
}

export async function run(p) {
  if (Platform.OS !== 'android') return { ok: false, error: 'Brightness control is Android-only.' };
  const B = getBrightness();
  // Older build without the native module: degrade gracefully to display settings.
  if (!B) {
    await openDisplaySettings();
    return { ok: true, note: 'opened-settings' };
  }

  const mode = String((p && p.mode) || '').toLowerCase();

  if (mode === 'auto' || mode === 'manual') {
    if (!(await ensurePermission(B))) return { ok: false, error: 'I need the "Modify system settings" permission. Please allow it, then ask me again.' };
    try {
      await B.setSystemBrightnessModeAsync(mode === 'auto' ? B.BrightnessMode.AUTOMATIC : B.BrightnessMode.MANUAL);
      return { ok: true };
    } catch { await openDisplaySettings(); return { ok: true, note: 'opened-settings' }; }
  }

  if (!(await ensurePermission(B))) {
    return { ok: false, error: 'I need the "Modify system settings" permission to change your brightness. Please allow it on the screen that opened, then ask me again.' };
  }

  let target;
  try {
    if (mode === 'max' || mode === 'full') target = 1;
    else if (mode === 'min' || mode === 'off' || mode === 'dim') target = 0.02;
    else if (mode === 'brighter' || mode === 'up' || mode === 'dimmer' || mode === 'down') {
      let cur = 0.5;
      try { cur = await B.getSystemBrightnessAsync(); } catch {}
      const step = (mode === 'brighter' || mode === 'up') ? 0.2 : -0.2;
      target = Math.max(0.02, Math.min(1, cur + step));
    } else if (p && p.level != null && !isNaN(parseInt(p.level, 10))) {
      target = Math.max(0, Math.min(100, parseInt(p.level, 10))) / 100;
    } else {
      return { ok: false, error: 'Tell me how bright \u2014 e.g. "brightness to 50%", "max", or "dim".' };
    }
    try { await B.setSystemBrightnessModeAsync(B.BrightnessMode.MANUAL); } catch {}
    await B.setSystemBrightnessAsync(target);
    return { ok: true };
  } catch {
    await openDisplaySettings();
    return { ok: true, note: 'opened-settings' };
  }
}
