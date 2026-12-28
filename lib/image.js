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
 * Pengolah gambar dengan fallback: pakai `sharp` bila ada, kalau tidak (mis. Termux) pakai @napi-rs/canvas.
 * Keduanya opsional — bot tetap jalan tanpa salah satunya, hanya fitur gambar tertentu yang nonaktif.
 */
async function loadSharp() { try { return (await import('sharp')).default; } catch { return null; } }
async function loadCanvas() { try { return await import('@napi-rs/canvas'); } catch { return null; } }

/** Gambar → WebP 512x512 (cover) untuk stiker. Return { buf, animated } */
export async function imageToStickerWebp(buf, size = 512) {
  const sharp = await loadSharp();
  if (sharp) {
    const meta = await sharp(buf).metadata();
    if (meta.pages && meta.pages > 1) {   // stiker animasi
      try {
        const b = await sharp(buf, { animated: true }).resize(size, size, { fit: 'cover' }).webp({ quality: 70, effort: 3 }).toBuffer();
        if (b.length <= 900 * 1024) return { buf: b, animated: true };
      } catch { /* jatuh ke frame pertama */ }
    }
    return { buf: await sharp(buf).resize(size, size, { fit: 'cover' }).webp({ quality: 80 }).toBuffer(), animated: false };
  }
  const canvas = await loadCanvas();
  if (!canvas) throw new Error('butuh paket sharp atau @napi-rs/canvas untuk memproses gambar (npm i @napi-rs/canvas)');
  const img = await canvas.loadImage(buf);                      // stiker animasi → frame pertama
  const c = canvas.createCanvas(size, size);
  const k = Math.max(size / img.width, size / img.height);     // cover
  const w = img.width * k, h = img.height * k;
  c.getContext('2d').drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  return { buf: await c.encode('webp', 80), animated: false };
}

/** Gambar → RGBA mentah (untuk pembaca QR), sisi terpanjang dibatasi `side` (0 = asli) */
export async function decodeRGBA(buf, side = 0) {
  const sharp = await loadSharp();
  if (sharp) {
    let img = sharp(buf, { failOn: 'none' }).rotate().flatten({ background: '#ffffff' });
    if (side) img = img.resize(side, side, { fit: 'inside' });
    const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
  }
  const canvas = await loadCanvas();
  if (!canvas) throw new Error('butuh paket sharp atau @napi-rs/canvas');
  const img = await canvas.loadImage(buf);
  let w = img.width, h = img.height;
  if (side && Math.max(w, h) > side) { const k = side / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
  const c = canvas.createCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h);
  return { data: new Uint8ClampedArray(d.data), width: w, height: h };
}
