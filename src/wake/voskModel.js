import { unzipSync } from 'fflate';

/**
 * Manages the offline Vosk voice model used for the silent wake word.
 * The model (~40MB) is NOT bundled in the app — it is downloaded once, only when
 * the user turns on the silent wake word, so the app stays small and no data is
 * spent unless the feature is wanted. Unzipped in pure JS (fflate) so we don't
 * need an extra native unzip library.
 *
 * expo-file-system is loaded lazily (not a top-level import) so this file is safe
 * to ship over-the-air to an older build that doesn't have that native module yet.
 */
const MODEL_URL = 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip';

function FS() {
  try { return require('expo-file-system'); } catch { return null; }
}
function base() { const fs = FS(); return (fs && fs.documentDirectory ? fs.documentDirectory : '') + 'vosk-en/'; }
function readyMarker() { return base() + 'conf/model.conf'; }

export function modelDir() { return base(); }

export async function isModelReady() {
  const FileSystem = FS();
  if (!FileSystem) return false;
  try {
    const info = await FileSystem.getInfoAsync(readyMarker());
    return !!(info && info.exists);
  } catch { return false; }
}

function b64(bytes) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;
    out += chars[b0 >> 2];
    out += chars[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < len ? chars[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < len ? chars[b2 & 63] : '=';
  }
  return out;
}

/**
 * Downloads + unpacks the model. onProgress(fraction 0..1, label) reports status.
 * Returns true on success.
 */
export async function downloadModel(onProgress = () => {}) {
  const FileSystem = FS();
  if (!FileSystem) return false;
  if (await isModelReady()) return true;
  const BASE = base();
  const zipPath = FileSystem.cacheDirectory + 'vosk-en.zip';
  try {
    // 1. Download (0 -> 0.75 of the bar)
    onProgress(0.01, 'Starting download\u2026');
    const dl = FileSystem.createDownloadResumable(MODEL_URL, zipPath, {}, (p) => {
      if (p.totalBytesExpectedToWrite > 0) {
        onProgress(0.75 * (p.totalBytesWritten / p.totalBytesExpectedToWrite), 'Downloading voice model\u2026');
      }
    });
    const res = await dl.downloadAsync();
    if (!res || !res.uri) throw new Error('download failed');

    // 2. Read + unzip in memory
    onProgress(0.8, 'Unpacking\u2026');
    const b64zip = await FileSystem.readAsStringAsync(zipPath, { encoding: FileSystem.EncodingType.Base64 });
    const bin = global.atob ? global.atob(b64zip) : null;
    let zipBytes;
    if (bin) {
      zipBytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) zipBytes[i] = bin.charCodeAt(i);
    } else {
      throw new Error('no base64 decoder');
    }
    const files = unzipSync(zipBytes);

    // 3. Write each file, stripping the top-level folder (vosk-model-small-en-us-0.15/)
    await FileSystem.makeDirectoryAsync(BASE, { intermediates: true }).catch(() => {});
    const names = Object.keys(files);
    let done = 0;
    for (const name of names) {
      const rel = name.replace(/^[^/]+\//, ''); // strip leading folder
      if (!rel || name.endsWith('/')) { done++; continue; }
      const dest = BASE + rel;
      const dir = dest.substring(0, dest.lastIndexOf('/'));
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
      const data = files[name];
      if (data && data.length) {
        await FileSystem.writeAsStringAsync(dest, b64(data), { encoding: FileSystem.EncodingType.Base64 });
      }
      done++;
      onProgress(0.8 + 0.2 * (done / names.length), 'Installing\u2026');
    }
    await FileSystem.deleteAsync(zipPath, { idempotent: true }).catch(() => {});
    onProgress(1, 'Ready');
    return await isModelReady();
  } catch (e) {
    try { await FileSystem.deleteAsync(zipPath, { idempotent: true }); } catch {}
    return false;
  }
}

export async function deleteModel() {
  const FileSystem = FS();
  if (!FileSystem) return;
  try { await FileSystem.deleteAsync(base(), { idempotent: true }); } catch {}
}
