const { withAndroidManifest } = require('expo/config-plugins');

/**
 * The notification-listener library declares android:allowBackup="false" on its
 * <application>, which can conflict with the app manifest during the merge.
 * Force our value with tools:replace so the build never fails on it.
 */
module.exports = function withAllowBackupFix(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$ = manifest.$ || {};
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    const app = manifest.application && manifest.application[0];
    if (app) {
      app.$ = app.$ || {};
      app.$['android:allowBackup'] = 'true';
      const existing = app.$['tools:replace'];
      const parts = (existing ? existing.split(',') : []).map((s) => s.trim());
      if (!parts.includes('android:allowBackup')) parts.push('android:allowBackup');
      app.$['tools:replace'] = parts.join(',');
    }
    return cfg;
  });
};
