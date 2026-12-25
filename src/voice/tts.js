import * as Speech from 'expo-speech';

let warmed = false;

/**
 * Warm up the TTS engine at app start so the FIRST reply speaks instantly
 * instead of after a cold-start pause. Loading the voice list spins up the
 * native engine; the tiny muted utterance primes the audio pipeline.
 */
export async function warmUpTts() {
  if (warmed) return;
  warmed = true;
  try { await Speech.getAvailableVoicesAsync(); } catch {}
  try { Speech.speak('\u00a0', { language: 'en-US', volume: 0, rate: 2 }); } catch {}
  setTimeout(() => { try { Speech.stop(); } catch {} }, 60);
}

export function speak(text) {
  if (!text) return;
  try {
    Speech.stop();
    Speech.speak(String(text), { language: 'en-US', rate: 1.05, pitch: 1.03 });
  } catch {
    // speaking is best-effort
  }
}

export function stopSpeaking() {
  try { Speech.stop(); } catch {}
}
