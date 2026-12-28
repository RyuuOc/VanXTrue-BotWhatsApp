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
 * qr-tools-scrape
 * Creator: JavraaSaturn
 * Base: JavraTools
 * Saluran: https://whatsapp.com/channel/0029VbDYdp55fM5hFodFIX1a
 * Note: boleh kalian modifikasi tapi jangan klaim buatan kalian 100% dan jangan hilangin creator dan channel wa ya wok.
 */

'use strict';

const fs = require('fs');

const SHORTENERS = new Set([
  'bit.ly', 'bitly.com', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'v.gd', 'cutt.ly', 'rebrand.ly', 's.id',
  'shorturl.at', 'shorturl.asia', 'ow.ly', 'buff.ly', 'rb.gy', 't.ly', 'tiny.cc', 'lnkd.in', 'adf.ly', 'bl.ink',
]);
const MAX_IMG = 10 * 1024 * 1024;

// ---- gaya QR: warna, background, ukuran, margin ----
const NAMED = {
  hitam: '#000000', black: '#000000', putih: '#ffffff', white: '#ffffff', merah: '#dc2626', red: '#dc2626',
  oranye: '#ea580c', orange: '#ea580c', kuning: '#facc15', yellow: '#facc15', hijau: '#16a34a', green: '#16a34a',
  biru: '#2563eb', blue: '#2563eb', ungu: '#7c3aed', purple: '#7c3aed', pink: '#db2777', cyan: '#0891b2',
  abu: '#6b7280', gray: '#6b7280', navy: '#0f172a', krem: '#fef9c3', coklat: '#7c4a21',
};
function parseColor(input) {
  const s = String(input ?? '').trim().toLowerCase().replace(/\s+/g, '');
  if (NAMED[s]) return NAMED[s];
  const m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return '#' + h;
}
function luminance(hex) {
  const v = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

/** o = { fg, bg, size, margin, ec } (semua opsional, string). Hasil: { opts, warnings } atau { err } */
function styleOpts(o = {}) {
  const fg = o.fg ? parseColor(o.fg) : '#000000';
  const bg = o.bg ? parseColor(o.bg) : '#ffffff';
  if (!fg || !bg) return { err: 'Warna tidak dikenal. Pakai nama (merah, biru, krem, ...) atau hex (#ff0000).' };
  const c = contrast(fg, bg);
  if (c < 1.3) return { err: 'Warna QR dan background hampir sama, ganti salah satunya.' };
  const warnings = [];
  if (c < 3) warnings.push('Kontras rendah (' + c.toFixed(1) + ':1), QR bisa susah dipindai.');
  else if (luminance(fg) > luminance(bg)) warnings.push('QR lebih terang dari background (terbalik), sebagian pemindai gagal membacanya.');
  const size = Math.min(1200, Math.max(200, Number(o.size) || 600));
  const margin = o.margin === undefined ? 2 : Math.min(10, Math.max(0, parseInt(o.margin, 10) || 0));
  if (margin < 2) warnings.push('Margin kecil (kurang dari 2), pemindai butuh bingkai kosong di sekeliling QR.');
  const ec = String(o.ec || 'M').toUpperCase();
  return { opts: { color: { dark: fg, light: bg }, width: size, margin, errorCorrectionLevel: 'LMQH'.includes(ec) && ec.length === 1 ? ec : 'M' }, warnings };
}
/** pisahkan flag "--fg merah --bg krem --size 800 --margin 4 --ec H" dari teks */
function parseFlags(s) {
  const o = {};
  const text = String(s || '').replace(/(?:^|\s)--(fg|bg|size|margin|ec)[ =](\S+)/gi, (_, k, v) => { o[k.toLowerCase()] = v; return ' '; }).trim();
  return { text, o };
}

/** kenali jenis isi QR + periksa link. Mengembalikan { type, host, warnings[] } */
function analyze(raw) {
  const t = String(raw).trim();
  const out = { type: 'Teks', host: null, warnings: [] };
  if (/^https?:\/\//i.test(t)) {
    out.type = 'Link';
    let u;
    try { u = new URL(t); } catch { out.warnings.push('Format link tidak valid.'); return out; }
    const host = u.hostname.toLowerCase();
    out.host = host;
    if (u.protocol === 'http:') out.warnings.push('Memakai http (tidak terenkripsi).');
    if (u.username || u.password) out.warnings.push('Ada "@" atau login di dalam link, trik umum untuk menyamarkan domain asli.');
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) out.warnings.push('Alamatnya IP langsung, bukan nama domain.');
    if (host.split('.').some((p) => p.startsWith('xn--'))) out.warnings.push('Domain memakai karakter mirip (punycode), bisa menyamar sebagai situs lain.');
    const base = host.replace(/^www\./, '');
    if (SHORTENERS.has(base)) out.warnings.push('Ini link pemendek, tujuan aslinya tidak kelihatan.');
    return out;
  }
  if (/^WIFI:/i.test(t)) out.type = 'WiFi';
  else if (/^mailto:/i.test(t)) out.type = 'Email';
  else if (/^tel:/i.test(t)) out.type = 'Telepon';
  else if (/^smsto?:/i.test(t)) out.type = 'SMS';
  else if (/^geo:/i.test(t)) out.type = 'Lokasi';
  else if (/^BEGIN:VCARD/i.test(t)) out.type = 'Kontak (vCard)';
  else if (/^000201/.test(t)) {
    out.type = 'QRIS / pembayaran';
    out.warnings.push('Cek nama merchant dan nominal di aplikasi pembayaran sebelum bayar.');
  }
  return out;
}

