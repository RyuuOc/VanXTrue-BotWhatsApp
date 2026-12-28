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
import path from 'path';
import { resolveRoot } from './paths.js';

const FILE = resolveRoot('database', 'db.json');
let data = { users: {}, settings: {}, stats: { commands: 0 } };
try { data = { ...data, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}

let timer = null;
function flush() {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE + '.tmp', JSON.stringify(data, null, 2));
    fs.renameSync(FILE + '.tmp', FILE);
  } catch {}
}
function save() { clearTimeout(timer); timer = setTimeout(flush, 1500); }
process.on('exit', flush);

export default {
  data,
  save,
  user(number, name) {
    const key = number || 'unknown';
    const u = (data.users[key] ||= { name: name || '', firstSeen: Date.now(), commands: 0, coin: 0, exp: 0 });
    u.coin ??= 0; u.exp ??= 0;
    if (name) u.name = name;
    return u;
  },
  hit(number, name) {
    const u = this.user(number, name);
    u.commands++; u.lastSeen = Date.now(); data.stats.commands++;
    save();
  },
  getSetting(k, fallback) { return data.settings[k] ?? fallback; },
  setSetting(k, v) { data.settings[k] = v; save(); }
};
