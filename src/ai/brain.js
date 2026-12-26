import { BROKER_URL, getSecret } from '../config';
import { jarvisSystemPrompt } from './prompt';
import { getMemories } from '../store/memory';

/**
 * Ask Jarvis what to do. Returns { say, action } parsed from the model's JSON.
 * Falls back to a plain-chat reply if JSON can't be parsed.
 */
export async function askJarvis(userText, { userName, assistantName, history = [] } = {}) {
  const now = new Date().toString();
  const memories = await getMemories();
  const system = jarvisSystemPrompt(userName, assistantName, memories) + `\n\nCurrent date/time: ${now}`;

  let raw;
  if (BROKER_URL) {
    raw = await viaBroker(userText, system, history);
  } else {
    const key = await getSecret('geminiKey');
    if (!key) {
      return {
        say: 'I need to be set up first. Open Settings and add your AI key or broker URL.',
        action: { type: 'none', params: {} }
      };
    }
    raw = await viaGemini(userText, system, history, key);
  }
  return parse(raw);
}

/** Recommended for production: your own server holds the AI key. */
async function viaBroker(userText, system, history) {
  const res = await fetch(BROKER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: userText, system, history })
  });
  if (!res.ok) throw new Error('Broker error ' + res.status);
  const data = await res.json();
  return data.reply || data.text || JSON.stringify(data);
}

/** Dev mode: call Gemini directly with an on-device key. */
async function viaGemini(userText, system, history, key) {
  const model = 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const contents = [
    ...history.map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.text }]
    })),
    { role: 'user', parts: [{ text: userText }] }
  ];
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      generationConfig: { temperature: 0.4, responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) throw new Error('Gemini error ' + res.status);
  const data = await res.json();
  return (
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    data.candidates[0].content.parts &&
    data.candidates[0].content.parts[0].text
  ) || '';
}

function parse(raw) {
  const text = String(raw || '').trim();
  // strip accidental code fences
  const cleaned = text.replace(/^```(json)?/i, '').replace(/```$/, '').trim();
  try {
    const obj = JSON.parse(cleaned);
    // Support BOTH a single "action" and a multi-step "actions" array.
    let actions = [];
    if (Array.isArray(obj.actions)) actions = obj.actions.filter((a) => a && a.type && a.type !== 'none');
    else if (obj.action && obj.action.type && obj.action.type !== 'none') actions = [obj.action];
    return { say: obj.say || 'Okay.', actions };
  } catch {
    // Not JSON — treat the whole thing as a spoken reply.
    return { say: text || 'Sorry, I did not get that.', actions: [] };
  }
}
