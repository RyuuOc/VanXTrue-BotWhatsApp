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
import setting from '../setting.js';
import log from './log.js';
import { startBot } from './connection.js';
import { resolveRoot } from './paths.js';

/** number -> { handle, startedAt } */
export const subBots = new Map();

const sessionPath = (number) => `${setting.jadibot.sessionDir}/${number}`;

/**
 * Mulai JadiBot untuk `number`.
 * Callback: onCode(code|null), onConnected(), onEnd(reason)
 */
export function startSubBot(number, { onCode, onConnected, onEnd } = {}) {
  const pairTimeout = (setting.jadibot.pairTimeoutSec || 180) * 1000;
  let timer = null;

  const handle = startBot({
    id: number,
    sessionDir: sessionPath(number),
    isMain: false,
    pairingNumber: number,
    onCode: (code, err) => onCode?.(code, err),
    onOpen: () => { clearTimeout(timer); onConnected?.(); },
    onLoggedOut: (reason) => {
      clearTimeout(timer);
      subBots.delete(number);
      fs.rmSync(resolveRoot(sessionPath(number)), { recursive: true, force: true });
      onEnd?.(reason);
    }
  });
  subBots.set(number, { handle, startedAt: Date.now() });

  // kode pairing tidak dipakai dalam batas waktu → batalkan
  timer = setTimeout(() => {
    const entry = subBots.get(number);
    if (entry && !entry.handle.isOpen) {
      stopSubBot(number);
      onEnd?.('timeout');
    }
  }, pairTimeout);
  timer.unref?.();
  return handle;
}

export function stopSubBot(number) {
  const entry = subBots.get(number);
  if (!entry) return false;
  entry.handle.stop({ logout: entry.handle.isOpen, wipe: true });
  subBots.delete(number);
  fs.rmSync(resolveRoot(sessionPath(number)), { recursive: true, force: true });
  return true;
}

/** Sambungkan kembali semua sesi jadibot yang tersimpan (dipanggil setelah bot utama online) */
export function restoreSubBots() {
  if (!setting.jadibot?.enabled) return;
  const base = resolveRoot(setting.jadibot.sessionDir);
  if (!fs.existsSync(base)) return;
  for (const n of fs.readdirSync(base)) {
    if (subBots.has(n) || !fs.existsSync(`${base}/${n}/creds.json`)) continue;
    try {
      const creds = JSON.parse(fs.readFileSync(`${base}/${n}/creds.json`, 'utf8'));
      if (!creds.registered) { fs.rmSync(`${base}/${n}`, { recursive: true, force: true }); continue; }
    } catch { continue; }
    log.info(`Memulihkan JadiBot ${n}`);
    const handle = startBot({
      id: n, sessionDir: sessionPath(n), isMain: false,
      onLoggedOut: () => { subBots.delete(n); fs.rmSync(`${base}/${n}`, { recursive: true, force: true }); }
    });
    subBots.set(n, { handle, startedAt: Date.now() });
  }
}
