import { Linking, Platform } from 'react-native';
import * as IntentLauncher from 'expo-intent-launcher';
import * as call from './call';
import * as sms from './sms';
import * as money from './money';
import * as calendar from './calendar';
import * as openApp from './openApp';
import * as brightness from './brightness';
import { addMemory } from '../store/memory';

let notifee = null, TriggerType = null, AndroidImportance = null;
try {
  const n = require('@notifee/react-native');
  notifee = n.default; TriggerType = n.TriggerType; AndroidImportance = n.AndroidImportance;
} catch (e) {}

const pad = (n) => String(n).padStart(2, '0');
function fmtDur(secs) {
  const m = Math.floor(secs / 60), s = secs % 60;
  return (m ? `${m} min ` : '') + (s ? `${s} sec` : '') || `${secs} sec`;
}
async function open(url) { try { await Linking.openURL(url); return true; } catch { return false; } }

const remember = {
  async preview(p) { const fact = p && p.fact ? String(p.fact) : ''; return { ok: !!fact, title: 'Remember', detail: fact, payload: { fact } }; },
  async run(p) { if (p && p.fact) await addMemory(p.fact); return { ok: true }; }
};

const reminder = {
  async preview(p) {
    const text = String((p && p.text) || '').trim();
    const ts = p && p.when ? Date.parse(p.when) : NaN;
    const ok = !!text && !isNaN(ts) && ts > Date.now() + 2000;
    return {
      ok,
      title: 'Reminder',
      detail: ok ? `${text}\n\u23F0 ${new Date(ts).toLocaleString()}` : 'I need what to remind you about and a future time.',
      payload: { text, ts }
    };
  },
  async run(p) {
    if (!notifee || !TriggerType) return { ok: false, error: 'Reminders aren\u2019t available on this device.' };
    try {
      await notifee.requestPermission();
      await notifee.createChannel({ id: 'reminders', name: 'Reminders', importance: AndroidImportance ? AndroidImportance.HIGH : 4 });
      await notifee.createTriggerNotification(
        {
          title: 'Reminder',
          body: p.text,
          android: { channelId: 'reminders', smallIcon: 'ic_launcher', pressAction: { id: 'default', launchActivity: 'default' } }
        },
        { type: TriggerType.TIMESTAMP, timestamp: p.ts, alarmManager: { allowWhileIdle: true } }
      );
      return { ok: true };
    } catch (e) {
      return { ok: false, error: 'I couldn\u2019t set that reminder.' };
    }
  }
};

const webSearch = {
  async preview(p) { const q = String((p && p.query) || ''); return { ok: !!q, title: 'Search the web', detail: q, payload: { q } }; },
  async run(p) { await open('https://www.google.com/search?q=' + encodeURIComponent(p.q)); return { ok: true }; }
};

const youtube = {
  async preview(p) { const q = String((p && p.query) || ''); return { ok: !!q, title: 'Play on YouTube', detail: q, payload: { q } }; },
  async run(p) { const enc = encodeURIComponent(p.q); if (!(await open('vnd.youtube://results?search_query=' + enc))) await open('https://www.youtube.com/results?search_query=' + enc); return { ok: true }; }
};

