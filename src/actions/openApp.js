import { Linking } from 'react-native';

/** Open a common app via its URL scheme, falling back to a web search. */
const SCHEMES = {
  whatsapp: 'whatsapp://',
  youtube: 'vnd.youtube://',
  maps: 'geo:0,0?q=',
  settings: 'app-settings:',
  browser: 'https://www.google.com',
  phone: 'tel:',
  camera: null
};

export async function preview(params) {
  const app = String(params.app || '').toLowerCase().trim();
  return {
    ok: true,
    title: 'Open app',
    detail: app || 'app',
    payload: { app }
  };
}

export async function run(payload) {
  const app = payload.app;
  const scheme = SCHEMES[app];
  try {
    if (scheme) {
      await Linking.openURL(scheme);
      return { ok: true };
    }
    // Unknown app: try an Android intent-style web fallback.
    await Linking.openURL('https://www.google.com/search?q=' + encodeURIComponent(app + ' app'));
    return { ok: true, fallback: true };
  } catch (e) {
    return { ok: false, error: 'Could not open ' + app };
  }
}
