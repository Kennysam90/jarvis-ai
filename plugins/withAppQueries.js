/**
 * Android 11+ (API 30) hides other installed apps from us unless we declare a
 * <queries> block. Without it, launching/aliasing another app (WhatsApp,
 * Facebook, Instagram, …) silently fails and Android falls back to a browser
 * "Complete action using" chooser. This plugin declares every app Nova can open
 * — by package name AND by deep-link scheme — so direct-open works reliably.
 */
const { withAndroidManifest } = require('@expo/config-plugins');

const PACKAGES = [
  'com.facebook.katana', 'com.facebook.lite',
  'com.facebook.orca', 'com.facebook.mlite',
  'com.whatsapp', 'com.whatsapp.w4b',
  'com.instagram.android', 'com.instagram.lite', 'com.instagram.barcelona',
  'com.twitter.android',
  'com.google.android.youtube', 'app.revanced.android.youtube',
  'com.zhiliaoapp.musically', 'com.zhiliaoapp.musically.go', 'com.ss.android.ugc.trill',
  'org.telegram.messenger',
  'com.google.android.gm',
  'com.google.android.apps.maps',
  'com.android.chrome',
  'com.spotify.music',
  'com.badoo.mobile',
  'com.snapchat.android',
  'com.opera.browser', 'com.opera.mini.native'
];

const SCHEMES = [
  'fb', 'fb-messenger', 'whatsapp', 'instagram', 'twitter',
  'vnd.youtube', 'snssdk1233', 'tg', 'googlegmail', 'geo',
  'googlechrome', 'spotify', 'snapchat'
];

module.exports = function withAppQueries(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    if (!Array.isArray(manifest.queries)) manifest.queries = [{}];
    const q = manifest.queries[0] || (manifest.queries[0] = {});

    // Declare each package we want to be able to see / launch.
    if (!Array.isArray(q.package)) q.package = [];
    for (const name of PACKAGES) {
      if (!q.package.some((p) => p.$ && p.$['android:name'] === name)) {
        q.package.push({ $: { 'android:name': name } });
      }
    }

    // Also declare the deep-link schemes we resolve.
    if (!Array.isArray(q.intent)) q.intent = [];
    for (const scheme of SCHEMES) {
      q.intent.push({
        action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
        data: [{ $: { 'android:scheme': scheme } }]
      });
    }

    return cfg;
  });
};
