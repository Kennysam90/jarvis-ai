import * as Brightness from 'expo-brightness';

/**
 * Screen brightness control. Changes the WHOLE phone's brightness, which needs
 * the "Modify system settings" (WRITE_SETTINGS) special permission — we ask for
 * it the first time, and the user grants it on the settings screen that opens.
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

async function ensurePermission() {
  try {
    let perm = await Brightness.getPermissionsAsync();
    if (perm.granted) return true;
    perm = await Brightness.requestPermissionsAsync();
    return !!perm.granted;
  } catch { return false; }
}

export async function preview(p) {
  return { ok: true, title: 'Screen brightness', detail: describe(p), payload: { ...(p || {}) } };
}

export async function run(p) {
  const mode = String((p && p.mode) || '').toLowerCase();

  // Auto-brightness toggle
  if (mode === 'auto' || mode === 'manual') {
    if (!(await ensurePermission())) {
      return { ok: false, error: 'I need the "Modify system settings" permission to change brightness. Please allow it and try again.' };
    }
    try {
      await Brightness.setSystemBrightnessModeAsync(
        mode === 'auto' ? Brightness.BrightnessMode.AUTOMATIC : Brightness.BrightnessMode.MANUAL
      );
      return { ok: true };
    } catch { return { ok: false, error: 'I couldn\u2019t change the auto-brightness setting on this phone.' }; }
  }

  if (!(await ensurePermission())) {
    return { ok: false, error: 'I need the "Modify system settings" permission to change your brightness. Please allow it on the screen that opened, then ask me again.' };
  }

  // Work out the target level (0..1)
  let target;
  try {
    if (mode === 'max' || mode === 'full') target = 1;
    else if (mode === 'min' || mode === 'off' || mode === 'dim') target = 0.02;
    else if (mode === 'brighter' || mode === 'up' || mode === 'dimmer' || mode === 'down') {
      let cur = 0.5;
      try { cur = await Brightness.getSystemBrightnessAsync(); } catch {}
      const step = (mode === 'brighter' || mode === 'up') ? 0.2 : -0.2;
      target = Math.max(0.02, Math.min(1, cur + step));
    } else if (p && p.level != null && !isNaN(parseInt(p.level, 10))) {
      target = Math.max(0, Math.min(100, parseInt(p.level, 10))) / 100;
    } else {
      return { ok: false, error: 'Tell me how bright \u2014 e.g. "brightness to 50%", "max", or "dim".' };
    }
    // Make sure manual mode is on so our value actually takes effect.
    try { await Brightness.setSystemBrightnessModeAsync(Brightness.BrightnessMode.MANUAL); } catch {}
    await Brightness.setSystemBrightnessAsync(target);
    return { ok: true };
  } catch {
    return { ok: false, error: 'I couldn\u2019t change the brightness on this phone.' };
  }
}
