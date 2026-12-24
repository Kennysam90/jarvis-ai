import * as Speech from 'expo-speech';

export function speak(text) {
  if (!text) return;
  try {
    Speech.stop();
    Speech.speak(String(text), { rate: 1.0, pitch: 1.0 });
  } catch {
    // speaking is best-effort
  }
}

export function stopSpeaking() {
  try {
    Speech.stop();
  } catch {}
}
