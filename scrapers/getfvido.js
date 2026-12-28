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

async function JHFVido() {
  const axios = (await import('axios')).default;
  const baseRes = {
    status: true,
    author_skrep: 'JH a.k.a Dhika',
    kesayangan: 'Fiony Alveria♡',
    data: {
      source: '',
      url: '',
      duration: '',
      thumbnail: '',
      media: []
    }
  };

/*
- HARGAI WOY JANGAN DIHAPUS!
- Skrep by *JH a.k.a DHIKA - FIONY BOT*
- Credits to all Fiony's Bot Admin. 
- Maaf kalo kurang maksimal atau berantakan
- Hasil gabut saja xixixi. 
*/

  const pick = (...vals) => {
    for (let i = 0; i < vals.length; i++) {
      const v = vals[i];
      if (v !== undefined ? (v !== null ? (v !== '' ? true : (v === 0 ? true : (v === false ? true : false))) : false) : false) return v;
    }
    return '';
  };

  const rawBotInput = typeof ctx !== 'undefined' ? pick(ctx.text) : (typeof m !== 'undefined' ? pick(m.text) : '');
  const input = pick(rawBotInput, 'https://www.facebook.com/share/v/1F35kodd6z/'); // GANTI INI BRAY

  const matchUrl = input.match(/https?:\/\/[^\s]+/i);
  const targetUrl = matchUrl !== null ? matchUrl[0] : '';

  const BASE = 'https://getfvido.com';
  const jantung = {
    'Accept': '*/*',
    'Accept-Language': 'id-ID,id;q=0.9',
    'Origin': BASE,
    'Referer': `${BASE}/`,
    'Sec-Ch-Ua': '"Chromium";v="147", "Not.A/Brand";v="8"',
    'Sec-Ch-Ua-Mobile': '?1',
    'Sec-Ch-Ua-Platform': '"Android"',
    'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Mobile Safari/537.36'
  };

  try {
    if (targetUrl === '') throw new Error('URL target kosong lek.');

    const homeRes = await axios.get(`${BASE}/`, {
      headers: jantung,
      timeout: 20000,
      validateStatus: () => true
    });

    const homeHtml = typeof homeRes.data === 'string' ? homeRes.data : '';
    const scRaw = homeRes.headers !== undefined ? (homeRes.headers !== null ? homeRes.headers['set-cookie'] : []) : [];
    const scArr = Array.isArray(scRaw) ? scRaw : (typeof scRaw === 'string' ? [scRaw] : []);

    let cookieStr = '';
    for (let i = 0; i < scArr.length; i++) {
      const kv = String(scArr[i]).split(';')[0].trim();
      if (kv !== '') cookieStr = cookieStr !== '' ? `${cookieStr}; ${kv}` : kv;
    }

    let token = '';
    const mTok1 = homeHtml.match(/name=["']token["'][^>]*value=["']([^"']+)["']/i);
    const mTok2 = homeHtml.match(/value=["']([^"']+)["'][^>]*name=["']token["']/i);
    const mTok3 = homeHtml.match(/id=["']token["'][^>]*value=["']([^"']+)["']/i);
    if (mTok1 !== null) token = mTok1[1];
    else if (mTok2 !== null) token = mTok2[1];
    else if (mTok3 !== null) token = mTok3[1];

    const payload = new URLSearchParams();
    payload.append('url', targetUrl);
    if (token !== '') payload.append('token', token);

    const postHeaders = {
      ...jantung,
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'X-Requested-With': 'XMLHttpRequest'
    };
    if (cookieStr !== '') postHeaders['Cookie'] = cookieStr;

    const apiRes = await axios.post(`${BASE}/wp-json/aio-dl/video-data/`, payload.toString(), {
      headers: postHeaders,
      timeout: 25000,
      validateStatus: () => true
    });

    if (apiRes.status >= 400 ? true : (apiRes.data === undefined ? true : (apiRes.data === null ? true : false))) {
      throw new Error(`HTTP ${apiRes.status}: ${typeof apiRes.data === 'string' ? apiRes.data : JSON.stringify(apiRes.data)}`);
    }

    const resData = typeof apiRes.data === 'string' ? JSON.parse(apiRes.data) : apiRes.data;
    const medias = Array.isArray(resData.medias) ? resData.medias : [];
    if (medias.length === 0) throw new Error(JSON.stringify(resData));

    baseRes.data.source = pick(resData.source, '');
    baseRes.data.url = pick(resData.url, targetUrl);
    baseRes.data.duration = pick(resData.duration, '');
    baseRes.data.thumbnail = pick(resData.thumbnail, '');

    for (let i = 0; i < medias.length; i++) {
      const item = medias[i];
      const u = pick(item.url, '');
      if (u === '') continue;
      const isVid = item.videoAvailable === true ? true : false;
      const isAud = item.audioAvailable === true ? true : false;
      baseRes.data.media.push({
        type: isVid ? 'video' : (isAud ? 'audio' : 'media'),
        quality: pick(item.quality, ''),
        extension: pick(item.extension, ''),
        size: pick(item.formattedSize, ''),
        video: isVid,
        audio: isAud,
        url: u
      });
    }

    return JSON.stringify(baseRes, null, 2);
  } catch (error) {
    baseRes.status = false;
    let errMsg = pick(error.message, 'Unknown Error');
    if (error.response !== undefined ? (error.response !== null ? (error.response.data !== undefined ? true : false) : false) : false) {
      errMsg = typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data);
    }
    baseRes.error = errMsg;
    baseRes.data = null;
    return JSON.stringify(baseRes, null, 2);
  }
}

return JHFVido();