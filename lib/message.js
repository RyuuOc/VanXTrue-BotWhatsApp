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
import { digits } from './util.js';
import { ownerNumbers, adminNumbers } from './state.js';

const { jidNormalizedUser, normalizeMessageContent, getContentType } = baileys;

export function extractBody(content) {
  if (!content) return '';
  const type = getContentType(content);
  const m = content[type];
  switch (type) {
    case 'conversation': return content.conversation || '';
    case 'extendedTextMessage': return m.text || '';
    case 'imageMessage':
    case 'videoMessage':
    case 'documentMessage': return m.caption || '';
    case 'buttonsResponseMessage': return m.selectedButtonId || '';
    case 'listResponseMessage': return m.singleSelectReply?.selectedRowId || '';
    case 'templateButtonReplyMessage': return m.selectedId || '';
    case 'interactiveResponseMessage': {
      const p = m.nativeFlowResponseMessage?.paramsJson;
      if (p) {
        try { const j = JSON.parse(p); return j.id ?? j.selectedId ?? j.title ?? ''; } catch {}
      }
      return m.body?.text || '';
    }
    default: return '';
  }
}


/** Ubah pesan mentah Baileys jadi objek ctx yang enak dipakai */
export async function serialize(sock, raw) {
  const key = raw.key;
  const chat = key?.remoteJid;
  if (!chat) return null;
  const content = normalizeMessageContent(raw.message);
  if (!content) return null;

  const type = getContentType(content);
  const msg = content[type];
  const isGroup = chat.endsWith('@g.us');
  const fromMe = !!key.fromMe;
  const botJid = jidNormalizedUser(sock.user?.id || '');

  const sender = fromMe ? botJid : (isGroup ? (key.participant || raw.participant) : chat);
  const alt = isGroup ? key.participantAlt : key.remoteJidAlt;

  // Cari nomor asli (PN) — di Baileys v7 pengirim bisa berupa LID
  let pn = null;
  if (fromMe) pn = botJid;
  else if (sender?.endsWith('@s.whatsapp.net')) pn = jidNormalizedUser(sender);
  else if (alt?.endsWith('@s.whatsapp.net')) pn = jidNormalizedUser(alt);
  else if (sender?.endsWith('@lid')) {
    try {
      const r = await sock.signalRepository?.lidMapping?.getPNForLID?.(sender);
      if (r) pn = jidNormalizedUser(String(r).includes('@') ? r : `${r}@s.whatsapp.net`);
    } catch {}
  }
  const number = pn ? digits(pn) : '';

  const ci = msg && typeof msg === 'object' ? msg.contextInfo : undefined;
  let quoted = null;
  if (ci?.quotedMessage) {
    const qc = normalizeMessageContent(ci.quotedMessage);
    quoted = {
      key: { remoteJid: chat, fromMe: false, id: ci.stanzaId, participant: ci.participant },
      message: ci.quotedMessage,
      type: getContentType(qc),
      text: extractBody(qc),
      sender: ci.participant
    };
  }

  return {
    raw, key, id: key.id, chat, isGroup, fromMe,
    sender, senderPn: pn, number, lidOnly: !pn,
    pushName: raw.pushName || '',
    type, body: extractBody(content) || '',
    contextInfo: ci, quoted,
    mentions: ci?.mentionedJid || [],
    botJid,
    isMain: !!sock.vanxtrue?.isMain,
    isOwner: fromMe || (!!number && ownerNumbers().includes(number)),
    isAdminBot: !!number && adminNumbers().includes(number)
  };
}
