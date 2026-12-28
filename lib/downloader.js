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
 * Helper downloader: resolve link via scraper omdown → normalisasi media → kirim ke chat.
 * Struktur respons omdown dibaca secara generik (mencari URL + penanda tipe/kualitas),
 * jadi tetap jalan walau nama field-nya sedikit berubah. Aktifkan setting.downloader.debug
 * untuk melihat struktur aslinya di console panel.
 */
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
import axios from 'axios';
import setting from '../setting.js';
import log from './log.js';
import ui from './ui.js';
import { runScraper } from './scraper.js';
import { formatBytes } from './util.js';
import { btn } from './buttons.js';
import { getBuffer } from './http.js';
import { resolveRoot } from './paths.js';

const cjs = createRequire(import.meta.url);

export const extractUrl = (t) => String(t || '').match(/https?:\/\/[^\s]+/i)?.[0]?.replace(/[)\]>,.]+$/, '');

const URL_KEYS = ['url', 'downloadUrl', 'download_url', 'download', 'src', 'link', 'href', 'stream', 'streamUrl', 'stream_url', 'fileUrl', 'file'];
const THUMB_RE = /thumb|cover|poster|preview|avatar|icon|logo/i;
const TITLE_KEYS = ['title', 'caption', 'description', 'desc', 'text', 'name'];

const isHttp = (s) => typeof s === 'string' && /^https?:\/\//i.test(s);

