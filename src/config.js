import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

/**
 * Jarvis configuration.
 *
 * Two ways to power the AI:
 *  1) brokerUrl (recommended for a product you SELL): the app POSTs the user's
 *     text to YOUR server (e.g. a /jarvis endpoint on NOVA AI) which holds the
 *     Gemini/FreeAI key. The key NEVER ships in the app. Set JARVIS_BROKER_URL.
 *  2) dev key on-device: paste a Gemini key in Settings; stored in SecureStore.
 *     Fine for testing, NOT for a public release (keys can be extracted).
 */
export const BROKER_URL =
  (Constants.expoConfig &&
    Constants.expoConfig.extra &&
    Constants.expoConfig.extra.brokerUrl) ||
  '';

// Vision endpoint lives next to the chat endpoint on the same broker.
export const VISION_URL = BROKER_URL
  ? (/\/jarvis$/.test(BROKER_URL) ? BROKER_URL.replace(/\/jarvis$/, '/jarvis-vision') : BROKER_URL + '-vision')
  : '';

const KEYS = {
  geminiKey: 'jarvis.geminiKey',
  bankTemplate: 'jarvis.bankTemplate', // e.g. "*737*1*{amount}*{account}#"
  userName: 'jarvis.userName',
  picovoiceKey: 'jarvis.picovoiceKey' // free AccessKey from console.picovoice.ai
};

export async function getSecret(name) {
  try {
    return await SecureStore.getItemAsync(KEYS[name] || name);
  } catch {
    return null;
  }
}

export async function setSecret(name, value) {
  try {
    await SecureStore.setItemAsync(KEYS[name] || name, String(value || ''));
    return true;
  } catch {
    return false;
  }
}

export { KEYS };
