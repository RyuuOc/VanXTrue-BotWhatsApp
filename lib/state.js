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

/**
 * State runtime (disimpan di database/db.json) yang menimpa nilai default setting.js:
 * nama bot, nama owner, mode, security, teks welcome/leave, daftar owner/admin/ban, bot on/off, AFK.
 */
import setting from '../setting.js';
import db from './db.js';
import { digits } from './util.js';

export const MODES = ['public', 'privat', 'gruponly', 'pvonly', 'self'];

export function applyOverrides() {
  const s = db.data.settings;
  if (s.botName) setting.botName = s.botName;
  if (s.ownerName) setting.ownerName = s.ownerName;
  if (s.security) Object.assign(setting.security, s.security);
  if (s.welcomeText) setting.welcome.welcome = s.welcomeText;
  if (s.leaveText) setting.welcome.leave = s.leaveText;
}

export const getMode = () => {
  const m = db.getSetting('mode', setting.mode);
  return MODES.includes(m) ? m : 'public';
};
export const setMode = (m) => db.setSetting('mode', m);

export const isBotOn = () => db.getSetting('botOn', true);
export const setBotOn = (v) => db.setSetting('botOn', !!v);

export const getAfk = () => db.getSetting('afk', null);
export const setAfk = (v) => db.setSetting('afk', v);

export function setSecurity(key, value) {
  const s = db.data.settings;
  s.security = { ...(s.security || {}), [key]: value };
  setting.security[key] = value;
  db.save();
}

// ───── daftar (owners / admins / banned) — nilai = nomor (digits) atau jid ─────
const list = (name) => db.getSetting(name, []);
export const inList = (name, ...vals) => { const l = list(name); return vals.filter(Boolean).some((v) => l.includes(v)); };
export function addTo(name, val) { const l = list(name); if (!l.includes(val)) db.setSetting(name, [...l, val]); }
export function removeFrom(name, val) { db.setSetting(name, list(name).filter((x) => x !== val)); }

export const ownerNumbers = () => [...(setting.owner || []), ...list('owners')].map((n) => digits(n)).filter(Boolean);
export const adminNumbers = () => list('admins').map((n) => digits(n));
