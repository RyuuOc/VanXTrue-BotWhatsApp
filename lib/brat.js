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
 * Renderer stiker "brat": latar hijau, teks hitam rata-kiri, agak blur.
 * Pakai @napi-rs/canvas + node-webpmux (tanpa ffmpeg). Font di assets/fonts (ganti bila mau).
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import webp from 'node-webpmux';
import setting from '../setting.js';
import { resolveRoot } from './paths.js';

const FONT = 'BratFont';
try { GlobalFonts.registerFromPath(resolveRoot('assets', 'fonts', 'LiberationSansNarrow-Regular.ttf'), FONT); } catch {}

const BG = '#8ACE00';

function wrap(ctx, words, maxW) {
  const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Gambar satu frame. text = teks penuh (untuk menghitung ukuran font tetap), shown = teks yang tampil */
export function renderFrame({ text, shown = text, size = 512, blur = 2 }) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = BG; ctx.fillRect(0, 0, size, size);

  const pad = size * 0.06;
  const maxW = size - pad * 2;
  const fullWords = text.trim().split(/\s+/);
  const shownWords = shown.trim().split(/\s+/).filter(Boolean);

  // cari ukuran font terbesar yang muat (berdasarkan teks penuh supaya tidak "loncat" saat animasi)
  let fs = size * 0.34;
  for (; fs > 14; fs -= 2) {
    ctx.font = `${fs}px ${FONT}, sans-serif`;
    const lines = wrap(ctx, fullWords, maxW);
    const longest = Math.max(...fullWords.map((w) => ctx.measureText(w).width));
    if (longest <= maxW && lines.length * fs * 1.12 <= size - pad * 2) break;
  }
  ctx.font = `${fs}px ${FONT}, sans-serif`;
  ctx.fillStyle = '#000';
  ctx.textBaseline = 'top';
  // layout dihitung dari teks penuh → posisi kata konsisten antar frame
  const lines = wrap(ctx, fullWords, maxW);
  let idx = 0, y = pad;
  for (const line of lines) {
    const n = line.split(' ').length;
    const part = shownWords.slice(idx, idx + n);
    if (part.length) {
      try { ctx.filter = blur ? `blur(${blur}px)` : 'none'; } catch {}
      ctx.fillText(part.join(' '), pad, y);
    }
    idx += n; y += fs * 1.12;
  }
  return canvas;
}

function exif() {
  const json = { 'sticker-pack-id': 'vanxtrue-brat', 'sticker-pack-name': setting.botName, 'sticker-pack-publisher': setting.ownerName, emojis: ['💚'] };
  const head = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
  const body = Buffer.from(JSON.stringify(json), 'utf8');
  const out = Buffer.concat([head, body]);
  out.writeUIntLE(body.length, 14, 4);
  return out;
}

async function withExif(buf) {
  try { const img = new webp.Image(); await img.load(buf); img.exif = exif(); return await img.save(null); }
  catch { return buf; }
}

export async function bratSticker(text, { hd = false } = {}) {
  const size = hd ? 1024 : 512;
  const canvas = renderFrame({ text, size, blur: hd ? 0.8 : 3 });
  return withExif(await canvas.encode('webp', hd ? 92 : 80));
}

export async function bratAnimated(text, { hd = false } = {}) {
  const words = text.trim().split(/\s+/).slice(0, 30);
  const size = hd ? 512 : 384;
  const frames = [];
  for (let i = 1; i <= words.length; i++) {
    const c = renderFrame({ text: words.join(' '), shown: words.slice(0, i).join(' '), size, blur: hd ? 0.8 : 3 });
    frames.push(await c.encode('webp', hd ? 70 : 55));
  }
  for (let i = 0; i < 3; i++) frames.push(frames[frames.length - 1]);   // tahan kata terakhir
  const buf = await webp.Image.muxAnim({ frames, width: size, height: size, delay: 450, loops: 0, exif: exif() });
  return buf;
}
