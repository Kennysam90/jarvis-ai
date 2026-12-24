import { Linking, Platform } from 'react-native';
import { resolveContact } from './contacts';
import { ensureCallPhone } from '../permissions/manager';

/**
 * Place a call. Returns a human summary for the confirm sheet via preview(),
 * then run() performs it.
 */
export async function preview(params) {
  const c = await resolveContact(params.name);
  if (!c) return { ok: false, error: `I couldn't find "${params.name}" in your contacts.` };
  return {
    ok: true,
    title: 'Call',
    detail: `${c.name}\n${c.number}`,
    payload: c
  };
}

export async function run(payload) {
  const url = `tel:${payload.number}`;
  // With CALL_PHONE granted we can place it directly; otherwise open the dialer.
  const granted = Platform.OS === 'android' ? await ensureCallPhone() : false;
  // Linking.openURL('tel:') opens the dialer pre-filled. For a true auto-place
  // call, add a native module (react-native-immediate-phone-call) in a later
  // phase; the pre-filled dialer keeps us Play Store friendly for now.
  await Linking.openURL(url);
  return { ok: true, placed: granted };
}
