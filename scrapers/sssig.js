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

async function JHSssIg() {
  const axios = (await import('axios')).default;
  const { createContext, runInContext } = await import('node:vm');
  const { webcrypto } = await import('node:crypto');
  const baseRes = { status: true, author_skrep: 'JH a.k.a Dhika', kesayangan: 'Fiony Alveria♡', data: null };

/*
- HARGAI WOY JANGAN DIHAPUS!
- Skrep by *JH a.k.a DHIKA - FIONY BOT*
- Credits to all Fiony's Bot Admin. 
- Maaf kalo kurang maksimal atau berantakan
- Hasil gabut saja xixixi. 
*/

  const pick = (...vals) => {
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] !== undefined ? (vals[i] !== null ? (vals[i] !== '' ? true : false) : false) : false) return vals[i];
    }
    return '';
  };

  const input = typeof ctx !== 'undefined' ? pick(ctx.text) : (typeof m !== 'undefined' ? pick(m.text) : '');
  const rawInput = input.trim() === '' ? 'https://www.instagram.com/p/DegtEp8n0nM/' : input.trim();
  
  const urlMatch = rawInput.match(/https?:\/\/(www\.)?instagram\.com[^\s]+/i);
  let targetUrl = urlMatch ? urlMatch[0] : '';

  if (!targetUrl) {
    const cleanUsername = rawInput.replace(/^@/, '').split(/[\/?#\s]/)[0];
    targetUrl = `https://www.instagram.com/stories/${cleanUsername}/`;
  } else if (targetUrl.includes('/stories/')) {
    const storyMatch = targetUrl.match(/\/stories\/([^\/?#]+)/);
    targetUrl = storyMatch ? `https://www.instagram.com/stories/${storyMatch[1]}/` : targetUrl;
  }

  const jantung = {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 13; 23021RAA2Y Build/TKQ1.221114.001) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.8037.107 Mobile Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Origin': 'https://sssinstagram.com',
    'Referer': 'https://sssinstagram.com/'
  };

  let TURNSTILE_SITEKEY = '0x4AAAAAABidZPD0BFP2LVxa';
  try {
    const { data: siteHtml } = await axios.get('https://sssinstagram.com/', { headers: jantung, timeout: 8000 });
    const sitekeyMatch = siteHtml.match(/0x4[A-Za-z0-9_-]{20,}/);
    if (sitekeyMatch) TURNSTILE_SITEKEY = sitekeyMatch[0];
  } catch {}

  const resolveCaptcha = async () => {
    const { data: createTask } = await axios.post('https://cap.jhx.my.id/api/createTask', {
      url: 'https://sssinstagram.com/',
      type: 'turnstile-min',
      sitekey: TURNSTILE_SITEKEY
    });
    if (!createTask.success) throw new Error('Gagal membuat task captcha');
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const { data: checkTask } = await axios.post('https://cap.jhx.my.id/api/getResult', { jobId: createTask.jobId });
      if (checkTask.status === 'ready' ? (checkTask.solution ? (checkTask.solution.token ? true : false) : false) : false) return checkTask.solution.token;
      if (checkTask.status === 'failed') throw new Error('Solver gagal menyelesaikan captcha');
    }
    throw new Error('Timeout menunggu hasil captcha');
  };

  const getSignatureFunction = async () => {
    const makeContext = () => {
      const c = {
        crypto: webcrypto,
        fetch: async () => {
          const t = Date.now() / 1000;
          const body = {
            msec: t, serverTime: t, time: t * 1000,
            timestamp: Math.floor(t * 1000), now: Date.now(),
            sec: Math.floor(t), ts: Date.now()
          };
          return {
            ok: true, status: 200,
            json: async () => body,
            text: async () => String(t),
            arrayBuffer: async () => new ArrayBuffer(0)
          };
        },
        atob, btoa, TextDecoder, TextEncoder,
        Uint8Array, Int32Array, Array, String, Number, Boolean,
        RegExp, Set, Map, Error, TypeError, RangeError,
        Promise, isNaN, parseInt, parseFloat, Date, Math, JSON,
        setTimeout: (f, t) => setTimeout(f, t),
        setInterval: (f, t) => setInterval(f, t),
        clearTimeout, clearInterval,
        console: { log: () => {}, warn: () => {}, error: () => {}, info: () => {} },
      };
      c.window = c.self = c.globalThis = c.top = c.parent = c;
      c.location = {
        href: 'https://sssinstagram.com/', origin: 'https://sssinstagram.com',
        protocol: 'https:', host: 'sssinstagram.com', hostname: 'sssinstagram.com',
        pathname: '/', search: '', hash: ''
      };
      c.navigator = {
        userAgent: jantung['User-Agent'],
        platform: 'Linux armv8l',
        language: 'en-US'
      };
      c.document = {
        createElement: () => ({
          style: {}, setAttribute: () => {}, appendChild: () => {},
          getContext: () => null, addEventListener: () => {}
        }),
        getElementById: () => null,
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {},
        body: { appendChild: () => {} },
        head: { appendChild: () => {} }
      };
      c.href = c.location.href;
      c.hostname = c.location.hostname;
      c.userAgent = c.navigator.userAgent;
      c.webpackChunk = [];
      return c;
    };

    const instantiate = (mods) => {
      const cache = {};
      const req = (id) => {
        if (cache[id]) return cache[id].exports;
        if (typeof mods[id] !== 'function') {
          const sample = Object.keys(mods).slice(0, 60).join(',');
          throw new Error(`MODUL_${id}_TIDAK_ADA|total=${Object.keys(mods).length}|sample=${sample}`);
        }
        const m = { exports: {} }; cache[id] = m;
        mods[id](m, m.exports, req);
        return m.exports;
      };
      req.d = (e, d) => Object.keys(d).forEach(k => {
        if (!Object.prototype.hasOwnProperty.call(e, k))
          Object.defineProperty(e, k, { enumerable: true, get: d[k] });
      });
      req.r = (e) => {
        Object.defineProperty(e, Symbol.toStringTag, { value: 'Module' });
        Object.defineProperty(e, '__esModule', { value: true });
      };
      req.n = (m) => (m && m.default ? m.default : m);
      req.o = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
      req.m = mods;
      req.e = async () => ({});
      req.p = '';
      return req;
    };

    const probe = async (fn) => {
      const testUrl = 'https://www.instagram.com/reel/PROBE123/';
      return Promise.race([
        (async () => {
          const out = await fn({ url: testUrl, target_url: testUrl });
          const ser = typeof out === 'string' ? out
            : (out && typeof out.toString === 'function' && out.toString() !== '[object Object]'
              ? out.toString() : JSON.stringify(out || {}));
          return ser.includes('PROBE123') ? out : null;
        })(),
        new Promise(r => setTimeout(() => r(null), 4000)),
      ]);
    };

    const unwrap = async (exp) => {
      let fn = exp && exp.default ? exp.default : (typeof exp === 'function' ? exp : null);
      if (fn && typeof fn.then === 'function') {
        try { fn = await fn; } catch { return null; }
      }
      return typeof fn === 'function' ? fn : null;
    };

    const { data: mainHtml } = await axios.get('https://sssinstagram.com/', { headers: jantung });
    const appId = (mainHtml.match(/\/js\/app\.js\?id=([a-zA-Z0-9]+)/) || [])[1] || '';
    const hashes = [];
    if (appId) {
      try {
        const { data: appJs } = await axios.get(`https://sssinstagram.com/js/app.js?id=${appId}`, { headers: jantung });
        const re = /\b\d+\s*:\s*"([a-f0-9]{8,32})"/g;
        let m;
        while ((m = re.exec(appJs))) if (!hashes.includes(m[1])) hashes.push(m[1]);
      } catch {}
    }

    const urls = [
      'https://sssinstagram.com/js/link.chunk.js',
      ...hashes.map(h => `https://sssinstagram.com/js/link.chunk.js?ch=${h}`),
      'https://sssinstagram.com/js/link.chunk.js?ch=a8161cb908c227fb',
    ];

    let lastErr = null;
    for (const u of urls) {
      let mods;
      try {
        const { data: code } = await axios.get(u, { headers: jantung });
        if (typeof code !== 'string' || code.length < 5000) continue;
        const c = makeContext();
        createContext(c);
        runInContext(code, c, { filename: u });
        mods = {};
        (c.webpackChunk || []).forEach(en => {
          if (en && en[1] && typeof en[1] === 'object') Object.assign(mods, en[1]);
        });
        if (Object.keys(mods).length === 0) continue;
      } catch (e) { lastErr = e; continue; }

      const req = instantiate(mods);

      for (const id of ['7027']) {
        if (typeof mods[id] === 'function') {
          try {
            const fn = await unwrap(req(id));
            if (fn && (await probe(fn))) return fn;
          } catch {}
        }
      }

      const ids = Object.keys(mods);
      for (const id of ids) {
        let exp;
        try { exp = req(id); } catch { continue; }
        const fn = await unwrap(exp);
        if (!fn || fn.length < 1) continue;
        let hit = null;
        try { hit = await probe(fn); } catch {}
        if (hit) return fn;
      }

      lastErr = new Error(
        `Chunk ${u} ke-load (${ids.length} modul) tapi signer nggak ketemu. ` +
        `Sample keys: ${ids.slice(0, 40).join(',')}`
      );
    }
    throw lastErr || new Error('Gagal memuat chunk signature sssinstagram');
  };

  try {
    const isIg = targetUrl.includes('instagram.com');
    if (!isIg) throw new Error('URL Instagram tidak valid');

    const isStory = targetUrl.includes('/stories/');
    const apiEndpoint = isStory ? 'https://api-wh.sssinstagram.com/api/v1/instagram/story' : 'https://api-wh.sssinstagram.com/api/convert';

    const generateSignature = await getSignatureFunction();
    const requestPayload = await generateSignature(isStory ? { url: targetUrl } : { target_url: targetUrl });

    let captchaToken = await resolveCaptcha();
    const exchangeToken = async (token) => {
      const { data } = await axios.post('https://api-wh.sssinstagram.com/api/cf', `cfToken=${encodeURIComponent(token)}`, {
        headers: { ...jantung, 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      if (!data.result) throw new Error('Gagal menukar token captcha');
      return data.result;
    };

    let webhookToken = await exchangeToken(captchaToken);
    const fetchMedia = async (token) => axios.post(apiEndpoint, requestPayload, {
      headers: { ...jantung, 'Content-Type': 'application/json', 'wh-cf-token': token },
      validateStatus: () => true
    });

    let apiResponse = await fetchMedia(webhookToken);
    
    const isCaptchaReq = apiResponse.data ? (apiResponse.data.code === 'CAPTCHA_REQUIRED' ? true : false) : false;
    if (apiResponse.status === 422 ? true : isCaptchaReq) {
      captchaToken = await resolveCaptcha();
      webhookToken = await exchangeToken(captchaToken);
      apiResponse = await fetchMedia(webhookToken);
    }

    const resData = apiResponse.data;
    if (!resData) throw new Error('Server menolak permintaan atau data media tidak ditemukan');

    let metadata = { author: 'unknown', caption: '' };
    const mediaList = [];
    const seenUrls = [];

    if (isStory) {
      const storyArr = Array.isArray(resData.result) ? resData.result : [];
      if (storyArr.length === 0) throw new Error(pick(resData.message, 'Story tidak ditemukan'));
      
      metadata.author = storyArr[0].user ? pick(storyArr[0].user.username, 'unknown') : 'unknown';

      storyArr.forEach(item => {
        const videos = Array.isArray(item.video_versions) ? item.video_versions : [];
        const imagesObj = item.image_versions2 ? item.image_versions2 : {};
        const images = Array.isArray(imagesObj.candidates) ? imagesObj.candidates : [];
        
        let finalUrl = '';
        let finalType = 'Image';
        if (videos.length > 0) {
          finalType = 'Video';
          finalUrl = pick(videos[0].url_wrapped, videos[0].url);
        } else if (images.length > 0) {
          finalType = 'Image';
          finalUrl = pick(images[0].url_wrapped, images[0].url);
        }

        if (finalUrl !== '') {
          if (!seenUrls.includes(finalUrl)) {
            seenUrls.push(finalUrl);
            mediaList.push({ type: finalType, url: finalUrl });
          }
        }
      });
    } else {
      let carouselItems = [];
      if (Array.isArray(resData)) {
        carouselItems = resData;
      } else if (resData.url && Array.isArray(resData.url)) {
        carouselItems = [resData];
      }
      
      if (carouselItems.length === 0) throw new Error(pick(resData.message, 'Media tidak ditemukan'));
      
      const metaObj = carouselItems[0]?.meta || {};
      metadata.author = pick(metaObj.username, 'unknown');
      metadata.caption = pick(metaObj.title, '');

      carouselItems.forEach(carouselItem => {
        const mediaVariants = Array.isArray(carouselItem.url) ? carouselItem.url : [];
        
        mediaVariants.forEach(asset => {
          const isVideo = (asset.type === 'mp4' || asset.ext === 'mp4');
          const typeLabel = isVideo ? 'Video' : 'Image';
          const finalUrl = asset.url;
          
          if (finalUrl && finalUrl !== '') {
            if (!seenUrls.includes(finalUrl)) {
              seenUrls.push(finalUrl);
              mediaList.push({ 
                type: typeLabel, 
                url: finalUrl,
                quality: asset.quality ? `${asset.quality}p` : (asset.subname || null),
                name: asset.name || null,
                ext: asset.ext || null
              });
            }
          }
        });
        
        if (carouselItem.sd?.url) {
          if (!seenUrls.includes(carouselItem.sd.url)) {
            seenUrls.push(carouselItem.sd.url);
            mediaList.push({ type: 'Video (SD)', url: carouselItem.sd.url, quality: 'SD' });
          }
        }
        
        if (carouselItem.hd?.url) {
          if (!seenUrls.includes(carouselItem.hd.url)) {
            seenUrls.push(carouselItem.hd.url);
            mediaList.push({ type: 'Video (HD)', url: carouselItem.hd.url, quality: 'HD' });
          }
        }
        
        if (carouselItem.thumb && !seenUrls.includes(carouselItem.thumb)) {
          seenUrls.push(carouselItem.thumb);
          mediaList.push({ type: 'Image (Thumbnail)', url: carouselItem.thumb });
        }
      });
    }

    baseRes.data = {
      author: metadata.author,
      caption: metadata.caption,
      media: mediaList
    };

    return JSON.stringify(baseRes, null, 2);
  } catch (error) {
    baseRes.status = false;
    baseRes.error = error.message;
    return JSON.stringify(baseRes, null, 2);
  }
}

return JHSssIg();
