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
import * as baileys from 'baileys';
import setting from '../setting.js';
import log from './log.js';
import { resolveRoot } from './paths.js';
import { getChannelJid } from './channel.js';

const { generateWAMessageFromContent, prepareWAMessageMedia, proto } = baileys;

// ───────── ASSET / BANNER ─────────
const assetCache = new Map();
export function getAsset(name) {
  const rel = setting.banner?.[name] || `./assets/${name}.jpg`;
  const file = resolveRoot(rel);
  try {
    const st = fs.statSync(file);
    const c = assetCache.get(file);
    if (c && c.m === st.mtimeMs) return c.buf;
    const buf = fs.readFileSync(file);
    assetCache.set(file, { m: st.mtimeMs, buf });
    return buf;
  } catch { return null; }
}

/** Gaya "Forwarded dari Saluran" */
export function channelContext(extra = {}) {
  const ch = setting.channel;
  return {
    isForwarded: true,
    forwardingScore: 256,
    forwardedNewsletterMessageInfo: {
      newsletterJid: getChannelJid(),
      newsletterName: ch.name,
      serverMessageId: ch.serverMessageId ?? 100
    },
    ...extra
  };
}

// Thumbnail kartu (externalAdReply) dikirim INLINE di dalam pesan. Banner besar (puluhan KB) bikin pesan teks
// gagal terkirim ke member lain (centang satu). Jadi selalu diperkecil jadi ±300px / belasan KB.
const thumbCache = new WeakMap();
async function makeThumb(buf) {
  if (buf.length <= 15 * 1024) return buf;
  try {
    const sharp = (await import('sharp')).default;
    return await sharp(buf).resize({ width: 300, height: 300, fit: 'inside' }).jpeg({ quality: 55 }).toBuffer();
  } catch {}
  try {
    const { createCanvas, loadImage } = await import('@napi-rs/canvas');
    const img = await loadImage(buf);
    const w = 300, h = Math.max(1, Math.round((img.height * w) / img.width));
    const c = createCanvas(w, h);
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return await c.encode('jpeg', 55);
  } catch {}
  return null;   // lebih baik tanpa thumbnail daripada pesan tidak terkirim
}
function getThumb(name) {
  const full = getAsset(name || 'menu');
  if (!full) return Promise.resolve(null);
  if (!thumbCache.has(full)) thumbCache.set(full, makeThumb(full));
  return thumbCache.get(full);
}

async function adReply(thumbName) {
  if (!setting.ui?.adReply) return undefined;
  const thumbnail = await getThumb(thumbName);
  return {
    title: setting.ui.adTitle || setting.botName,
    body: setting.ui.adBody || setting.channel.name,
    mediaType: 1,
    renderLargerThumbnail: false,
    showAdAttribution: false,
    sourceUrl: setting.channel.link,
    ...(thumbnail ? { thumbnail } : {})
  };
}

const biz = (jid) => {
  const nodes = [{
    tag: 'biz', attrs: {},
    content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }]
  }];
  if (!jid.endsWith('@g.us')) nodes.push({ tag: 'bot', attrs: { biz_bot: '1' } });
  return nodes;
};

const cleanButton = (b) => ({ name: b.name, buttonParamsJson: b.buttonParamsJson });
const fallbackText = (buttons) => buttons.map((b) => `• ${b._label}${b.name === 'single_select' ? '\n' + b._cmd.split('\n').map((l) => '   ' + l).join('\n') : ` → ${b._cmd}`}`).join('\n');

export function attachSender(sock) {
  /** Teks dengan gaya forwarded saluran + kartu kecil */
  sock.sendText = async (jid, text, quoted, opts = {}) => {
    const ad = await adReply(opts.thumb);
    return sock.sendMessage(jid, {
      text,
      mentions: opts.mentions,
      contextInfo: channelContext({ ...(ad ? { externalAdReply: ad } : {}) })
    }, quoted ? { quoted } : undefined);
  };

  /** Gambar banner + caption */
  sock.sendBanner = async (jid, name, caption, quoted, opts = {}) => {
    const image = opts.image || getAsset(name);
    if (!image) return sock.sendText(jid, caption, quoted, opts);
    return sock.sendMessage(jid, { image, caption, mentions: opts.mentions, contextInfo: channelContext() }, quoted ? { quoted } : undefined);
  };

  /** Pesan interaktif: banner + teks + tombol (native flow). Fallback ke banner+teks bila gagal. */
  sock.sendInteractive = async (jid, { banner, image, body, footer, buttons = [], mentions }, quoted) => {
    try {
      const img = image || (banner ? getAsset(banner) : null);
      const header = img
        ? { hasMediaAttachment: true, ...(await prepareWAMessageMedia({ image: img }, { upload: sock.waUploadToServer })) }
        : { hasMediaAttachment: false };
      const content = {
        viewOnceMessage: {
          message: {
            messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            interactiveMessage: proto.Message.InteractiveMessage.create({
              header: proto.Message.InteractiveMessage.Header.create(header),
              body: proto.Message.InteractiveMessage.Body.create({ text: body }),
              footer: proto.Message.InteractiveMessage.Footer.create({ text: footer || setting.channel.name }),
              nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({ buttons: buttons.map(cleanButton), messageParamsJson: '' }),
              contextInfo: channelContext({ mentionedJid: mentions })
            })
          }
        }
      };
      const msg = generateWAMessageFromContent(jid, content, { quoted, userJid: sock.user.id });
      await sock.relayMessage(jid, msg.message, { messageId: msg.key.id, additionalNodes: biz(jid) });
      return msg;
    } catch (e) {
      log.warn(`Pesan interaktif gagal, pakai fallback: ${e.message}`);
      const text = `${body}\n\n${fallbackText(buttons)}`;
      return sock.sendBanner(jid, banner, text, quoted, { image, mentions });
    }
  };

  /** Kirim file (video/audio/image/document) dengan gaya forwarded */
  sock.sendFile = (jid, kind, buffer, opts = {}, quoted) => {
    const content = { [kind]: buffer, contextInfo: channelContext() };
    if (opts.caption) content.caption = opts.caption;
    if (opts.mimetype) content.mimetype = opts.mimetype;
    if (opts.fileName) content.fileName = opts.fileName;
    if (kind === 'audio') content.ptt = !!opts.ptt;
    return sock.sendMessage(jid, content, quoted ? { quoted } : undefined);
  };

  return sock;
}
