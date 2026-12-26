import { Linking, Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';

/**
 * Open an installed app on the phone. We try the app's deep-link scheme, then
 * each known package variant. If the app isn't installed we DO NOT open the Play
 * Store — we tell the user. The Store opens only when they ask to download/install
 * (install: true), which the AI sets from phrases like "download … from Play Store".
 */
const APPS = {
  facebook:   { scheme: 'fb://',           pkgs: ['com.facebook.katana', 'com.facebook.lite'] },
  messenger:  { scheme: 'fb-messenger://', pkgs: ['com.facebook.orca', 'com.facebook.mlite'] },
  whatsapp:   { scheme: 'whatsapp://',     pkgs: ['com.whatsapp', 'com.whatsapp.w4b'] },
  instagram:  { scheme: 'instagram://',    pkgs: ['com.instagram.android', 'com.instagram.lite'] },
  threads:    { scheme: null,              pkgs: ['com.instagram.barcelona'] },
  twitter:    { scheme: 'twitter://',      pkgs: ['com.twitter.android'] },
  x:          { scheme: 'twitter://',      pkgs: ['com.twitter.android'] },
  youtube:    { scheme: 'vnd.youtube://',  pkgs: ['com.google.android.youtube', 'app.revanced.android.youtube'] },
  tiktok:     { scheme: 'snssdk1233://',   pkgs: ['com.zhiliaoapp.musically', 'com.zhiliaoapp.musically.go', 'com.ss.android.ugc.trill'] },
  telegram:   { scheme: 'tg://',           pkgs: ['org.telegram.messenger'] },
  gmail:      { scheme: 'googlegmail://',  pkgs: ['com.google.android.gm'] },
  maps:       { scheme: 'geo:0,0?q=',      pkgs: ['com.google.android.apps.maps'] },
  chrome:     { scheme: 'googlechrome://', pkgs: ['com.android.chrome'] },
  spotify:    { scheme: 'spotify://',      pkgs: ['com.spotify.music'] },
  badoo:      { scheme: null,              pkgs: ['com.badoo.mobile'] },
  snapchat:   { scheme: 'snapchat://',     pkgs: ['com.snapchat.android'] },
  opera:      { scheme: null,              pkgs: ['com.opera.browser', 'com.opera.mini.native'] },
  settings:   { intent: 'android.settings.SETTINGS' },
  camera:     { intent: 'android.media.action.STILL_IMAGE_CAMERA' }
};

function normalize(name) {
  const n = String(name || '').toLowerCase().trim();
  if (APPS[n]) return n;
  return Object.keys(APPS).find((k) => n.includes(k)) || null;
}

export async function preview(params) {
  const key = normalize(params.app);
  const install = !!params.install;
  return {
    ok: true,
    title: install ? 'Get app from Play Store' : 'Open app',
    detail: (key ? key[0].toUpperCase() + key.slice(1) : String(params.app || '')),
    payload: { key, raw: String(params.app || ''), install }
  };
}

async function tryOpen(url) {
  try { await Linking.openURL(url); return true; } catch { return false; }
}

async function openStore(raw, pkgs) {
  const pkg = pkgs && pkgs[0];
  if (pkg) {
    if (await tryOpen(`market://details?id=${pkg}`)) return true;
    return tryOpen(`https://play.google.com/store/apps/details?id=${pkg}`);
  }
  if (await tryOpen(`market://search?q=${encodeURIComponent(raw)}`)) return true;
  return tryOpen(`https://play.google.com/store/search?q=${encodeURIComponent(raw)}`);
}

export async function run(payload) {
  const { key, raw, install } = payload;
  const app = key ? APPS[key] : null;

  if (Platform.OS !== 'android') {
    if (app && app.scheme) return { ok: await tryOpen(app.scheme) };
    return { ok: false, error: 'Opening apps is supported on Android.' };
  }

  // Explicit "download/install from Play Store"
  if (install) {
    await openStore(raw, app && app.pkgs);
    return { ok: true };
  }

  // System intents (settings, camera)
  if (app && app.intent) {
    try { await IntentLauncher.startActivityAsync(app.intent); return { ok: true }; }
    catch { return { ok: false, error: 'I couldn\u2019t open ' + raw + '.' }; }
  }

  if (app) {
    // 1) Launch the exact package via its real LAUNCHER intent. This is the
    //    reliable way to open another app on Android (Linking can't handle
    //    intent:// URLs). Deterministic: no "open with" chooser.
    for (const pkg of app.pkgs || []) {
      try {
        await IntentLauncher.startActivityAsync('android.intent.action.MAIN', {
          category: 'android.intent.category.LAUNCHER',
          packageName: pkg,
          flags: 0x10000000 // FLAG_ACTIVITY_NEW_TASK
        });
        return { ok: true };
      } catch (e) { /* not this package — try the next */ }
    }
    // 2) Fall back to the deep-link scheme (valid forms open the app too)
    if (app.scheme && (await tryOpen(app.scheme))) return { ok: true };
    // Not installed — tell the user, do NOT open the Store.
    const nice = key[0].toUpperCase() + key.slice(1);
    return { ok: false, error: `${nice} doesn\u2019t seem to be installed on your phone. Say \u201cdownload ${nice} from Play Store\u201d if you\u2019d like to install it.` };
  }

  // Unknown app name
  return { ok: false, error: `I don\u2019t know how to open \u201c${raw}\u201d yet. Say \u201cdownload ${raw} from Play Store\u201d to get it.` };
}
