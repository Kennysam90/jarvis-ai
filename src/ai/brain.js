import { BROKER_URL, VISION_URL, getSecret } from '../config';
import { jarvisSystemPrompt } from './prompt';
import { getMemories } from '../store/memory';

/**
 * Ask Jarvis what to do. Returns { say, action } parsed from the model's JSON.
 * Falls back to a plain-chat reply if JSON can't be parsed.
 */
export async function askJarvis(userText, { userName, assistantName, history = [], context = '' } = {}) {
  const now = new Date().toString();
  const memories = await getMemories();
  const system = jarvisSystemPrompt(userName, assistantName, memories) +
    (context ? `\n\n${context}` : '') +
    `\n\nCurrent date/time: ${now}`;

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

/**
 * Vision: send a photo (base64) + optional question. Returns { say, actions }.
 */
export async function askJarvisVision(imageBase64, mimeType, userText, { userName, assistantName } = {}) {
  const memories = await getMemories();
  const now = new Date().toString();
  const system = jarvisSystemPrompt(userName, assistantName, memories) +
    `\n\nThe user just sent a photo. Look at it carefully and answer. If they asked something, answer about the image. You may still return actions (e.g. remember, web_search).\n\nCurrent date/time: ${now}`;
  if (!VISION_URL) return { say: 'Vision needs the broker to be set up first.', actions: [] };
  let res;
  try {
    res = await fetchWithTimeout(VISION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: userText || '', system, image: imageBase64, mimeType: mimeType || 'image/jpeg' })
    }, 45000);
  } catch (e) {
    throw new Error(e && e.name === 'AbortError'
      ? 'Looking at that image took too long. Please try again.'
      : 'I couldn\u2019t reach the assistant. Please check your internet and try again.');
  }
  if (!res.ok) throw new Error('The assistant is busy right now. Please try again.');
  const data = await res.json();
  return parse(data.reply || data.text || JSON.stringify(data));
}

/** fetch with an abort timeout so the app never "loads" forever. */
async function fetchWithTimeout(url, opts, ms = 35000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/** Recommended for production: your own server holds the AI key. */
async function viaBroker(userText, system, history) {
  let res;
  try {
    res = await fetchWithTimeout(BROKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: userText, system, history })
    }, 35000);
  } catch (e) {
    throw new Error(e && e.name === 'AbortError'
      ? 'That took too long. Please try again.'
      : 'I couldn\u2019t reach the assistant. Please check your internet and try again.');
  }
  if (!res.ok) throw new Error('The assistant is busy right now. Please try again.');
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
