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

/** Tentukan user target dari mention / reply / nomor yang diketik */
import { digits } from './util.js';

export async function getTarget(ctx) {
  let jid = ctx.mentions?.[0] || ctx.quoted?.sender || null;
  let number = '';

  if (!jid) {
    const typed = ctx.args.map((a) => a.replace(/[^\d]/g, '')).find((a) => a.length >= 8 && a.length <= 16);
    if (!typed) return null;
    number = typed;
    jid = `${typed}@s.whatsapp.net`;
  } else if (jid.endsWith('@s.whatsapp.net')) {
    number = digits(jid);
  } else if (jid.endsWith('@lid')) {
    try {
      const r = await ctx.sock.signalRepository?.lidMapping?.getPNForLID?.(jid);
      if (r) number = digits(r);
    } catch {}
  }
  return { jid, number, key: number || jid };
}

/** Teks tanpa token mention/nomor — sisa argumen setelah target */
export const textAfterTarget = (ctx) => ctx.args.filter((a) => !/^@?\+?\d{8,16}$/.test(a.replace(/[\s-]/g, ''))).join(' ');
