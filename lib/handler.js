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

import * as baileys from 'baileys';
import setting from '../setting.js';
import db from './db.js';
import log from './log.js';
import { registry } from './plugins.js';
import { serialize } from './message.js';
import { security } from './security.js';
import { btn } from './buttons.js';
import { fill, closest, isOn } from './util.js';
import { getMode, isBotOn, getAfk, inList } from './state.js';

const { jidNormalizedUser } = baileys;

const msgTpl = (key) => setting.messages?.[key] ?? '';
export const currentMode = getMode;
const afkSeen = new Map();

// ───────── Metadata grup (cache 60 detik) ─────────
const metaCache = new Map();
async function groupMeta(sock, jid) {
  const c = metaCache.get(jid);
  if (c && Date.now() - c.t < 60000) return c.meta;
  const meta = await sock.groupMetadata(jid);
  metaCache.set(jid, { t: Date.now(), meta });
  return meta;
}
async function adminStatus(sock, ctx) {
  const meta = await groupMeta(sock, ctx.chat).catch(() => null);
  if (!meta) return { isAdmin: false, isBotAdmin: false };
  const norm = (arr) => arr.filter(Boolean).map((j) => jidNormalizedUser(j));
  const me = norm([ctx.sender, ctx.senderPn]);
  const bot = norm([sock.user?.id, sock.user?.lid]);
  const admins = meta.participants.filter((p) => p.admin);
  const has = (ids) => admins.some((p) => norm([p.id, p.phoneNumber, p.lid, p.jid]).some((x) => ids.includes(x)));
  return { isAdmin: has(me), isBotAdmin: has(bot) };
}

// ───────── Bind helper ke ctx ─────────
function bind(sock, ctx) {
  const vars = (extra = {}) => ({
    prefix: ctx.prefix || setting.prefix[0], cmd: ctx.command || '', user: ctx.pushName || 'kamu',
    name: setting.botName, owner: setting.ownerName, ...extra
  });
  ctx.sock = sock;
  ctx.msg = (key, extra) => fill(msgTpl(key), vars(extra));
  ctx.reply = (text, opts) => sock.sendText(ctx.chat, text, ctx.raw, opts);
  ctx.fail = (key, extra) => {
    let t = ctx.msg(key, extra);
    if (t && ctx.isOwner && extra?.err) t += `\n\n🛠 _debug (hanya owner): ${String(extra.err).slice(0, 300)}_`;
    return t ? ctx.reply(t) : undefined;
  };
  ctx.react = (emoji) => sock.sendMessage(ctx.chat, { react: { text: emoji, key: ctx.raw.key } }).catch(() => {});
  ctx.sendBanner = (name, caption, opts) => sock.sendBanner(ctx.chat, name, caption, ctx.raw, opts);
  ctx.sendInteractive = (opts) => sock.sendInteractive(ctx.chat, opts, ctx.raw);
  ctx.sendFile = (kind, buffer, opts) => sock.sendFile(ctx.chat, kind, buffer, opts, ctx.raw);
  ctx.groupMeta = () => groupMeta(sock, ctx.chat);
  return ctx;
}

// ───────── Typo suggestion ─────────
async function suggestTypo(sock, ctx, command, args) {
  const names = [];
  for (const p of registry.plugins) {
    if (p.hidden || typeof p.run !== 'function') continue;
    if (p.mainOnly && !ctx.isMain) continue;
    if (p.owner && !ctx.isOwner) continue;
    names.push(p.name, ...p.aliases);
  }
  const hit = closest(command, names);
  if (!hit) return;
  const full = `${ctx.prefix}${hit}${args ? ' ' + args : ''}`;
  await sock.sendInteractive(ctx.chat, {
    banner: 'menu',
    body: `${ctx.msg('typo')}\n\n*${ctx.prefix}${hit}*`,
    buttons: [btn.reply(`${ctx.prefix}${hit}`, full)]
  }, ctx.raw).catch(() => {});
}