const navigate = {
  async preview(p) { const d = String((p && p.destination) || ''); return { ok: !!d, title: 'Directions', detail: d, payload: { d } }; },
  async run(p) { if (!(await open('google.navigation:q=' + encodeURIComponent(p.d)))) await open('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(p.d)); return { ok: true }; }
};

const email = {
  async preview(p) {
    const to = String((p && p.to) || ''), subject = String((p && p.subject) || ''), body = String((p && p.body) || '');
    return { ok: true, title: 'Email', detail: (to ? 'To: ' + to + '\n' : '') + (subject ? subject : body), payload: { to, subject, body } };
  },
  async run(p) { await open('mailto:' + (p.to || '') + '?subject=' + encodeURIComponent(p.subject || '') + '&body=' + encodeURIComponent(p.body || '')); return { ok: true }; }
};

const whatsapp = {
  async preview(p) {
    const num = String((p && p.number) || '').replace(/[^0-9]/g, ''), msg = String((p && p.message) || '');
    return { ok: true, title: 'WhatsApp', detail: (num ? 'To: ' + num + '\n' : '') + msg, payload: { num, msg } };
  },
  async run(p) {
    const q = p.msg ? '?text=' + encodeURIComponent(p.msg) : '';
    const url = p.num ? 'https://wa.me/' + p.num + q : 'whatsapp://send' + q;
    if (!(await open(url))) await open('https://wa.me/' + (p.num || ''));
    return { ok: true };
  }
};

const alarm = {
  async preview(p) {
    const h = parseInt(p && p.hour, 10), m = parseInt((p && p.minute) || 0, 10) || 0, label = String((p && p.label) || 'Alarm');
    const ok = !isNaN(h); return { ok, title: 'Set alarm', detail: ok ? `${pad(h)}:${pad(m)} \u2014 ${label}` : 'I need a time', payload: { h, m, label } };
  },
  async run(p) {
    if (Platform.OS !== 'android') return { ok: false, error: 'Alarms are Android-only.' };
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', {
        extra: { 'android.intent.extra.alarm.HOUR': p.h, 'android.intent.extra.alarm.MINUTES': p.m, 'android.intent.extra.alarm.MESSAGE': p.label, 'android.intent.extra.alarm.SKIP_UI': false }
      });
      return { ok: true };
    } catch { return { ok: false, error: 'I couldn\u2019t open the clock to set the alarm.' }; }
  }
};

const timer = {
  async preview(p) {
    const secs = parseInt(p && p.seconds, 10), label = String((p && p.label) || 'Timer');
    const ok = !isNaN(secs) && secs > 0; return { ok, title: 'Set timer', detail: ok ? `${fmtDur(secs)} \u2014 ${label}` : 'I need a duration', payload: { secs, label } };
  },
  async run(p) {
    if (Platform.OS !== 'android') return { ok: false, error: 'Timers are Android-only.' };
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.SET_TIMER', {
        extra: { 'android.intent.extra.alarm.LENGTH': p.secs, 'android.intent.extra.alarm.MESSAGE': p.label, 'android.intent.extra.alarm.SKIP_UI': false }
      });
      return { ok: true };
    } catch { return { ok: false, error: 'I couldn\u2019t open the clock to set the timer.' }; }
  }
};

/**
 * type -> { handler, needs confirmation }. Anything that spends money, contacts
 * people, or changes device state asks for confirmation first.
 */
const REGISTRY = {
  call: { mod: call, confirm: true },
  sms: { mod: sms, confirm: true },
  money: { mod: money, confirm: true },
  appointment: { mod: calendar, confirm: true },
  open_app: { mod: openApp, confirm: false },
  remember: { mod: remember, confirm: false },
  reminder: { mod: reminder, confirm: false },
  web_search: { mod: webSearch, confirm: false },
  youtube: { mod: youtube, confirm: false },
  navigate: { mod: navigate, confirm: false },
  email: { mod: email, confirm: true },
  whatsapp: { mod: whatsapp, confirm: true },
  alarm: { mod: alarm, confirm: true },
  timer: { mod: timer, confirm: true },
  brightness: { mod: brightness, confirm: false }
};

export function isKnown(type) { return !!REGISTRY[type]; }

export async function previewAction(type, params) {
  const entry = REGISTRY[type];
  if (!entry) return { ok: false, error: 'I can\u2019t do that yet.' };
  const prev = await entry.mod.preview(params || {});
  return { ...prev, needsConfirm: entry.confirm };
}

export async function runAction(type, payload) {
  const entry = REGISTRY[type];
  if (!entry) return { ok: false, error: 'Unknown action.' };
  return entry.mod.run(payload);
}
