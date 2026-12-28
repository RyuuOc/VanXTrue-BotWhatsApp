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
import readline from 'readline';
import pino from 'pino';
import qrcode from 'qrcode-terminal';
import * as baileys from 'baileys';
import setting from '../setting.js';
import log, { color } from './log.js';
import { attachSender } from './sender.js';
import { handleUpsert, handleGroupParticipants } from './handler.js';
import { security } from './security.js';
import { resolveRoot } from './paths.js';
import { sleep } from './util.js';
import { autoFollow } from './channel.js';

const makeWASocket = baileys.default?.default ?? baileys.default ?? baileys.makeWASocket;
const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } = baileys;

// Kode pairing custom (8 karakter). Sengaja TIDAK ditaruh di setting.js.
const PAIRING_CODE = 'VANXTRUE';

const silent = pino({ level: 'silent' });
const ask = (q) => new Promise((res) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question(q, (a) => { rl.close(); res(a.trim()); });
});

/**
 * Jalankan satu bot (utama atau jadibot).
 * Return handle: { id, sock, stop(), isOpen }
 */
export function startBot({ id, sessionDir, isMain = false, pairingNumber, onCode, onOpen, onClose, onLoggedOut }) {
  const dir = resolveRoot(sessionDir);
  let stopped = false;
  let sock = null;
  let open = false;
  const handle = { id, get sock() { return sock; }, get isOpen() { return open; }, stop };

  function stop({ logout = false, wipe = false } = {}) {
    stopped = true;
    try { if (logout) sock?.logout().catch(() => {}); else sock?.end(undefined); } catch {}
    open = false;
    if (wipe) fs.rmSync(dir, { recursive: true, force: true });
  }

  async function connect() {
    if (stopped) return;
    const { state, saveCreds } = await useMultiFileAuthState(dir);
    const { version } = await fetchLatestBaileysVersion().catch(() => ({}));

    let number = pairingNumber ? String(pairingNumber).replace(/\D/g, '') : '';
    const needPair = !state.creds.registered && (!isMain || setting.connection.method === 'pairing');
    if (isMain && !state.creds.registered && setting.connection.method === 'pairing' && !number) {
      number = (setting.connection.number || '').replace(/\D/g, '')
        || (await ask(color.cyan('\n[?] Masukkan nomor WhatsApp bot (contoh 6285xxxxxxxxx): '))).replace(/\D/g, '');
    }

    sock = makeWASocket({
      ...(version ? { version } : {}),
      logger: silent,
      auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, silent) },
      browser: setting.connection.browser,
      markOnlineOnConnect: false,
      syncFullHistory: false,
      generateHighQualityLinkPreview: false,
      getMessage: async () => undefined
    });
    sock.vanxtrue = { id, isMain };
    attachSender(sock);

    const wantPair = needPair && !!number && !state.creds.registered;
    let codeAsked = false;

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (u) => {
      const { connection, lastDisconnect, qr } = u;

      if (qr) {
        if (wantPair) {
          if (codeAsked) return;
          codeAsked = true;
          try {
            await sleep(500);
            let raw;
            try { raw = await sock.requestPairingCode(number, PAIRING_CODE); }
            catch (e) { log.warn(`Kode custom ditolak (${e.message}), pakai kode acak.`); raw = await sock.requestPairingCode(number); }
            const code = String(raw).match(/.{1,4}/g)?.join('-') || raw;
            if (isMain) {
              log.ok(`Kode pairing: ${color.bold(color.green(code))}`);
              log.info('WhatsApp › Perangkat tertaut › Tautkan dengan nomor telepon › masukkan kode di atas');
            }
            await onCode?.(code);
          } catch (e) { log.error(`Gagal meminta kode pairing: ${e.message}`); onCode?.(null, e); }
        } else if (isMain) {
          log.info('Scan QR berikut dengan WhatsApp › Perangkat tertaut:');
          qrcode.generate(qr, { small: true });
        }
      }

      if (connection === 'open') {
        open = true;
        log.ok(`${isMain ? 'Bot utama' : `JadiBot ${id}`} terhubung sebagai ${sock.user?.id?.split(':')[0]}`);
        autoFollow(sock, sessionDir).catch(() => {});
        onOpen?.(sock);
      }

      if (connection === 'close') {
        open = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        if (stopped) return;
        if (code === DisconnectReason.loggedOut) {
          log.warn(`${isMain ? 'Bot utama' : `JadiBot ${id}`} logout dari perangkat.`);
          stopped = true;
          if (isMain) { fs.rmSync(dir, { recursive: true, force: true }); log.warn('Sesi dihapus. Jalankan ulang bot untuk menautkan lagi.'); }
          onLoggedOut?.('logout');
          return;
        }
        if (code === DisconnectReason.connectionReplaced) {
          log.warn('Sesi dipakai di perangkat lain (connection replaced). Bot dihentikan.');
          stopped = true; onLoggedOut?.('replaced'); return;
        }
        if (!isMain && !sock.authState.creds.registered) { stopped = true; onLoggedOut?.('timeout'); return; }
        const delay = code === DisconnectReason.restartRequired ? 0 : 3000;
        if (code !== DisconnectReason.restartRequired) log.warn(`Koneksi terputus (${code ?? '?'}), menyambung ulang...`);
        onClose?.(code);
        try { sock.ev.removeAllListeners(); sock.end(undefined); } catch {}
        setTimeout(() => connect().catch((e) => log.error(`reconnect: ${e.message}`)), delay);
      }
    });

    sock.ev.on('messages.upsert', (up) => handleUpsert(sock, up));
    sock.ev.on('call', (calls) => security.call(sock, calls));
    sock.ev.on('group-participants.update', (ev) => handleGroupParticipants(sock, ev));
  }

  connect().catch((e) => log.error(`Gagal memulai ${id}: ${e.stack || e.message}`));
  return handle;
}
