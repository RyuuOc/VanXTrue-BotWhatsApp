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

/** Ambil media (gambar/video/audio/stiker/dokumen) dari pesan sendiri atau pesan yang di-reply */
import pino from 'pino';
import * as baileys from 'baileys';

const { downloadMediaMessage, normalizeMessageContent, getContentType } = baileys;
const KIND = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio', stickerMessage: 'sticker', documentMessage: 'document' };
const silent = pino({ level: 'silent' });

const num = (v) => (v == null ? 0 : typeof v === 'object' ? (typeof v.toNumber === 'function' ? v.toNumber() : Number(v.low) || 0) : Number(v) || 0);

function describe(message, key) {
  const content = normalizeMessageContent(message);
  const type = getContentType(content);
  const kind = KIND[type];
  if (!kind) return null;
  const m = content[type];
  return {
    kind, mimetype: m.mimetype || '', fileName: m.fileName || '', viewOnce: !!m.viewOnce,
    size: num(m.fileLength), seconds: num(m.seconds), gif: !!m.gifPlayback, wrapper: { key, message }
  };
}

/**
 * Cari media: pesan sendiri dulu, lalu pesan yang di-reply (preferQuoted: kebalikannya).
 * kinds = ['image', ...]
 */
export function findMedia(ctx, kinds = Object.values(KIND), { preferQuoted = false } = {}) {
  const own = ctx.raw?.message ? describe(ctx.raw.message, ctx.raw.key) : null;
  const q = ctx.quoted?.message ? describe(ctx.quoted.message, ctx.quoted.key) : null;
  const order = preferQuoted ? [q, own] : [own, q];
  return order.find((x) => x && kinds.includes(x.kind)) || null;
}

export async function downloadMedia(sock, found) {
  return downloadMediaMessage(found.wrapper, 'buffer', {}, { logger: silent, reuploadRequest: sock.updateMediaMessage });
}

/** Shortcut: cari + download. Return { buffer, kind, mimetype, ... } atau null */
export async function getMedia(ctx, kinds) {
  const found = findMedia(ctx, kinds);
  if (!found) return null;
  const buffer = await downloadMedia(ctx.sock, found);
  return { ...found, buffer };
}
