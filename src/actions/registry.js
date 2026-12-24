import * as call from './call';
import * as sms from './sms';
import * as money from './money';
import * as calendar from './calendar';
import * as openApp from './openApp';

/**
 * Maps an action type -> its handler and whether it needs explicit confirmation.
 * EVERY action here requires confirmation before it runs (that is the whole
 * safety model). "open_app" is the only low-risk one and is auto-run.
 */
const REGISTRY = {
  call: { mod: call, confirm: true },
  sms: { mod: sms, confirm: true },
  money: { mod: money, confirm: true },
  appointment: { mod: calendar, confirm: true },
  open_app: { mod: openApp, confirm: false }
};

export function isKnown(type) {
  return !!REGISTRY[type];
}

/** Build a preview (what Jarvis is about to do) for the confirm sheet. */
export async function previewAction(type, params) {
  const entry = REGISTRY[type];
  if (!entry) return { ok: false, error: 'I can\u2019t do that yet.' };
  const prev = await entry.mod.preview(params || {});
  return { ...prev, needsConfirm: entry.confirm };
}

/** Actually perform an action from a payload produced by previewAction. */
export async function runAction(type, payload) {
  const entry = REGISTRY[type];
  if (!entry) return { ok: false, error: 'Unknown action.' };
  return entry.mod.run(payload);
}