function guessKind(meta, url) {
  const ext = (url.split('?')[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1]?.toLowerCase() || '';
  if (/^(mp3|m4a|opus|aac|ogg|wav|flac)$/.test(ext)) return 'audio';
  if (/^(mp4|webm|mov|mkv|m3u8)$/.test(ext)) return 'video';
  if (/^(jpe?g|png|webp|gif)$/.test(ext)) return 'image';
  const s = String(meta).toLowerCase();
  if (/audio|mp3|m4a|opus|aac|ogg|wav|flac/.test(s)) return 'audio';
  if (/video|mp4|webm|mov|mkv|m3u8/.test(s)) return 'video';
  if (/image|photo|picture|jpe?g|png|webp|gif/.test(s)) return 'image';
  return 'unknown';
}

/** Kumpulkan semua kandidat media dari data hasil scraper */
export function normalize(result, sourceUrl = '') {
  const data = result?.data ?? result;
  const items = [];
  const seen = new Set();
  let thumb = null;

  const PAGE_KEY = /(^|\.)(source|original|page|webpage|permalink|share|canonical|profile|user|author|link_page)/i;
  const MEDIA_HINT = /video|audio|image|photo|media|download|stream|file|src|url|link|format|quality|result|item|nowm|hd/i;
  const same = (a, b) => a.replace(/[?#].*$/, '').replace(/\/$/, '') === b.replace(/[?#].*$/, '').replace(/\/$/, '');
  const add = (url, obj, pathKeys) => {
    if (!isHttp(url) || seen.has(url)) return;
    const pathStr = pathKeys.join('.');
    if (sourceUrl && same(url, sourceUrl)) return;                                   // link yang dikirim user
    if (!obj && PAGE_KEY.test(pathStr)) return;                                      // link halaman/profil
    const hasExt = /\.(mp4|webm|mov|mkv|m3u8|mp3|m4a|opus|aac|ogg|wav|flac|jpe?g|png|webp|gif)(\?|$)/i.test(url);
    if (!obj && !hasExt && !MEDIA_HINT.test(pathStr) && !/\/api\/media\/stream/.test(url)) return;  // string http acak
    seen.add(url);
    const meta = [obj?.type, obj?.mimeType, obj?.mime, obj?.mime_type, obj?.format, obj?.ext, obj?.extension, obj?.kind, obj?.mediaType, obj?.label, obj?.quality, obj?.name, pathStr]
      .filter((x) => typeof x === 'string' || typeof x === 'number').join(' ');
    if (THUMB_RE.test(pathStr) || /thumb|cover|preview/i.test(String(obj?.type || ''))) { thumb ||= url; return; }
    const quality = obj?.quality ?? obj?.resolution ?? obj?.height ?? obj?.label ?? obj?.bitrate ?? '';
    items.push({
      url,
      kind: guessKind(meta, url),
      quality: String(quality || ''),
      score: Number(String(quality).match(/\d+/)?.[0] || 0),
      label: `${meta}`.toLowerCase(),
      size: Number(obj?.size || obj?.filesize || 0) || 0
    });
  };

  const walk = (node, pathKeys, depth = 0) => {
    if (depth > 12 || node == null) return;
    if (typeof node === 'string') { add(node, null, pathKeys); return; }
    if (Array.isArray(node)) { node.forEach((n) => walk(n, pathKeys, depth + 1)); return; }
    if (typeof node === 'object') {
      for (const k of URL_KEYS) if (isHttp(node[k])) add(node[k], node, [...pathKeys, k]);
      for (const [k, v] of Object.entries(node)) {
        if (URL_KEYS.includes(k) && typeof v === 'string') continue;
        walk(v, [...pathKeys, k], depth + 1);
      }
    }
  };
  walk(data, []);

  const info = { title: '', author: '', thumb, duration: data?.duration ?? '', likes: data?.likes ?? data?.like_count ?? '' };
  if (data && typeof data === 'object') {
    for (const k of TITLE_KEYS) if (typeof data[k] === 'string' && data[k].trim()) { info.title = data[k].trim(); break; }
    const a = data.author ?? data.uploader ?? data.user ?? data.artist ?? data.channel;
    info.author = typeof a === 'string' ? a : (a?.name || a?.nickname || a?.username || '');
  }
  return { items, info };
}

/** Pilih media sesuai keinginan: 'video' | 'audio' | 'image' | 'any' */
export function pick(items, want) {
  const maxQ = setting.downloader?.maxQuality || 1080;
  const byKind = (k) => items.filter((i) => i.kind === k);
  const rank = (arr, kind) => [...arr].sort((a, b) => {
    const bonus = (x) => (x.prefer || 0) + (/nowm|no.?watermark|tanpa/.test(x.label) ? 2000 : 0) - (/watermark|\bwm\b/.test(x.label) && !/no.?watermark/.test(x.label) ? 2000 : 0);
    const q = (x) => (kind === 'video' && x.score > maxQ ? -x.score : x.score);
    return bonus(b) + q(b) - (bonus(a) + q(a));
  });

  if (want === 'image') return rank(byKind('image'), 'image');
  if (want === 'audio') return rank(byKind('audio'), 'audio').slice(0, 1);
  if (want === 'video') {
    const v = rank(byKind('video'), 'video');
    if (v.length) return v.slice(0, 1);
    const unk = byKind('unknown');
    return unk.length === 1 ? unk : [];
  }
  // any
  const v = rank(byKind('video'), 'video');
  if (v.length) return v.slice(0, 1);
  const a = rank(byKind('audio'), 'audio');
  if (a.length) return a.slice(0, 1);
  const img = byKind('image');
  if (img.length) return img;
  return byKind('unknown').slice(0, 1);
}

// ───────── PROVIDER ─────────
const PROVIDERS = {
  /** omdown.site — semua platform (YouTube, Spotify, TikTok, IG, FB, dll) */
  async omdown(url) {
    const res = await runScraper('omdown.js', url);
    if (setting.downloader?.debug) log.info(`[omdown] ${JSON.stringify(res).slice(0, 1500)}`);
    if (!res?.status) throw new Error(res?.error || 'omdown gagal');
    return { ...normalize(res, url), streamHeaders: res.streamHeaders || {} };
  },

  /** vidgap.com — khusus TikTok (video nowm/HD/WM, audio, slide foto) */
  async vidgap(url) {
    const { scrape } = cjs(resolveRoot('scrapers', 'vidgap.cjs'));
    const r = (await scrape(url)).result;
    if (setting.downloader?.debug) log.info(`[vidgap] ${JSON.stringify(r).slice(0, 1200)}`);
    const items = [];
    const add = (u, kind, label, score) => { if (isHttp(u)) items.push({ url: u, kind, label, quality: label.includes('hd') ? 'HD' : '', score, size: 0 }); };
    add(r.video_hd, 'video', 'nowm hd', 1080);
    add(r.video_nowm, 'video', 'nowm', 720);
    add(r.video_wm, 'video', 'watermark wm', 0);
    add(r.audio, 'audio', 'audio', 128);
    for (const im of r.images || []) add(typeof im === 'string' ? im : im?.url, 'image', 'image', 0);
    return { items, info: { title: r.title, author: r.author, thumb: r.thumbnail, duration: r.duration, likes: r.likes }, streamHeaders: {} };
  },

  /** mediasave.site — X, Instagram, Facebook, TikTok */
  async mediasave(url) {
    const { resolveMedia } = cjs(resolveRoot('scrapers', 'mediasave.cjs'));
    const r = await resolveMedia(url);
    if (setting.downloader?.debug) log.info(`[mediasave] ${JSON.stringify(r).slice(0, 1200)}`);
    return { ...normalize({ data: r }, url), streamHeaders: { Referer: 'https://mediasave.site/' } };
  },

  /** YouTube APK InnerTube (yt-apk-down) — stream langsung, tanpa upload CDN */
  async ytapk(url) {
    const { ytApkDownload } = cjs(resolveRoot('scrapers', 'yt-apk-down.cjs'));
    const r = await ytApkDownload(url, { cdn: false });
    if (setting.downloader?.debug) log.info(`[ytapk] ${JSON.stringify(r).slice(0, 800)}`);
    if (!r?.status) throw new Error(r?.message || r?.error || 'ytapk gagal');
    const d = r.result;
    const items = [];
    for (const f of d.muxed || []) items.push({ url: f.url, kind: 'video', label: 'video muxed', quality: f.quality || '', score: parseInt(f.quality, 10) || 360, size: f.sizeBytes || 0 });
    for (const f of d.audioOnly || []) {
      const m4a = /mp4|m4a/i.test(f.mimeType || '');
      items.push({ url: f.url, kind: 'audio', label: `audio ${f.mimeType || ''}`, quality: f.quality || '', score: Math.round((f.bitrate || 0) / 1000), prefer: m4a ? 1000 : 0, size: f.sizeBytes || 0 });
    }
    const sec = Number(d.durationSeconds || 0);
    return {
      items,
      info: { title: d.title, author: d.author, thumb: d.thumbnail, duration: sec ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '' },
      streamHeaders: { 'User-Agent': 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip', Range: 'bytes=0-' }
    };
  },

  /** Spotdown (Vamx) — link Spotify ATAU judul lagu */
  async spotdown(input) {
    const { spotdown } = cjs(resolveRoot('scrapers', 'spotdown.cjs'));
    const r = await spotdown(input);
    if (setting.downloader?.debug) log.info(`[spotdown] ${JSON.stringify(r).slice(0, 800)}`);
    if (!r?.status) throw new Error(r?.message || 'spotdown gagal');
    const d = r.data;
    const full = /core/i.test(d.engine || '');   // tanpa gateway penuh, scraper jatuh ke preview Deezer 30 detik
    return {
      items: [{ url: d.download_url, kind: 'audio', label: full ? 'audio' : 'audio preview', quality: full ? '' : 'preview 30s', score: full ? 320 : 30 }],
      info: { title: d.title, author: d.artist, duration: d.duration, thumb: d.thumbnail, note: full ? '' : 'Hanya preview 30 detik (sumber lagu penuh sedang gagal)' },
      streamHeaders: {}
    };
  },

  /** Facebook native (Vamx) — baca stream HD/SD langsung dari halaman */
  async fbnative(url) {
    const { downloadFacebook } = cjs(resolveRoot('scrapers', 'facebook-native.cjs'));
    const r = await downloadFacebook(url);
    if (setting.downloader?.debug) log.info(`[fbnative] ${JSON.stringify(r).slice(0, 800)}`);
    if (!r?.status) throw new Error(r?.message || 'fbnative gagal');
    return { ...normalize({ data: r.result }, url), streamHeaders: {} };
  },

  /** sssinstagram (JH) — Instagram post/reel/story */
  async sssig(url) {
    const res = await runScraper('sssig.js', url);
    if (setting.downloader?.debug) log.info(`[sssig] ${JSON.stringify(res).slice(0, 1000)}`);
    if (res?.status === false) throw new Error(res.error || 'sssig gagal');
    return { ...normalize(res, url), streamHeaders: { Referer: 'https://sssinstagram.com/' } };
  },

  /** X / Twitter (FxTwitter/VxTwitter) */
  async xscraper(url) {
    const mod = await import(pathToFileURL(resolveRoot('scrapers', 'xscraper.mjs')).href);
    const r = await mod.download(url, { probeSizes: false });
    if (setting.downloader?.debug) log.info(`[xscraper] ${r.mediaCount} media via ${r.source}`);
    const items = [];
    for (const it of r.items || []) {
      if (it.downloadable === false) continue;
      if (it.type === 'photo') { items.push({ url: it.url, kind: 'image', label: 'image', quality: '', score: 0 }); continue; }
      const vars = it.variants?.length ? it.variants : [{ url: it.url, width: it.width, height: it.height }];
      for (const v of vars) {
        const side = Math.min(v.width || 0, v.height || 0);
        items.push({ url: v.url, kind: 'video', label: it.type === 'gif' ? 'gif' : 'video', quality: side ? `${side}p` : '', score: side });
      }
    }
    const st = r.status;
    return { items, info: { title: st?.text || '', author: st?.author?.name || st?.author?.screenName || '', thumb: null }, streamHeaders: {} };
  },

  /** getfvido.com — Facebook (scraper gaya JH) */
  async getfvido(url) {
    const res = await runScraper('getfvido.js', url);
    if (setting.downloader?.debug) log.info(`[getfvido] ${JSON.stringify(res).slice(0, 1200)}`);
    if (res?.status === false) throw new Error(res.error || 'getfvido gagal');
    return { ...normalize(res, url), streamHeaders: { Referer: 'https://getfvido.com/' } };
  }
};

/** Untuk diagnosa: jalankan satu provider apa adanya → ringkasan */
export async function testProvider(name, url) {
  const t0 = Date.now();
  try {
    const r = await PROVIDERS[name](url);
    const kinds = {};
    for (const i of r.items) kinds[i.kind] = (kinds[i.kind] || 0) + 1;
    return { ok: r.items.length > 0, ms: Date.now() - t0, kinds, title: r.info?.title, err: r.items.length ? '' : 'tidak ada media terbaca' };
  } catch (e) { return { ok: false, ms: Date.now() - t0, kinds: {}, err: e.message }; }
}
export const PROVIDER_NAMES = Object.keys(PROVIDERS);
export const QUERY_PROVIDERS = new Set(['spotdown']);   // provider yang bisa menerima judul lagu, bukan hanya link
/** host yang didukung + link contoh untuk .cekapi (sample null = butuh link dari kamu) */
export const PROVIDER_INFO = {
  omdown: { host: /./, sample: 'https://vt.tiktok.com/ZSbkp7fqg/' },
  vidgap: { host: /tiktok\.com/i, sample: 'https://vt.tiktok.com/ZSbkp7fqg/' },
  mediasave: { host: /tiktok|instagram|facebook|fb\.|x\.com|twitter/i, sample: 'https://vt.tiktok.com/ZSbkp7fqg/' },
  getfvido: { host: /facebook|fb\.watch|fb\.com/i, sample: 'https://www.facebook.com/watch/?v=10153231379946729' },
  fbnative: { host: /facebook|fb\.watch|fb\.com/i, sample: 'https://www.facebook.com/watch/?v=10153231379946729' },
  ytapk: { host: /youtube|youtu\.be/i, sample: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  spotdown: { host: /spotify/i, sample: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT' },
  sssig: { host: /instagram|instagr\.am/i, sample: 'https://www.instagram.com/p/DegtEp8n0nM/' },
  xscraper: { host: /x\.com|twitter\.com/i, sample: null }
};

/** Coba provider berurutan sampai ada media yang cocok dengan `want` */
export async function resolveWith(names, url, want) {
  let lastErr = null;
  let fallback = null;
  for (const name of names) {
    try {
      const r = await PROVIDERS[name](url);
      let chosen = pick(r.items, want);
      if (!chosen.length && want === 'video') chosen = pick(r.items, 'image'); // slide foto
      if (chosen.length) return { ...r, chosen, provider: name };
      fallback ||= r;
    } catch (e) { lastErr = e; log.warn(`[downloader] ${name}: ${e.message}`); }
  }
  if (fallback) return { ...fallback, chosen: [], provider: 'none' };
  throw lastErr || new Error('semua provider gagal');
}

export class TooBigError extends Error {}

export async function downloadBuffer(item, streamHeaders = {}) {
  const maxBytes = (setting.downloader?.maxFileMB || 100) * 1024 * 1024;
  const resp = await axios.get(item.url, {
    responseType: 'stream',
    timeout: 120000,
    maxRedirects: 5,
    validateStatus: () => true,
    headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36', ...streamHeaders }
  });
  if (resp.status >= 400) { resp.data.destroy(); throw new Error(`HTTP ${resp.status}`); }
  const len = Number(resp.headers['content-length'] || 0);
  if (len > maxBytes) { resp.data.destroy(); throw new TooBigError(); }

  const chunks = [];
  let total = 0;
  for await (const chunk of resp.data) {
    total += chunk.length;
    if (total > maxBytes) { resp.data.destroy(); throw new TooBigError(); }
    chunks.push(chunk);
  }
  return { buffer: Buffer.concat(chunks), mime: String(resp.headers['content-type'] || '').split(';')[0], size: total };
}

const infoCard = (platform, info, extra = []) => ui.card(platform, [
  ['Judul', (info.title || '-').slice(0, 120)],
  ...(info.author ? [['Author', info.author]] : []),
  ...(info.duration ? [['Durasi', info.duration]] : []),
  ...(info.likes ? [['Like', info.likes]] : []),
  ...(info.note ? [['Catatan', info.note]] : []),
  ...extra
], setting.botName);

/**
 * Pabrik plugin downloader. Satu config → satu command.
 *  want      : 'video' | 'audio' | 'image' | 'any'
 *  hosts     : regex domain yang diterima (null = semua)
 *  providers : urutan sumber, mis. ['vidgap', 'mediasave', 'omdown']
 */
export function makeDownloader({ name, aliases = [], desc, want, hosts = null, platform = 'Media', providers = ['omdown'], usage = '<link>', order = 50, allowQuery = false }) {
  return {
    name, aliases, desc, usage, order,
    category: 'downloader',
    loading: true,
    async run(ctx) {
      const found = extractUrl(ctx.text) || extractUrl(ctx.quoted?.text);
      const query = !found && allowQuery ? (ctx.text || ctx.quoted?.text || '').trim().slice(0, 150) : '';
      const url = found || query;                                   // link, atau judul lagu bila allowQuery
      if (!url) return ctx.fail('noLink', { cmd: ctx.command, usage });
      if (found && hosts && !hosts.test(found)) return ctx.fail('invalidLink');
      const chain = found ? providers : providers.filter((x) => QUERY_PROVIDERS.has(x));

      let media;
      try { media = await resolveWith(chain, url, want); }
      catch (e) { log.error(`[${name}] ${e.message}`); return ctx.fail('dlFailed', { err: e.message }); }

      const chosen = media.chosen;
      if (!chosen.length) return ctx.fail(want === 'audio' ? 'noAudio' : 'noMedia');

      const maxImages = setting.downloader?.maxImages || 10;
      const files = chosen[0].kind === 'image' ? chosen.slice(0, maxImages) : chosen.slice(0, 1);
      const caption = infoCard(platform, media.info, [['Tipe', files[0].kind === 'unknown' ? want : files[0].kind], ...(files[0].quality ? [['Kualitas', files[0].quality]] : [])]);

      let first = true;
      for (const f of files) {
        let dl;
        try { dl = await downloadBuffer(f, media.streamHeaders); }
        catch (e) {
          if (e instanceof TooBigError) return ctx.fail('tooBig', { max: setting.downloader?.maxFileMB || 100 });
          log.error(`[${name}] download: ${e.message}`);
          return ctx.fail('dlFailed', { err: e.message });
        }
        const kind = f.kind === 'unknown' ? (want === 'audio' ? 'audio' : 'video') : f.kind;
        const cap = first ? caption : undefined;
        if (kind === 'audio') {
          const mimetype = /mp4|m4a|aac/.test(dl.mime) ? 'audio/mp4' : 'audio/mpeg';
          if (first) await ctx.reply(caption);
          await ctx.sendFile('audio', dl.buffer, { mimetype });
        } else if (kind === 'image') {
          await ctx.sendFile('image', dl.buffer, { caption: cap });
        } else {
          await ctx.sendFile('video', dl.buffer, { caption: cap, mimetype: dl.mime?.startsWith('video/') ? dl.mime : 'video/mp4' });
        }
        first = false;
        log.info(`[${name}] via ${media.provider} terkirim ${formatBytes(dl.size)}`);
      }
    }
  };
}

/** Command "induk" (.tiktok .youtube .spotify .facebook): tampilkan info + tombol pilih Video / Audio */
export function makeChooser({ name, aliases = [], desc, hosts, platform, providers, videoCmd, audioCmd, order = 50, usage = '<link>', allowQuery = false }) {
  return {
    name, aliases, desc, usage, order,
    category: 'downloader',
    loading: true,
    async run(ctx) {
      const found = extractUrl(ctx.text) || extractUrl(ctx.quoted?.text);
      const query = !found && allowQuery ? (ctx.text || ctx.quoted?.text || '').trim().slice(0, 150) : '';
      const url = found || query;                                   // link, atau judul lagu bila allowQuery
      if (!url) return ctx.fail('noLink', { cmd: ctx.command, usage });
      if (found && hosts && !hosts.test(found)) return ctx.fail('invalidLink');
      const chain = found ? providers : providers.filter((x) => QUERY_PROVIDERS.has(x));

      let media;
      try { media = await resolveWith(chain, url, 'any'); }
      catch (e) { log.error(`[${name}] ${e.message}`); return ctx.fail('dlFailed', { err: e.message }); }

      const kinds = new Set(media.items.map((i) => i.kind));
      const p = ctx.prefix;
      const buttons = [];
      if (videoCmd && (kinds.has('video') || kinds.has('image') || kinds.has('unknown'))) buttons.push(btn.reply('Video🎬', `${p}${videoCmd} ${url}`));
      if (audioCmd && (kinds.has('audio') || kinds.has('unknown') || kinds.has('video'))) buttons.push(btn.reply('Audio🎵', `${p}${audioCmd} ${url}`));
      if (!buttons.length) return ctx.fail('noMedia');

      let image = null;
      if (media.info.thumb) { try { image = (await getBuffer(media.info.thumb)).buffer; } catch {} }
      await ctx.sendInteractive({
        banner: 'downloader', image,
        body: `${infoCard(platform, media.info)}\n\n_Pilih format di bawah 👇_`,
        footer: setting.botName, buttons
      });
    }
  };
}