// ───────── Pesan masuk ─────────
async function processMessage(sock, raw) {
  if (!raw.message) return;
  const jid = raw.key.remoteJid;
  if (!jid || jid === 'status@broadcast' || jid.endsWith('@newsletter') || jid.endsWith('@broadcast')) return;

  const ctx = await serialize(sock, raw);
  if (!ctx || ['protocolMessage', 'senderKeyDistributionMessage', 'reactionMessage'].includes(ctx.type)) return;

  const prefix = (setting.prefix || ['.']).find((p) => ctx.body.startsWith(p));

  // pesan dari nomor bot sendiri hanya dianggap command kalau diawali prefix
  if (ctx.fromMe && !(setting.connection?.allowSelfCommand && prefix)) return;

  bind(sock, ctx);
  ctx.prefix = prefix || setting.prefix[0];

  if (!ctx.isOwner) {
    if (!isBotOn()) return;                                              // .off
    if (inList('banned', ctx.number, ctx.sender)) return;                // .ban
  }

  if (await security.inbound(sock, ctx)) return;
  if (ctx.isGroup && !ctx.isOwner && !ctx.fromMe && isOn(setting.security.antibot)) {
    const pre = setting.securityOptions?.antibot?.prefixes || [];
    if (pre.some((x) => String(ctx.id).startsWith(x))) {
      const st = await adminStatus(sock, ctx);
      log.sec(`AntiBot: ${ctx.number || ctx.sender} di ${ctx.chat}`);
      if (st.isBotAdmin) await sock.groupParticipantsUpdate(ctx.chat, [ctx.sender], 'remove').catch(() => {});
      return;
    }
  }

  // pesan biasa (bukan command) → hook plugin.before
  if (!prefix) {
    for (const p of registry.hooks) {
      try { if (await p.before(ctx)) break; } catch (e) { log.error(`before() ${p.name}: ${e.message}`); }
    }
    return;
  }

  const m = ctx.body.slice(prefix.length).match(/^\s*([a-zA-Z0-9_-]+)([\s\S]*)$/);
  if (!m) return;
  const command = m[1].toLowerCase();
  const text = m[2].trim();
  ctx.command = command;
  ctx.text = text;
  ctx.args = text ? text.split(/\s+/) : [];

  // mode bot + AFK (owner selalu lolos)
  if (!ctx.isOwner) {
    const mode = getMode();
    const blocked =
      mode === 'self' ||
      (mode === 'privat' && !ctx.isAdminBot) ||
      (mode === 'gruponly' && !ctx.isGroup) ||
      (mode === 'pvonly' && ctx.isGroup);
    if (blocked) {
      const t = ctx.msg('modeBlocked');
      if (t) await ctx.reply(t);
      return;
    }
    const afk = getAfk();
    if (afk && registry.commands.has(command)) {
      if (Date.now() - (afkSeen.get(ctx.chat) || 0) > 60000) {
        afkSeen.set(ctx.chat, Date.now());
        await ctx.fail('botAfk', { reason: afk.reason ? ` karena ${afk.reason}` : '', since: new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: setting.timezone }).format(new Date(afk.since)) });
      }
      return;
    }
  }

  if (await security.spam(sock, ctx)) return;

  const plugin = registry.commands.get(command);
  if (!plugin) {
    return suggestTypo(sock, ctx, command, text);
  }

  // ───── izin ─────
  if (plugin.mainOnly && !ctx.isMain) return ctx.fail('mainOnly');
  if (plugin.owner && !ctx.isOwner) return ctx.fail('ownerOnly');
  if (plugin.group && !ctx.isGroup) return ctx.fail('groupOnly');
  if (plugin.private && ctx.isGroup) return ctx.fail('privateOnly');
  if ((plugin.admin || plugin.botAdmin) && ctx.isGroup) {
    const st = await adminStatus(sock, ctx);
    if (plugin.admin && !st.isAdmin && !ctx.isOwner) return ctx.fail('adminOnly');
    if (plugin.botAdmin && !st.isBotAdmin) return ctx.fail('botAdminOnly');
  }

  // ───── loading → jalankan → hasil ─────
  const L = setting.loading || {};
  const useLoading = L.enabled && plugin.loading !== false;
  const useReact = useLoading && ['react', 'both'].includes(L.mode);
  const useText = useLoading && ['text', 'both'].includes(L.mode);

  db.hit(ctx.number || ctx.sender, ctx.pushName);
  log.cmd(`${ctx.isGroup ? 'GRUP' : 'PC'} ${ctx.number || ctx.sender} → ${prefix}${command}${text ? ' ' + text.slice(0, 60) : ''}`);

  sock.sendPresenceUpdate('composing', ctx.chat).catch(() => {});
  if (useReact) ctx.react(L.emoji || '⏳');
  let loadKey = null;
  if (useText) { const sent = await ctx.reply(L.text).catch(() => null); loadKey = sent?.key; }

  let ok = true;
  try {
    await plugin.run(ctx);
  } catch (e) {
    ok = false;
    log.error(`${prefix}${command}: ${e.stack || e.message}`);
    await ctx.fail('cmdError', { err: e.message });
  }
  if (useReact) ctx.react(ok ? (L.doneEmoji || '✅') : (L.failEmoji || '❌'));
  if (loadKey) sock.sendMessage(ctx.chat, { text: ok ? L.doneText : '❌', edit: loadKey }).catch(() => {});
  sock.sendPresenceUpdate('paused', ctx.chat).catch(() => {});
}

export async function handleUpsert(sock, upsert) {
  if (upsert.type !== 'notify') return;
  for (const raw of upsert.messages) {
    try { await processMessage(sock, raw); }
    catch (e) { log.error(`handler: ${e.stack || e.message}`); }
  }
}

// ───────── Welcome / Leave ─────────
export async function handleGroupParticipants(sock, ev) {
  const W = setting.welcome;
  if (!W?.enabled || !['add', 'remove'].includes(ev.action)) return;
  try {
    const meta = await groupMeta(sock, ev.id).catch(() => null);
    const group = meta?.subject || 'grup ini';
    for (const p of ev.participants) {
      const id = typeof p === 'string' ? p : (p.phoneNumber || p.id);
      const mention = typeof p === 'string' ? p : (p.id || p.phoneNumber);
      if (jidNormalizedUser(id) === jidNormalizedUser(sock.user?.id || '')) continue;
      const number = String(id).split('@')[0].split(':')[0];
      const welcome = ev.action === 'add';
      const text = fill(welcome ? W.welcome : W.leave, { user: number, group, prefix: setting.prefix[0] });
      await sock.sendBanner(ev.id, welcome ? 'welcome' : 'leave', text, null, { mentions: [mention] });
    }
  } catch (e) { log.warn(`welcome/leave: ${e.message}`); }
}
