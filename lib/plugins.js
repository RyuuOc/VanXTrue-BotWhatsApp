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
import { pathToFileURL } from 'url';
import { resolveRoot } from './paths.js';
import log from './log.js';

const DIR = resolveRoot('plugins');
const files = new Map(); // file -> plugin

export const registry = { commands: new Map(), plugins: [], hooks: [] };

function rebuild() {
  registry.commands.clear();
  registry.plugins = [...files.values()].flat();
  for (const p of registry.plugins) {
    if (typeof p.run !== 'function') continue;
    for (const n of [p.name, ...p.aliases]) registry.commands.set(String(n).toLowerCase(), p);
  }
  registry.hooks = registry.plugins.filter((p) => typeof p.before === 'function');
}

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_') || e.name.startsWith('.')) continue; // file berawalan _ diabaikan (template/nonaktif)
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else if (e.name.endsWith('.js')) out.push(full);
  }
  return out;
}

async function loadFile(file) {
  const stat = fs.statSync(file);
  const mod = await import(pathToFileURL(file).href + '?v=' + Math.floor(stat.mtimeMs));
  const exported = Array.isArray(mod.default) ? mod.default : [mod.default];
  const rel = path.relative(DIR, file);
  const folder = path.dirname(rel);
  const list = [];
  for (const p of exported) {
    if (!p || (typeof p.run !== 'function' && typeof p.before !== 'function')) {
      throw new Error('export default harus object (atau array object) dengan fungsi run() atau before()');
    }
    list.push({
      hidden: false,
      ...p,
      name: String(p.name || path.basename(file, '.js')).toLowerCase(),
      aliases: (p.aliases || []).map((a) => String(a).toLowerCase()),
      category: p.category || (folder === '.' ? 'main' : folder.split(path.sep)[0]),
      file: rel
    });
  }
  files.set(file, list);
}

export async function loadAll() {
  files.clear();
  for (const f of walk(DIR)) {
    try { await loadFile(f); } catch (e) { log.error(`Plugin ${path.relative(DIR, f)} gagal dimuat: ${e.message}`); }
  }
  rebuild();
  return registry.commands.size;
}

/** Hot-reload: edit/tambah/hapus file plugin tanpa restart bot */
export function watch() {
  const timers = new Map();
  try {
    fs.watch(DIR, { recursive: true }, (_evt, name) => {
      if (!name || !name.endsWith('.js') || path.basename(name).startsWith('_')) return;
      const full = path.join(DIR, name);
      clearTimeout(timers.get(full));
      timers.set(full, setTimeout(async () => {
        try {
          if (fs.existsSync(full)) { await loadFile(full); log.info(`Plugin dimuat ulang: ${name}`); }
          else if (files.delete(full)) log.info(`Plugin dihapus: ${name}`);
          rebuild();
        } catch (e) { log.error(`Plugin ${name} error: ${e.message}`); }
      }, 300));
    });
  } catch (e) {
    log.warn(`Hot-reload plugin tidak aktif: ${e.message}`);
  }
}
