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

const c = (n) => (s) => `\x1b[${n}m${s}\x1b[0m`;
export const color = { red: c(31), green: c(32), yellow: c(33), blue: c(34), magenta: c(35), cyan: c(36), gray: c(90), bold: c(1) };
const grad = [35, 95, 94, 36, 96];
const t = () => new Date().toLocaleTimeString('id-ID', { hour12: false, timeZone: setting.timezone });
const out = (tag, col, msg) => console.log(`${color.gray(t())} ${col(tag.padEnd(7))} ${msg}`);

const log = {
  info: (m) => out('INFO', color.cyan, m),
  ok: (m) => out('OK', color.green, m),
  warn: (m) => out('WARN', color.yellow, m),
  error: (m) => out('ERROR', color.red, m),
  sec: (m) => out('SECURE', color.magenta, m),
  cmd: (m) => out('CMD', color.blue, m)
};
export default log;

const ART = String.raw`
 __     __ _    _   _ __  __ _____ ____  _   _ _____
 \ \   / // \  | \ | |\ \/ /|_   _|  _ \| | | | ____|
  \ \ / // _ \ |  \| | \  /   | | | |_) | | | |  _|
   \ V // ___ \| |\  | /  \   | | |  _ <| |_| | |___
    \_//_/   \_\_| \_|/_/\_\  |_| |_| \_\\___/|_____|`;

export function printBanner(extra = []) {
  console.clear?.();
  ART.split('\n').filter(Boolean).forEach((line, i) => console.log(`\x1b[${grad[i % grad.length]}m${line}\x1b[0m`));
  const w = 46;
  const line = '─'.repeat(w);
  const rows = [
    ['Bot', `${setting.botName} v${setting.version}`],
    ['Owner', setting.ownerName],
    ['Prefix', `[ ${setting.prefix.join(' ')} ]`],
    ['Node', `${process.version} · ${process.platform === 'android' || /com\.termux/.test(process.env.PREFIX || '') ? 'Termux' : 'Panel/VPS'}`],
    ['Library', 'Baileys'],
    ['System', 'Plugin ESM'],
    ['Creator', 'XioNiV'],
    ...extra
  ];
  console.log(color.gray(`╭${line}╮`));
  for (const [k, v] of rows) console.log(color.gray('│ ') + color.cyan(k.padEnd(9)) + color.gray(': ') + String(v).padEnd(w - 13) + color.gray(' │'));
  console.log(color.gray(`╰${line}╯`));
  console.log(color.gray('  Jangan Hapus CREDIT, Hargai Creator.  •  whatsapp.com/channel/0029Vb9bleQ35fM4xLbGaZ31\n'));
}
