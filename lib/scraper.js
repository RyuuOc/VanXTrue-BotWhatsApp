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

/**
 * Scraper runner — menjalankan file scraper gaya "JH" (function bebas yang membaca `ctx.text`
 * dan diakhiri `return NamaFungsi();`) langsung dari folder /scrapers.
 * File dibungkus jadi modul ESM sementara di /.cache supaya `await import('axios')` tetap jalan.
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { resolveRoot } from './paths.js';

const SRC = resolveRoot('scrapers');
const CACHE = resolveRoot('.cache', 'scrapers');
const loaded = new Map();

async function load(file) {
  const src = path.join(SRC, file);
  const st = fs.statSync(src);
  const hit = loaded.get(file);
  if (hit && hit.m === st.mtimeMs) return hit.fn;

  fs.mkdirSync(CACHE, { recursive: true });
  const out = path.join(CACHE, `${file.replace(/[^\w.-]/g, '_')}.${Math.floor(st.mtimeMs)}.mjs`);
  fs.writeFileSync(out, `export default async function __scraper(ctx, m) {\n${fs.readFileSync(src, 'utf8')}\n}\n`);
  const mod = await import(pathToFileURL(out).href);
  loaded.set(file, { m: st.mtimeMs, fn: mod.default });
  return mod.default;
}

/** Jalankan scraper `file` dengan input teks. Return objek hasil (sudah di-parse). */
export async function runScraper(file, text) {
  const fn = await load(file);
  const res = await fn({ text }, { text });
  return typeof res === 'string' ? JSON.parse(res) : res;
}
