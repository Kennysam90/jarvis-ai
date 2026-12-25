/**
 * Config plugin: declare the notifee foreground service as a "microphone" type
 * service. Android 14+ (targetSdk 34+) refuses to start a microphone foreground
 * service unless the service in the merged manifest declares that type, so we
 * override notifee's service node here.
 */
const { withAndroidManifest } = require('@expo/config-plugins');

const SERVICE_NAME = 'app.notifee.core.ForegroundService';

module.exports = function withNotifeeMicFgs(config) {
  return withAndroidManifest(config, (cfg) => {
    try {
      const manifest = cfg.modResults.manifest;
      manifest.$ = manifest.$ || {};
      manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] || 'http://schemas.android.com/tools';

      const app = manifest.application && manifest.application[0];
      if (!app) return cfg;
      app.service = (app.service || []).filter(
        (s) => !(s.$ && s.$['android:name'] === SERVICE_NAME)
      );
      app.service.push({
        $: {
          'android:name': SERVICE_NAME,
          'android:foregroundServiceType': 'microphone',
          'tools:replace': 'android:foregroundServiceType'
        }
      });
    } catch (e) {
      // Never fail prebuild over this; background FGS just falls back.
    }
    return cfg;
  });
};
