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

import fs from 'fs';
import os from 'os';
import setting from '../setting.js';
import db from './db.js';
import ui from './ui.js';
import { btn } from './buttons.js';
import { registry } from './plugins.js';
import { resolveRoot } from './paths.js';
import { formatUptime, greeting, nowString } from './util.js';
import { currentMode } from './handler.js';
import { platformLabel } from './env.js';
import { channelContext } from './sender.js';

/** Kelompokkan command per kategori (sesuai hak akses pengguna) */
export function getCategories(ctx) {
  const map = new Map();
  for (const p of registry.plugins) {
    if (p.hidden || typeof p.run !== 'function') continue;
    if (p.mainOnly && !ctx.isMain) continue;          // jadibot tidak tampil di bot selain bot utama
    if (p.owner && !ctx.isOwner) continue;
    if (!map.has(p.category)) map.set(p.category, []);
    map.get(p.category).push(p);
  }
  const order = Object.keys(setting.categories);
  const sorted = [...map.entries()].sort(([a], [b]) => {
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
  for (const [, arr] of sorted) arr.sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
  return sorted;
}

const meta = (cat) => setting.categories[cat] || { label: cat[0].toUpperCase() + cat.slice(1), emoji: '📁', banner: 'menu' };
const line = (p, prefix) => `${prefix}${p.name}${p.usage ? ' ' + p.usage : ''}`;

/** Tombol bawah: Pilih Menu (popup) · Profil · JadiBot (hanya bot utama) */
export function menuButtons(ctx) {
  const p = ctx.prefix;
  const cats = getCategories(ctx);
  const sections = [
    { title: 'Menu Utama', rows: [{ title: '📖 Semua Menu', description: 'Daftar seluruh command', id: `${p}allmenu` }] },
    {
      title: 'Kategori',
      rows: cats.map(([c, arr]) => ({ title: `${meta(c).emoji} ${meta(c).label}`, description: `${arr.length} command`, id: `${p}menu ${c}` }))
    }
  ];
  const buttons = [btn.list('Pilih Menu🥞', sections), btn.reply('Profil🥝', `${p}profil`)];
  if (ctx.isMain && setting.jadibot?.enabled) buttons.push(btn.reply('JadiBot🖥', `${p}jadibot`));
  return buttons;
}

function infoBlock(ctx) {
  const total = registry.plugins.filter((x) => typeof x.run === 'function' && !x.hidden).length;
  return [
    ui.card('Info Bot', [
      ['Nama', setting.botName],
      ['Owner', setting.ownerName],
      ['Versi', setting.version],
      ['Prefix', `[ ${setting.prefix.join(' ')} ]`],
      ['Mode', currentMode()],
      ['Bot', ctx.isMain ? 'Bot Utama' : 'JadiBot'],
      ['Uptime', formatUptime(process.uptime())],
      ['RAM', `${Math.round(process.memoryUsage().rss / 1048576)} MB / ${Math.round(os.totalmem() / 1048576)} MB`],
      ['Platform', `${platformLabel} · Node ${process.versions.node}`],
      ['Command', `${total} fitur`]
    ]),
    '',
    ui.card('User', [
      ['Nama', ctx.pushName || '-'],
      ['Status', ctx.isOwner ? '👑 Owner' : '👤 User'],
      ['Waktu', nowString(setting.timezone)]
    ])
  ].join('\n');
}

export async function sendMusic(ctx) {
  const m = setting.music;
  if (!m?.enabled) return;
  const file = resolveRoot(m.file);
  if (!fs.existsSync(file)) return;
  await ctx.sock.sendMessage(ctx.chat, {
    audio: fs.readFileSync(file), mimetype: 'audio/mpeg', ptt: false,
    contextInfo: channelContext()
  }, { quoted: ctx.raw }).catch(() => {});
}

export async function sendMainMenu(ctx) {
  const cats = getCategories(ctx);
  const body = [
    ui.header(setting.botName),
    `│ ${greeting(setting.timezone)}, *${ctx.pushName || 'kak'}*!`,
    `│ Aku *${setting.botName}*, asisten WhatsApp buatan *${setting.ownerName}*.`,
    '╰━━━━━━━━━━━━━━━━',
    '',
    infoBlock(ctx),
    '',
    ui.list('Kategori', cats.map(([c, arr]) => `${meta(c).emoji} ${meta(c).label} (${arr.length})`)),
    '',
    `_Tekan tombol *Pilih Menu🥞* di bawah atau ketik ${ctx.prefix}allmenu_`
  ].join('\n');
  await ctx.sendInteractive({ banner: 'menu', body, footer: `${setting.botName} • ${setting.ownerName}`, buttons: menuButtons(ctx) });
  await sendMusic(ctx);
}

export async function sendAllMenu(ctx) {
  const blocks = getCategories(ctx).map(([c, arr]) => ui.list(`${meta(c).emoji} ${meta(c).label}`, arr.map((p) => line(p, ctx.prefix))));
  const body = [ui.header('All Menu'), `│ ${greeting(setting.timezone)}, *${ctx.pushName || 'kak'}*!`, '╰━━━━━━━━━━━━━━━━', '', ...blocks.flatMap((b) => [b, ''])].join('\n').trim();
  await ctx.sendInteractive({ banner: 'allmenu', body, footer: `${setting.botName} v${setting.version}`, buttons: menuButtons(ctx) });
  await sendMusic(ctx);
}

export async function sendCategoryMenu(ctx, cat) {
  const found = getCategories(ctx).find(([c]) => c === cat.toLowerCase());
  if (!found) return false;
  const [c, arr] = found;
  const body = [
    ui.header(meta(c).label),
    '╰━━━━━━━━━━━━━━━━',
    '',
    ui.list(`${meta(c).emoji} ${meta(c).label}`, arr.map((p) => `${line(p, ctx.prefix)}${p.desc ? `\n│    ↳ _${p.desc}_` : ''}`)),
    '',
    `_${arr.length} command • ketik ${ctx.prefix}menu untuk kembali_`
  ].join('\n');
  await ctx.sendInteractive({ banner: meta(c).banner, body, footer: setting.botName, buttons: menuButtons(ctx) });
  return true;
}
