import { PermissionsAndroid, Platform } from 'react-native';
import * as Contacts from 'expo-contacts';
import * as Calendar from 'expo-calendar';

/**
 * Central place to ask for the Android permissions Jarvis needs.
 * Each sensitive capability checks its own permission right before it runs,
 * so the user is always in control.
 */
export async function ensureContacts() {
  const { status } = await Contacts.requestPermissionsAsync();
  return status === 'granted';
}

export async function ensureCalendar() {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  return status === 'granted';
}

export async function ensureCallPhone() {
  if (Platform.OS !== 'android') return false;
  const res = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.CALL_PHONE,
    {
      title: 'Allow Jarvis to place calls',
      message: 'Jarvis dials the number; you can hang up any time.',
      buttonPositive: 'Allow'
    }
  );
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

export async function ensureMic() {
  if (Platform.OS !== 'android') return true;
  const res = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    {
      title: 'Allow Jarvis to listen',
      message: 'So you can speak your commands.',
      buttonPositive: 'Allow'
    }
  );
  return res === PermissionsAndroid.RESULTS.GRANTED;
}
