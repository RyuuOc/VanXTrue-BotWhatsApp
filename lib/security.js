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

import setting from '../setting.js';
import log from './log.js';
import { isOn, fill } from './util.js';

const sec = () => setting.security || {};
const opt = () => setting.securityOptions || {};
const msgs = () => setting.messages || {};

const cd = new Map();
const onCooldown = (k, ms) => {
  const now = Date.now();
  if ((cd.get(k) || 0) > now) return true;
  cd.set(k, now + ms);
  return false;
};
setInterval(() => { const n = Date.now(); for (const [k, v] of cd) if (v < n) cd.delete(k); }, 60000).unref();

const INVISIBLE = /[\u0300-\u036f\u0483-\u0489\u0591-\u05bd\u0610-\u061a\u064b-\u065f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2066-\u2069\ufe00-\ufe0f\ufeff]/g;

function detectBug(ctx) {
  const o = opt().antibug || {};
  try {
    const json = JSON.stringify(ctx.raw.message || {});
    if (json.length > (o.maxPayload ?? 150000)) return 'payload terlalu besar';
  } catch { return 'payload tidak valid'; }
  const rootTypes = Object.keys(ctx.raw.message || {});
  const block = o.blockTypes || [];
  const bad = [ctx.type, ...rootTypes].find((t) => block.includes(t));
  if (bad) return `tipe pesan ${bad}`;
  if ((ctx.mentions?.length || 0) > (o.maxMentions ?? 300)) return 'mention berlebihan';
  const marks = (ctx.body.match(INVISIBLE) || []).length;
  if (marks > (o.maxInvisible ?? 150)) return 'karakter unicode berlebihan';
  return null;
}

async function punish(sock, ctx, msgKey, action, vars = {}) {
  const text = fill(msgs()[msgKey], { user: ctx.pushName || 'kamu', ...vars });
  const quietBlock = action === 'block' && msgKey === 'antiBug'; // pengirim bug diblok tanpa dibalas
  if ((action === 'warn' || action === 'block') && !quietBlock) {
    if (text && !onCooldown(`${msgKey}:${ctx.sender}`, 60000)) await sock.sendText(ctx.chat, text, ctx.raw).catch(() => {});
  }
  if (action === 'block' && !ctx.isGroup) {
    await sock.updateBlockStatus(ctx.chat, 'block').catch(() => {});
    log.sec(`Diblokir: ${ctx.number || ctx.sender} (${msgKey})`);
  }
}

export const security = {
  /** Cek pesan masuk. Return true = pesan diblokir/abaikan. */
  async inbound(sock, ctx) {
    if (ctx.isOwner) return false;

    if (isOn(sec().antibug)) {
      const reason = detectBug(ctx);
      if (reason) {
        log.sec(`AntiBug: ${ctx.number || ctx.sender} → ${reason}`);
        await punish(sock, ctx, 'antiBug', opt().antibug?.action || 'ignore');
        return true;
      }
    }
    if (isOn(sec().antichatov) && ctx.body.length > (opt().antichatov?.maxLength ?? 3000)) {
      log.sec(`AntiChatOv: ${ctx.number || ctx.sender} (${ctx.body.length} karakter)`);
      await punish(sock, ctx, 'antiChatOv', opt().antichatov?.action || 'ignore');
      return true;
    }
    if (isOn(sec().antichatpv) && !ctx.isGroup) {
      await punish(sock, ctx, 'antiChatPv', opt().antichatpv?.action || 'ignore');
      return true;
    }
    return false;
  },

  /** Anti spam command. Return true = diabaikan. */
  spam: (() => {
    const map = new Map();
    setInterval(() => { const n = Date.now(); for (const [k, v] of map) if (v.mutedUntil < n && !v.hits.length) map.delete(k); }, 60000).unref();
    return async (sock, ctx) => {
      if (!isOn(sec().antispam) || ctx.isOwner) return false;
      const o = opt().antispam || {};
      const now = Date.now();
      const e = map.get(ctx.sender) || { hits: [], mutedUntil: 0 };
      map.set(ctx.sender, e);
      if (e.mutedUntil > now) return true;
      e.hits = e.hits.filter((t) => now - t < (o.perSeconds ?? 10) * 1000);
      e.hits.push(now);
      if (e.hits.length > (o.maxCommands ?? 5)) {
        e.mutedUntil = now + (o.muteSeconds ?? 30) * 1000;
        e.hits = [];
        log.sec(`AntiSpam: ${ctx.number || ctx.sender}`);
        await sock.sendText(ctx.chat, fill(msgs().spam, { user: ctx.pushName || 'kamu', sec: o.muteSeconds ?? 30 }), ctx.raw).catch(() => {});
        return true;
      }
      return false;
    };
  })(),

  /** Anti call */
  async call(sock, calls) {
    if (!isOn(sec().anticall)) return;
    for (const c of calls) {
      if (c.status !== 'offer') continue;
      try {
        await sock.rejectCall(c.id, c.from);
        log.sec(`AntiCall: panggilan dari ${c.from} ditolak`);
        if (!onCooldown(`call:${c.from}`, 60000)) await sock.sendText(c.from, msgs().antiCall).catch(() => {});
        if (opt().anticall?.block) await sock.updateBlockStatus(c.from, 'block').catch(() => {});
      } catch (e) { log.warn(`AntiCall gagal: ${e.message}`); }
    }
  }
};
