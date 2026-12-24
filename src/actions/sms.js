import * as SMS from 'expo-sms';
import { resolveContact } from './contacts';

/**
 * Send an SMS. We open the SMS composer pre-filled with the recipient and text;
 * the user taps Send. This is deliberate: it is the "permission" moment AND it
 * keeps the app compliant with Play Store SMS policy.
 */
export async function preview(params) {
  const c = await resolveContact(params.name);
  if (!c) return { ok: false, error: `I couldn't find "${params.name}" in your contacts.` };
  return {
    ok: true,
    title: 'Send message',
    detail: `To: ${c.name} (${c.number})\n\n"${params.message || ''}"`,
    payload: { number: c.number, message: params.message || '' }
  };
}

export async function run(payload) {
  const available = await SMS.isAvailableAsync();
  if (!available) return { ok: false, error: 'SMS is not available on this device.' };
  const { result } = await SMS.sendSMSAsync([payload.number], payload.message);
  return { ok: result !== 'cancelled', result };
}
