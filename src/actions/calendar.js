import * as Calendar from 'expo-calendar';
import { Platform } from 'react-native';
import { ensureCalendar } from '../permissions/manager';

export async function preview(params) {
  const when = new Date(params.when);
  if (isNaN(when.getTime())) return { ok: false, error: 'I need a valid date and time.' };
  const dur = Number(params.durationMins) || 60;
  return {
    ok: true,
    title: '\uD83D\uDCC5 Book appointment',
    detail:
      `${params.title || 'Appointment'}\n` +
      `${when.toLocaleString()}\n` +
      `Duration: ${dur} min` +
      (params.notes ? `\nNotes: ${params.notes}` : ''),
    payload: { title: params.title || 'Appointment', when, dur, notes: params.notes || '' }
  };
}

export async function run(payload) {
  if (!(await ensureCalendar())) return { ok: false, error: 'Calendar permission denied.' };
  const calId = await getWritableCalendarId();
  if (!calId) return { ok: false, error: 'No writable calendar found.' };

  const end = new Date(payload.when.getTime() + payload.dur * 60000);
  await Calendar.createEventAsync(calId, {
    title: payload.title,
    startDate: payload.when,
    endDate: end,
    notes: payload.notes,
    alarms: [{ relativeOffset: -30 }]
  });
  return { ok: true };
}

async function getWritableCalendarId() {
  const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const writable = cals.filter((c) => c.allowsModifications);
  if (!writable.length) return null;
  if (Platform.OS === 'android') {
    const primary = writable.find((c) => c.isPrimary) || writable[0];
    return primary.id;
  }
  const def = await Calendar.getDefaultCalendarAsync();
  return (def && def.id) || writable[0].id;
}
