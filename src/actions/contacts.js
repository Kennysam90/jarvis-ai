import * as Contacts from 'expo-contacts';
import { ensureContacts } from '../permissions/manager';

/**
 * Resolve a spoken name ("Mum") to a phone number. If the input already looks
 * like a number, it is returned as-is. Returns { number, name } or null.
 */
export async function resolveContact(nameOrNumber) {
  const raw = String(nameOrNumber || '').trim();
  if (!raw) return null;

  // Already a number?
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.replace(/\D/g, '').length >= 7 && /^\+?\d[\d\s-]+$/.test(raw)) {
    return { number: digits, name: raw };
  }

  if (!(await ensureContacts())) return null;

  const { data } = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
    name: raw
  });
  const needle = raw.toLowerCase();
  const match =
    data.find((c) => (c.name || '').toLowerCase() === needle) ||
    data.find((c) => (c.name || '').toLowerCase().includes(needle));

  if (match && match.phoneNumbers && match.phoneNumbers.length) {
    return {
      number: match.phoneNumbers[0].number.replace(/\s/g, ''),
      name: match.name
    };
  }
  return null;
}