/** buffer gambar -> teks QR (atau null kalau tidak ada QR) */
async function readQR(buf) {
  let jsQR;
  try { jsQR = require('jsqr'); } catch { throw new Error('paket jsqr belum terpasang (npm i jsqr)'); }
  // [VanXtrue] decode via sharp bila ada, kalau tidak (Termux) via @napi-rs/canvas — lihat lib/image.js
  const { decodeRGBA } = await import(require('url').pathToFileURL(require('path').join(__dirname, '..', 'lib', 'image.js')).href);
  for (const side of [0, 1000, 1600, 600, 400]) { // 0 = ukuran asli
    const { data, width, height } = await decodeRGBA(buf, side);
    const r = jsQR(data, width, height, { inversionAttempts: 'attemptBoth' });
    if (r && r.data) return r.data;
  }
  return null;
}

async function makeQR(text, qopts = {}) {
  let QRCode;
  try { QRCode = require('qrcode'); } catch { throw new Error('paket qrcode belum terpasang (npm i qrcode)'); }
  if (!String(text).trim()) throw new Error('teks kosong');
  const st = styleOpts(qopts);
  if (st.err) throw new Error(st.err);
  st.warnings.forEach((w) => console.log('Catatan:', w));
  return QRCode.toBuffer(String(text), st.opts);
}

async function loadImage(src) {
  if (/^https?:\/\//i.test(src)) {
    const res = await fetch(src, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('gagal unduh gambar, HTTP ' + res.status);
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_IMG) throw new Error('gambar kegedean (maks 10 MB)');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_IMG) throw new Error('gambar kegedean (maks 10 MB)');
    return buf;
  }
  if (fs.statSync(src).size > MAX_IMG) throw new Error('gambar kegedean (maks 10 MB)');
  return fs.readFileSync(src);
}

function parseArgs(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i];
    else pos.push(argv[i]);
  }
  return { pos, opt };
}

async function main() {
  const { pos, opt } = parseArgs(process.argv.slice(2));
  const [cmd, a, b] = pos;
  if (cmd === 'read' && a) {
    const text = await readQR(await loadImage(a));
    if (!text) { console.log('QR tidak terdeteksi. Coba gambar yang lebih jelas, seluruh QR dan bingkai putihnya harus kelihatan.'); process.exitCode = 1; return; }
    const info = analyze(text);
    console.log('Jenis :', info.type);
    if (info.host) console.log('Domain:', info.host);
    console.log('Isi   :', text);
    info.warnings.forEach((w) => console.log('PERINGATAN:', w));
    return;
  }
  if (cmd === 'make' && a) {
    const out = b || 'qr.png';
    fs.writeFileSync(out, await makeQR(a, opt));
    console.log('Tersimpan:', out);
    return;
  }
  console.log('Pemakaian:\n  node qr-tools-scrape.js read <file|link-gambar>\n  node qr-tools-scrape.js make "<teks>" [hasil.png] [--fg warna] [--bg warna] [--size 600] [--margin 2] [--ec L|M|Q|H]');
}

if (require.main === module) main().catch((e) => { console.error('Error:', e.message); process.exit(1); });
module.exports = { analyze, readQR, makeQR, styleOpts, parseColor, parseFlags };
