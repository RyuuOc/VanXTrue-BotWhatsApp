/*
 * <==Jangan Hapus CREDIT, Hargai Creator.==>
 * <===================================>
 * Name: 𝙑𝙖𝙣𝙓𝙏𝙧𝙪𝙚
 * Creator: 𝙓𝙞𝙤𝙉𝙞𝙑
 * System: Plugin ESM
 *
 * Source: https://whatsapp.com/channel/0029Vb9bleQ35fM4xLbGaZ31
 * Update di saluran Versi Terbaru di Channel gua.
 * <===================================>
 * <==Jangan Hapus CREDIT, Hargai Creator.==>
 */

import axios from 'axios';

export const UA = 'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
export const http = axios.create({ timeout: 45000, headers: { 'User-Agent': UA }, validateStatus: () => true });

export async function getBuffer(url, headers = {}) {
  const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 60000, headers: { 'User-Agent': UA, ...headers }, maxContentLength: 120 * 1024 * 1024 });
  return { buffer: Buffer.from(r.data), mime: String(r.headers['content-type'] || '').split(';')[0] };
}

const TEXT_KEYS = ['result', 'response', 'answer', 'message', 'text', 'output', 'content', 'reply', 'data'];
/** Ambil jawaban teks dari JSON API apa pun (cari key umum, lalu string terpanjang) */
export function pickText(v, depth = 0) {
  if (typeof v === 'string') return v;
  if (!v || typeof v !== 'object' || depth > 6) return '';
  for (const k of TEXT_KEYS) if (k in v) { const t = pickText(v[k], depth + 1); if (t) return t; }
  let best = '';
  for (const x of Object.values(v)) { const t = pickText(x, depth + 1); if (t.length > best.length) best = t; }
  return best;
}

/** Ambil URL pertama dari JSON (opsional: harus cocok regex) */
export function pickUrl(v, re = null, depth = 0) {
  if (typeof v === 'string') return /^https?:\/\//i.test(v) && (!re || re.test(v)) ? v : '';
  if (!v || typeof v !== 'object' || depth > 7) return '';
  for (const x of Object.values(v)) { const u = pickUrl(x, re, depth + 1); if (u) return u; }
  return '';
}

/** Upload sementara ke catbox.moe → URL publik (dibutuhkan API yang minta URL gambar) */
export async function uploadTemp(buffer, filename = 'image.jpg') {
  const fd = new FormData();
  fd.append('reqtype', 'fileupload');
  fd.append('fileToUpload', new Blob([buffer]), filename);
  const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000) });
  const t = (await r.text()).trim();
  if (!/^https?:\/\//.test(t)) throw new Error(`upload gagal: ${t.slice(0, 80)}`);
  return t;
}
