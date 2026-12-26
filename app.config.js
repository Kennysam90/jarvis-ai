/**
 * Expo config for Jarvis AI (Android).
 *
 * NOTE: This app uses native permissions (calls, SMS, contacts, calendar),
 * so it runs as an EAS *development build* — NOT Expo Go.
 *   npx expo prebuild --platform android
 *   npx expo run:android            (device/emulator over USB)
 * or build an installable APK:
 *   eas build --profile preview --platform android
 */
module.exports = {
  expo: {
    name: 'Nova AI',
    slug: 'jarvis-ai',
    owner: 'kenny508',
    scheme: 'jarvis',
    version: '0.4.0',
    orientation: 'portrait',
    userInterfaceStyle: 'dark',
    icon: './assets/icon.png',
    newArchEnabled: false,
    // Over-the-air updates: future JS/UI changes are pushed with `eas update`
    // and the app applies them on next launch — no reinstall needed.
    runtimeVersion: { policy: 'appVersion' },
    updates: {
      url: 'https://u.expo.dev/04cbeab6-2e58-4abb-b301-e0e454af68a9',
      enabled: true,
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 15000
    },
    android: {
      package: 'com.kenny.jarvisai',
      versionCode: 5,
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#05010F'
      },
      permissions: [
        'android.permission.CALL_PHONE',
        'android.permission.READ_CONTACTS',
        'android.permission.READ_CALENDAR',
        'android.permission.WRITE_CALENDAR',
        'android.permission.RECORD_AUDIO',
        'android.permission.READ_PHONE_STATE',
        'android.permission.FOREGROUND_SERVICE',
        'android.permission.FOREGROUND_SERVICE_MICROPHONE',
        'android.permission.POST_NOTIFICATIONS',
        'android.permission.CAMERA'
        // SEND_SMS is intentionally NOT requested: we use the SMS composer
        // (expo-sms) so the user taps send. Add SEND_SMS only if you ship a
        // native silent-send module and get Play Store approval.
      ]
    },
    plugins: [
      './plugins/withNotifeeMicFgs',
      './plugins/withAllowBackupFix',
      './plugins/withAppQueries',
      'expo-asset',
      [
        'expo-splash-screen',
        {
          image: './assets/splash.png',
          imageWidth: 240,
          resizeMode: 'contain',
          backgroundColor: '#05010F'
        }
      ],
      [
        'expo-image-picker',
        {
          photosPermission: 'Allow $(PRODUCT_NAME) to see photos you choose so it can understand them.',
          cameraPermission: 'Allow $(PRODUCT_NAME) to take a photo for the assistant to look at.'
        }
      ],
      [
        'expo-build-properties',
        {
          android: {
            kotlinVersion: '1.9.25'
          }
        }
      ],
      'expo-secure-store',
      'expo-brightness',
      [
        'expo-speech-recognition',
        {
          microphonePermission: 'Nova listens so you can speak your commands.',
          speechRecognitionPermission: 'Nova converts your speech to text to understand you.'
        }
      ],
      [
        'expo-contacts',
        { contactsPermission: 'Nova uses contacts so you can say "call Mum".' }
      ],
      [
        'expo-calendar',
        { calendarPermission: 'Nova books appointments on your calendar.' }
      ]
    ],
    extra: {
      // Set your NOVA/AI broker endpoint here (recommended for production so the
      // AI key never ships inside the app). Leave empty to use a dev key stored
      // on-device via Settings.
      brokerUrl: process.env.JARVIS_BROKER_URL || 'https://nova-ai-bot-b4bi.onrender.com/jarvis',
      eas: {
        projectId: '04cbeab6-2e58-4abb-b301-e0e454af68a9'
      }
    }
  }
};
