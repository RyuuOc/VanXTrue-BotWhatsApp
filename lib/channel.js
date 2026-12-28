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
 * Saluran WhatsApp: ambil JID dari link (sekali), dan auto-follow untuk setiap nomor bot.
 */
import fs from 'fs';
import path from 'path';
import setting from '../setting.js';
import db from './db.js';
import log from './log.js';
import { resolveRoot } from './paths.js';

const inviteCode = () => String(setting.channel.link || '').match(/channel\/([A-Za-z0-9_-]+)/)?.[1] || '';

/** JID saluran aktif: setting.channel.jid → hasil resolve (tersimpan di db) → placeholder */
export function getChannelJid() {
  return setting.channel.jid || db.getSetting('channelJid', '') || '120363000000000000@newsletter';
}

export async function resolveChannel(sock) {
  if (setting.channel.jid || db.getSetting('channelJid', '')) return getChannelJid();
  const code = inviteCode();
  if (!code) return null;
  try {
    const meta = await sock.newsletterMetadata('invite', code);
    if (meta?.id) { db.setSetting('channelJid', meta.id); log.ok(`Saluran terdeteksi: ${meta.name || ''} (${meta.id})`); return meta.id; }
  } catch (e) { log.warn(`Gagal membaca saluran dari link: ${e.message}`); }
  return null;
}

/** Follow saluran sekali per sesi (ditandai file .followed di folder sesi) */
export async function autoFollow(sock, sessionDir) {
  if (!setting.channel.autoFollow) return;
  const mark = path.join(resolveRoot(sessionDir), '.followed');
  try {
    if (fs.existsSync(mark)) return;
    const jid = await resolveChannel(sock);
    if (!jid) return;
    await sock.newsletterFollow(jid);
    fs.writeFileSync(mark, String(Date.now()));
    log.ok(`Bot ${sock.user?.id?.split(':')[0]} follow saluran ${setting.channel.name}`);
  } catch (e) {
    const msg = String(e.message || e);
    if (/already|followed|subscribed/i.test(msg)) { try { fs.writeFileSync(mark, '1'); } catch {} return; }
    log.warn(`Auto-follow saluran gagal: ${msg}`);
  }
}
