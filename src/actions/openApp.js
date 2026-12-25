import { Linking, Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';

/**
 * Open an installed app on the phone.
 * Strategy (Android):
 *   1) try the app's deep-link scheme (e.g. fb://)
 *   2) try launching its package directly via an Android intent
 *   3) if not installed, open its Play Store page (never a web search)
 */
const APPS = {
  facebook:   { scheme: 'fb://',             pkg: 'com.facebook.katana' },
  messenger:  { scheme: 'fb-messenger://',   pkg: 'com.facebook.orca' },
  whatsapp:   { scheme: 'whatsapp://',       pkg: 'com.whatsapp' },
  instagram:  { scheme: 'instagram://',      pkg: 'com.instagram.android' },
  twitter:    { scheme: 'twitter://',        pkg: 'com.twitter.android' },
  x:          { scheme: 'twitter://',        pkg: 'com.twitter.android' },
  youtube:    { scheme: 'vnd.youtube://',    pkg: 'com.google.android.youtube' },
  tiktok:     { scheme: 'snssdk1233://',     pkg: 'com.zhiliaoapp.musically' },
  telegram:   { scheme: 'tg://',             pkg: 'org.telegram.messenger' },
  gmail:      { scheme: 'googlegmail://',    pkg: 'com.google.android.gm' },
  maps:       { scheme: 'geo:0,0?q=',        pkg: 'com.google.android.apps.maps' },
  chrome:     { scheme: 'googlechrome://',   pkg: 'com.android.chrome' },
  spotify:    { scheme: 'spotify://',        pkg: 'com.spotify.music' },
  settings:   { scheme: null,                pkg: null, intent: 'android.settings.SETTINGS' },
  camera:     { scheme: null,                pkg: null, intent: 'android.media.action.IMAGE_CAPTURE' }
};

function normalize(name) {
  const n = String(name || '').toLowerCase().trim();
  if (APPS[n]) return n;
  // loose contains match ("my facebook" -> facebook)
  return Object.keys(APPS).find((k) => n.includes(k)) || null;
}

export async function preview(params) {
  const key = normalize(params.app);
  return {
    ok: true,
    title: 'Open app',
    detail: key ? key[0].toUpperCase() + key.slice(1) : String(params.app || ''),
    payload: { key, raw: String(params.app || '') }
  };
}

async function tryOpen(url) {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function run(payload) {
  const { key, raw } = payload;
  const app = key ? APPS[key] : null;

  if (Platform.OS !== 'android') {
    if (app && app.scheme) return { ok: await tryOpen(app.scheme) };
    return { ok: false, error: 'Opening apps is supported on Android.' };
  }

  // Settings / system intents
  if (app && app.intent) {
    try {
      await IntentLauncher.startActivityAsync(app.intent);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not open ' + raw };
    }
  }

  if (app) {
    // 1) deep-link scheme
    if (app.scheme && (await tryOpen(app.scheme))) return { ok: true };
    // 2) launch the installed package directly
    if (app.pkg && (await tryOpen(`intent://#Intent;package=${app.pkg};end`))) return { ok: true };
    // 3) not installed -> Play Store page
    if (app.pkg) {
      if (await tryOpen(`market://details?id=${app.pkg}`)) return { ok: true, note: 'not_installed' };
      await tryOpen(`https://play.google.com/store/apps/details?id=${app.pkg}`);
      return { ok: true, note: 'not_installed' };
    }
  }

  // Unknown app name -> search it on the Play Store (not the web)
  await tryOpen(`market://search?q=${encodeURIComponent(raw)}`);
  return { ok: true, note: 'unknown' };
}
