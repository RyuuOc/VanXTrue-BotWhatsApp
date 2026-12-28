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

import setting from './setting.js';
import log, { printBanner } from './lib/log.js';
import { loadAll, watch } from './lib/plugins.js';
import { startBot } from './lib/connection.js';
import { restoreSubBots } from './lib/jadibot.js';
import { currentMode } from './lib/handler.js';
import { applyOverrides } from './lib/state.js';

process.on('unhandledRejection', (e) => log.error(`unhandledRejection: ${e?.stack || e}`));
process.on('uncaughtException', (e) => log.error(`uncaughtException: ${e?.stack || e}`));

applyOverrides();   // nama bot/owner, mode, security, teks welcome dari database
const count = await loadAll();
watch();

printBanner([
  ['Mode', currentMode()],
  ['Koneksi', setting.connection.method === 'qr' ? 'QR Code' : 'Pairing Code'],
  ['Plugin', `${count} command`],
  ['Security', Object.entries(setting.security).map(([k, v]) => `${k}:${v}`).join(' ')]
]);

let restored = false;
startBot({
  id: 'main',
  sessionDir: setting.connection.sessionDir,
  isMain: true,
  pairingNumber: setting.connection.method === 'pairing' ? setting.connection.number : undefined,
  onOpen: () => { if (!restored) { restored = true; restoreSubBots(); } }
});
