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

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const isOn = (v) => v === true || String(v).toLowerCase() === 'on';
export const digits = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');

/** Ganti {variabel} di template pesan */
export function fill(str, vars = {}) {
  return String(str ?? '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Cari kandidat terdekat untuk kata yang typo. Return nama atau null. */
export function closest(word, candidates) {
  word = String(word || '').toLowerCase();
  if (!word) return null;
  let best = null;
  let bestD = Infinity;
  for (const c of candidates) {
    let d = levenshtein(word, c);
    if (word.length >= 3 && c.startsWith(word)) d = Math.min(d, 1);
    if (d < bestD) { bestD = d; best = c; }
  }
  const limit = word.length <= 3 ? 1 : word.length <= 6 ? 2 : 3;
  return best && bestD > 0 && bestD <= limit ? best : null;
}

export function formatUptime(sec) {
  sec = Math.floor(sec);
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return [d && `${d}h`, (d || h) && `${h}j`, (d || h || m) && `${m}m`, `${s}d`].filter(Boolean).join(' ');
}

export function formatBytes(n) {
  if (!n) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), u.length - 1);
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`;
}

export function nowString(tz = 'Asia/Jakarta') {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: tz }).format(new Date()) + ' WIB';
}

export function greeting(tz = 'Asia/Jakarta') {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: tz }).format(new Date()));
  if (h < 4) return 'Selamat dini hari 🌙';
  if (h < 11) return 'Selamat pagi ☀️';
  if (h < 15) return 'Selamat siang 🌤';
  if (h < 18) return 'Selamat sore 🌇';
  return 'Selamat malam 🌃';
}
