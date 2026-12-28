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

const theme = () => setting.ui?.theme || {};

/** teks tebal unicode: VanXtrue */
export function fancy(str) {
  return [...String(str)].map((ch) => {
    const c = ch.codePointAt(0);
    if (c >= 65 && c <= 90) return String.fromCodePoint(0x1d5d4 + c - 65);
    if (c >= 97 && c <= 122) return String.fromCodePoint(0x1d5ee + c - 97);
    if (c >= 48 && c <= 57) return String.fromCodePoint(0x1d7ec + c - 48);
    return ch;
  }).join('');
}

/** Header besar: ╭━━⟪ ✦ VANXTRUE ✦ ⟫━━ */
export function header(text) {
  const t = theme();
  return `╭━━━⟪ ${t.bullet} ${fancy(text.toUpperCase())} ${t.bullet} ⟫━━━`;
}

/** Tabel key-value */
export function card(title, rows, footer) {
  const t = theme();
  const lines = [`${t.top}${t.dash}${t.dash}「 ${fancy(title.toUpperCase())} 」`];
  for (const [k, v] of rows) lines.push(`${t.side} ${t.bullet} ${k} ➜ ${v}`);
  lines.push(`${t.bottom}${t.dash.repeat(14)}${footer ? ' ' + footer : ''}`);
  return lines.join('\n');
}

/** Daftar command */
export function list(title, items, footer) {
  const t = theme();
  const lines = [`${t.top}${t.dash}${t.dash}「 ${fancy(title)} 」`];
  for (const i of items) lines.push(`${t.side} ${t.item} ${i}`);
  lines.push(`${t.bottom}${t.dash.repeat(14)}${footer ? ' ' + footer : ''}`);
  return lines.join('\n');
}

export default { fancy, header, card, list };
