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

const FX = 'https://api.fxtwitter.com';
const VX = 'https://api.vxtwitter.com';
const NITTER = 'https://xcopy.uk';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 x-scraper/1.0';
const HEADERS = {
  'user-agent': UA,
  accept: 'application/json'
};

const fail = (code, message) => { throw Object.assign(new Error(message), { code }); };

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const num = value => value === null || value === undefined || value === '' || Number.isNaN(Number(value)) ? null : Number(value);

const str = value => value === null || value === undefined || value === '' ? null : String(value);

const clampCount = (value, fallback, min = 1, max = 100) => Math.min(max, Math.max(min, Number(value) || fallback));

const cleanText = value => str(value)
  ?.replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/\s+/g, ' ')
  .trim() || null;

const parseStatusId = input => {
  const text = String(input ?? '').trim();
  const match = text.match(/status(?:es)?\/(\d{2,20})/) || text.match(/^(\d{2,20})$/);
  if (!match) fail('INVALID_STATUS', 'Input must be an X status URL or numeric status ID');
  return match[1];
};

const parseHandle = input => {
  const text = String(input ?? '').trim().replace(/^@/, '');
  const fromUrl = text.match(/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})(?:[/?#]|$)/i);
  const handle = fromUrl ? fromUrl[1] : text;
  if (/^(home|explore|search|notifications|messages|i|settings|login|signup)$/i.test(handle)) fail('INVALID_HANDLE',
    `@${handle} is a reserved X route, not a user handle`);
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) fail('INVALID_HANDLE', 'Input must be an X handle, @handle, profile URL, or id:<numeric user ID>');
  return handle;
};

const profileRef = input => {
  if (input && typeof input === 'object') {
    if (input.id) return `id:${String(input.id).replace(/^id:/i, '')}`;
    if (input.handle || input.screenName || input.screen_name) return parseHandle(input.handle || input.screenName || input.screen_name);
  }
  const text = String(input ?? '').trim();
  if (/^id:\d+$/i.test(text)) return `id:${text.slice(3)}`;
  if (/^\d{5,20}$/.test(text)) return `id:${text}`;
  return parseHandle(text);
};

const profilePath = ref => `/2/profile/${encodeURIComponent(ref).replace('%3A', ':')}`;

const query = params => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== false && value !== '') {
      search.set(key, value === true ? '1' : String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : '';
};

const fetchText = async (url, headers = HEADERS) => {
  let res;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(25000), redirect: 'follow' });
  } catch (error) {
    fail('NETWORK_ERROR', `Request failed for ${new URL(url).hostname}: ${error.message}`);
  }
  return { res, text: await res.text() };
};

const fx = async (path, { retryFlaky = false, searchFamily = false } = {}, attempt = 0) => {
  const { res, text } = await fetchText(FX + path);
  if (res.status === 429) fail('RATE_LIMITED', 'FxTwitter (third-party) returned HTTP 429; stop and back off before retrying');
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  const code = num(data?.code) ?? res.status;
  if (res.status === 204) return { code: 204, results: [], cursor: { top: null, bottom: null } };
  if (code === 200 && data) return data;
  if (searchFamily && (res.status === 503 || code === 503)) fail('SEARCH_NOT_LIVE',
    'X search is not live anonymously: official anon search is closed and FxTwitter (third-party) search returns HTTP 503 unavailable');
  const emptyFlaky = (res.status === 404 || res.status === 500 || code === 404 || code === 500) && (!data || !data.results?.length);
  if (retryFlaky && emptyFlaky && attempt < 1) {
    await sleep(700);
    return fx(path, { retryFlaky, searchFamily }, attempt + 1);
  }
  if (res.status === 404 || code === 404) fail('NOT_FOUND',
    data?.message || 'Not found on FxTwitter (third-party); handle lookups can false-404, retrying with id:<numeric ID> is more reliable');
  if (res.status === 401 || code === 401) fail('PROTECTED_OR_UNAUTHORIZED',
    data?.message || 'FxTwitter (third-party) returned HTTP 401; the post or account may be protected');
  if (res.status === 503 || code === 503) fail('UPSTREAM_UNAVAILABLE', data?.message || 'FxTwitter (third-party) returned HTTP 503');
  fail('API_ERROR', data?.message || `FxTwitter (third-party) HTTP ${res.status} for ${path}`);
};

const cleanAbout = about => about ? {
  basedIn: str(about.based_in),
  source: str(about.source),
  locationAccurate: about.location_accurate ?? null,
  createdCountryAccurate: about.created_country_accurate ?? null,
  usernameChanges: about.username_changes ? { count: num(about.username_changes.count), lastChangedAt: str(about.username_changes.last_changed_at) } : null
} : null;

const cleanUser = user => user ? {
  id: str(user.id),
  name: str(user.name),
  screenName: str(user.screen_name || user.screenName),
  handle: user.screen_name || user.screenName ? `@${user.screen_name || user.screenName}` : null,
  url: str(user.url) || (user.screen_name ? `https://x.com/${user.screen_name}` : null),
  bio: str(user.description),
  location: str(user.location),
  website: typeof user.website === 'object' ? str(user.website?.url) : str(user.website),
  websiteDisplay: typeof user.website === 'object' ? str(user.website?.display_url) : null,
  avatarUrl: str(user.avatar_url || user.avatarUrl),
  bannerUrl: str(user.banner_url || user.bannerUrl),
  joinedAt: str(user.joined),
  protected: user.protected ?? null,
  verified: user.verification ? { verified: user.verification.verified ?? null, verifiedAt: str(user.verification.verified_at),
    type: str(user.verification.type) } : null,
  counts: {
    followers: num(user.followers),
    following: num(user.following),
    statuses: num(user.statuses ?? user.tweets),
    likes: num(user.likes),
    media: num(user.media_count)
  },
  about: cleanAbout(user.about_account)
} : null;

const mediaDims = url => {
  const match = String(url || '').match(/\/(\d+)x(\d+)\//);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : { width: null, height: null };
};

const photoVariant = (url, name) => {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('name', name);
    return parsed.toString();
  } catch {
    return url;
  }
};

const cleanMediaItem = item => {
  if (!item) return null;
  const formats = Array.isArray(item.formats) ? item.formats : [];
  const mp4 = formats.filter(format => /\.mp4($|\?)/i.test(format.url || '') || format.container === 'mp4').map(format => {
    const dims = mediaDims(format.url);
    return { url: str(format.url), width: dims.width, height: dims.height, bitrate: num(format.bitrate), codec: str(format.codec), container: 'mp4' };
  }).sort((a, b) => (b.width * b.height) - (a.width * a.height));
  const hls = formats.find(format => /\.m3u8($|\?)/i.test(format.url || '') || format.container === 'm3u8');
  return {
    id: str(item.id),
    type: str(item.type),
    typeName: item.type === 'photo' ? 'Photo' : item.type === 'video' ? 'Video' : item.type === 'gif' ? 'GIF (MP4)' : str(item.type),
    url: item.type === 'photo' ? photoVariant(item.url, 'orig') : str(item.url) || mp4[0]?.url || null,
    width: num(item.width),
    height: num(item.height),
    durationSeconds: item.type === 'gif' ? null : num(item.duration),
    thumbnailUrl: str(item.thumbnail_url),
    altText: str(item.altText || item.alt_text),
    variants: item.type === 'photo' ? [
      { label: 'Original', name: 'orig', url: photoVariant(item.url, 'orig') },
      { label: 'Large (long side max 2048)', name: 'large', url: photoVariant(item.url, 'large') }
    ] : mp4.map(variant => ({ ...variant,
      label: variant.width && variant.height ? `${Math.min(variant.width, variant.height)}p · ${variant.width}×${variant.height} · MP4` : 'MP4' })),
    streamUrl: hls ? str(hls.url) : null,
    streamNote: hls ? 'HLS stream, bukan file download langsung' : null
  };
};

const articleEmbedIds = article => (article?.content?.entityMap || [])
  .filter(entity => entity?.value?.type === 'TWEET' || entity?.type === 'TWEET')
  .map(entity => str(entity.value?.data?.tweetId || entity.data?.tweetId))
  .filter(Boolean);

const cleanArticle = article => article ? {
  id: str(article.id),
  title: str(article.title),
  previewText: str(article.preview_text),
  createdAt: str(article.created_at),
  modifiedAt: str(article.modified_at),
  coverUrl: str(article.cover_media?.media_info?.original_img_url || article.cover_media?.media_info?.media_url_https || article.cover_media?.url),
  coverWidth: num(article.cover_media?.media_info?.width),
  coverHeight: num(article.cover_media?.media_info?.height),
  contentBlocks: Array.isArray(article.content?.blocks) ? article.content.blocks.length : 0,
  inlineMediaCount: Array.isArray(article.media_entities) ? article.media_entities.length : 0,
  embeddedTweetIds: articleEmbedIds(article)
} : null;

const cleanStatus = (status, depth = 0) => {
  if (!status) return null;
  if (status.type === 'tombstone' || status.tombstone) return { unavailable: true, reason: str(status.reason || status.message || status.text),
    id: str(status.id) };
  return {
    id: str(status.id),
    url: str(status.url) || (status.author?.screen_name && status.id ? `https://x.com/${status.author.screen_name}/status/${status.id}` : null),
    text: str(status.text) ?? '',
    lang: str(status.lang),
    createdAt: str(status.created_at),
    createdTimestamp: num(status.created_timestamp),
    author: cleanUser(status.author),
    counts: { replies: num(status.replies), reposts: num(status.reposts), likes: num(status.likes), quotes: num(status.quotes),
      bookmarks: num(status.bookmarks), views: num(status.views) },
    possiblySensitive: status.possibly_sensitive ?? null,
    isNoteTweet: status.is_note_tweet ?? null,
    replyingTo: status.replying_to ? { screenName: str(status.replying_to.screen_name), statusId: str(status.replying_to.status),
      url: str(status.replying_to.url) } : null,
    repostedBy: status.reposted_by ? { id: str(status.reposted_by.id), name: str(status.reposted_by.name),
      screenName: str(status.reposted_by.screen_name), url: str(status.reposted_by.url) } : null,
    media: (status.media?.all || []).map(cleanMediaItem).filter(Boolean),
    externalMedia: status.media?.external ? { type: str(status.media.external.type), url: str(status.media.external.url),
      width: num(status.media.external.width), height: num(status.media.external.height), thumbnailUrl: str(status.media.external.thumbnail_url),
      note: 'Media eksternal, bukan file X yang bisa didownload langsung' } : null,
    card: status.card ? { url: str(status.card.url), title: str(status.card.title), description: str(status.card.description),
      domain: str(status.card.domain), imageUrl: status.card.image?.url ? photoVariant(status.card.image.url,
      'orig') : str(status.card.image?.url || status.card.image) } : null,
    article: cleanArticle(status.article),
    poll: status.poll ? { choices: (status.poll.choices || []).map(choice => ({ label: str(choice.label), count: num(choice.count),
      percentage: num(choice.percentage) })), totalVotes: num(status.poll.total_votes), endsAt: str(status.poll.ends_at),
      timeLeft: str(status.poll.time_left) } : null,
    translation: status.translation ? { text: str(status.translation.text), sourceLang: str(status.translation.source_lang),
      targetLang: str(status.translation.target_lang), provider: str(status.translation.provider) } : null,
    captions: Array.isArray(status.captions) ? status.captions.map(caption => ({ language: str(caption.language), label: str(caption.label),
      format: str(caption.format), url: str(caption.url), autoGenerated: caption.auto_generated ?? null })) : [],
    quote: depth < 3 && status.quote ? cleanStatus(status.quote, depth + 1) : null
  };
};

const listResult = (data, mapper, source = 'fxtwitter') => ({
  source,
  sourceNote: 'Data pihak ketiga (FxTwitter/FxEmbed), bukan API resmi X',
  results: (data.results || []).map(mapper).filter(Boolean),
  cursor: { top: str(data.cursor?.top), bottom: str(data.cursor?.bottom) },
  hasMore: Boolean(data.cursor?.bottom)
});

const ogMeta = async path => {
  const { res, text } = await fetchText(`https://x.com${path}`, { 'user-agent': 'Twitterbot/1.0', accept: 'text/html' });
  if (res.status === 429) fail('RATE_LIMITED', 'X returned HTTP 429 for official meta lookup; stop and back off');
  if (!res.ok) fail('NOT_FOUND', `Official X meta lookup returned HTTP ${res.status}`);
  const meta = {};
  for (const match of text.matchAll(/<meta[^>]+(?:property|name)="([^"]+)"[^>]+content="([^"]*)"/gi)) meta[match[1]] = cleanText(match[2]);
  for (const match of text.matchAll(/<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="([^"]+)"/gi)) meta[match[2]] ||= cleanText(match[1]);
  return meta;
};

const meta = async input => {
  const text = String(input ?? '').trim();
  const isStatus = /status(?:es)?\/\d+/.test(text);
  const path = isStatus ? `/${parseHandle(text)}/status/${parseStatusId(text)}` : `/${parseHandle(text)}`;
  const data = await ogMeta(path);
  const banner = data['twitter:image'] || null;
  const bannerId = banner?.match(/profile_banners\/(\d+)\//)?.[1] || null;
  return {
    source: 'x-og',
    sourceNote: 'Meta resmi X (tipis): tanpa follower/following/likes count',
    title: data['og:title'] || null,
    description: data['og:description'] || null,
    imageUrl: data['og:image'] || null,
    bannerUrl: banner,
    userIdFromBanner: bannerId,
    label1: data['twitter:label1'] || null,
    data1: data['twitter:data1'] || null,
    label2: data['twitter:label2'] || null,
    data2: data['twitter:data2'] || null,
    url: data['og:url'] || `https://x.com${path}`
  };
};

const resolveId = async input => {
  const ref = profileRef(input);
  if (ref.startsWith('id:')) return ref.slice(3);
  const data = await meta(ref);
  if (!data.userIdFromBanner) fail('RESOLVE_FAILED', `Could not resolve @${ref} to a numeric user ID from official X meta`);
  return data.userIdFromBanner;
};

const vxUser = data => ({
  id: str(data.id || data.user_id),
  name: str(data.name || data.user_name),
  screenName: str(data.screen_name || data.user_screen_name || data.username),
  handle: data.screen_name || data.user_screen_name || data.username ? `@${data.screen_name || data.user_screen_name || data.username}` : null,
  url: str(data.url) || (data.screen_name || data.username ? `https://x.com/${data.screen_name || data.username}` : null),
  bio: str(data.description || data.bio),
  location: str(data.location),
  website: str(data.website || data.url),
  avatarUrl: str(data.profile_image_url || data.user_profile_image_url || data.avatar_url),
  bannerUrl: str(data.profile_banner_url || data.banner_url),
  joinedAt: str(data.created_at || data.joined),
  protected: data.protected ?? null,
  verified: data.verified === undefined ? null : { verified: data.verified, verifiedAt: null, type: null },
  counts: { followers: num(data.followers_count ?? data.followers), following: num(data.following_count ?? data.following),
    statuses: num(data.tweet_count ?? data.statuses_count ?? data.statuses), likes: num(data.likes_count ?? data.likes),
    media: num(data.media_count) },
  about: null
});

const stalkVx = async handle => {
  const { res, text } = await fetchText(`${VX}/${encodeURIComponent(handle)}`);
  let data = null;
  try { data = JSON.parse(text); } catch { data = null; }
  if (!res.ok || !data || data.error) fail('NOT_FOUND', 'VxTwitter (third-party) could not find this profile');
  return { source: 'vxtwitter', sourceNote: 'Data pihak ketiga (VxTwitter), bisa basi/cache; bukan API resmi X', profile: vxUser(data),
    fetchedOn: str(data.fetched_on) };
};

const stalk = async (input, { about = true, fallback = true } = {}) => {
  const ref = profileRef(input);
  try {
    const data = await fx(`${profilePath(ref)}${query({ about_account: about })}`, { retryFlaky: true });
    const profile = cleanUser(data.user || data.profile || data);
    if (!profile?.screenName) fail('INVALID_RESPONSE', 'FxTwitter (third-party) returned a profile without a screen name');
    if (about && !profile.about) {
      try {
        const aboutData = await fx(`${profilePath(ref)}/about`, { retryFlaky: true });
        profile.about = cleanAbout(aboutData.about_account);
      } catch { profile.about = null; }
    }
    return { source: 'fxtwitter', sourceNote: 'Data pihak ketiga (FxTwitter/FxEmbed), bukan API resmi X', profile };
  } catch (error) {
    if (!fallback || error.code === 'RATE_LIMITED') throw error;
    if (!ref.startsWith('id:')) {
      try { return await stalkVx(ref); } catch { null; }
      const official = await meta(ref);
      return {
        source: 'x-og',
        sourceNote: official.sourceNote,
        profile: {
          id: official.userIdFromBanner,
          name: official.title?.replace(/\s*\(@[^)]+\) on X$/, '') || null,
          screenName: ref, handle: `@${ref}`, url: official.url, bio: official.description,
          location: null, website: null, avatarUrl: official.imageUrl, bannerUrl: official.bannerUrl,
          joinedAt: official.data2, protected: null, verified: null,
          counts: { followers: null, following: null, statuses: null, likes: null, media: null, statusesRounded: official.data1 },
          about: null
        }
      };
    }
    throw error;
  }
};

const about = async input => {
  const ref = profileRef(input);
  const data = await fx(`${profilePath(ref)}/about`, { retryFlaky: true });
  return { source: 'fxtwitter', sourceNote: 'Data pihak ketiga (FxTwitter/FxEmbed), bukan API resmi X', ref, about: cleanAbout(data.about_account) };
};

const userList = async (input, kind, { count = 70, cursor } = {}) => {
  const ref = profileRef(input);
  const data = await fx(`${profilePath(ref)}/${kind}${query({ count: clampCount(count, 70), cursor })}`,
    { retryFlaky: true });
  const result = listResult(data, cleanUser);
  result.results = result.results.slice(0, clampCount(count, 70, 1, 200));
  return { ...result, kind, ref,
    note: 'FxTwitter mengabaikan count untuk followers/following; satu halaman upstream sekitar 70 user, pakai cursor.bottom untuk halaman berikutnya' };
};

const followers = (input, opts) => userList(input, 'followers', opts);
const following = (input, opts) => userList(input, 'following', opts);

const timeline = async (input, { count = 20, cursor, withReplies = false, groupThreads = false, since, lang } = {}) => {
  const ref = profileRef(input);
  let data;
  try {
    const params = { count: clampCount(count, 20), cursor, with_replies: withReplies, groupthreads: groupThreads, since, lang };
    data = await fx(`${profilePath(ref)}/statuses${query(params)}`, { retryFlaky: true });
  } catch (error) {
    if (error.code === 'API_ERROR' || error.code === 'NOT_FOUND') fail('TIMELINE_NOT_LIVE',
      `User timeline is flaky/not live via FxTwitter (third-party) right now: ${error.message}`);
    throw error;
  }
  const result = listResult(data, item => item?.type === 'thread' ? { type: 'thread', conversationId: str(item.conversation_id),
    truncated: item.truncated ?? null, statuses: (item.statuses || []).map(status => cleanStatus(status)) } : cleanStatus(item));
  result.results = result.results.slice(0, clampCount(count, 20, 1, 200));
  return { ...result, kind: 'timeline', ref };
};

const mediaTimeline = async (input, { count = 20, cursor, lang } = {}) => {
  const ref = profileRef(input);
  const upstreamCount = Math.max(5, clampCount(count, 20));
  let data;
  try {
    data = await fx(`${profilePath(ref)}/media${query({ count: upstreamCount, cursor, lang })}`, { retryFlaky: true });
  } catch (error) {
    if (error.code === 'API_ERROR' || error.code === 'NOT_FOUND') fail('MEDIA_TIMELINE_NOT_LIVE',
      `Media timeline is flaky/not live via FxTwitter (third-party) right now: ${error.message}`);
    throw error;
  }
  const result = listResult(data, cleanStatus);
  result.results = result.results.slice(0, clampCount(count, 20, 1, 200));
  return { ...result, kind: 'media', ref,
    note: 'Halaman media FxTwitter tipis (sering 1-4 post) dan count kecil bisa 500; modul meminta count upstream minimal 5' };
};

const articles = async (input, { count = 20, cursor } = {}) => {
  const ref = profileRef(input);
  const data = await fx(`${profilePath(ref)}/articles${query({ count: clampCount(count, 20), cursor })}`,
    { retryFlaky: true });
  const result = listResult(data, cleanStatus);
  result.results = result.results.slice(0, clampCount(count, 20, 1, 200));
  return { ...result, kind: 'articles', ref, note: 'Hasil kosong berarti akun tidak punya artikel yang terlihat via FxTwitter, bukan error' };
};

const detailVx = async id => {
  const { res, text } = await fetchText(`${VX}/Twitter/status/${id}`);
  let data = null;
  try { data = JSON.parse(text); } catch { data = null; }
  if (!res.ok || !data || data.error || !data.tweetID && !data.text) fail('NOT_FOUND', 'VxTwitter (third-party) could not find this status');
  return {
    source: 'vxtwitter',
    sourceNote: 'Data pihak ketiga (VxTwitter), bisa basi/cache dan varian media lebih sedikit; bukan API resmi X',
    status: {
      id: str(data.tweetID || id),
      url: str(data.tweetURL) || `https://x.com/${data.user_screen_name}/status/${id}`,
      text: str(data.text) ?? '',
      lang: null,
      createdAt: str(data.date),
      createdTimestamp: num(data.date_epoch),
      author: vxUser({ name: data.user_name, screen_name: data.user_screen_name, profile_image_url: data.user_profile_image_url }),
      counts: { replies: num(data.replies), reposts: num(data.retweets), likes: num(data.likes), quotes: null, bookmarks: null, views: null },
      possiblySensitive: data.possibly_sensitive ?? null,
      media: (data.media_extended || []).map(item => cleanMediaItem({ type: item.type === 'image' ? 'photo' : item.type, url: item.url,
        width: item.size?.width, height: item.size?.height, duration: item.duration_millis ? item.duration_millis / 1000 : null,
        thumbnail_url: item.thumbnail_url, altText: item.altText })).filter(Boolean),
      externalMedia: null,
      card: null,
      article: null,
      poll: null,
      translation: null,
      captions: [],
      quote: null
    }
  };
};

const detail = async (input, { lang, captions = false, aboutAccount = false, fallback = true } = {}) => {
  const id = parseStatusId(input);
  try {
    const data = await fx(`/2/status/${id}${query({ lang, captions, about_account: aboutAccount })}`);
    const status = cleanStatus(data.status || data.tweet || data);
    if (!status?.id) fail('INVALID_RESPONSE', 'FxTwitter (third-party) returned a status without an ID');
    return { source: 'fxtwitter', sourceNote: 'Data pihak ketiga (FxTwitter/FxEmbed), bukan API resmi X; URL media CDN adalah twimg resmi', status };
  } catch (error) {
    if (!fallback || error.code === 'RATE_LIMITED') throw error;
    return detailVx(id);
  }
};

const thread = async (input, { lang } = {}) => {
  const id = parseStatusId(input);
  const data = await fx(`/2/thread/${id}${query({ lang })}`);
  return { source: 'fxtwitter', sourceNote: 'Data pihak ketiga (FxTwitter/FxEmbed), bukan API resmi X', status: cleanStatus(data.status),
    author: cleanUser(data.author), thread: (data.thread || []).map(status => cleanStatus(status)) };
};

const conversation = async (input, { count = 20, cursor, rankingMode = 'likes', lang } = {}) => {
  const id = parseStatusId(input);
  if (!['likes', 'recency'].includes(rankingMode)) fail('INVALID_RANKING_MODE', 'rankingMode must be likes or recency');
  const data = await fx(`/2/conversation/${id}${query({ count: clampCount(count, 20), cursor, ranking_mode: rankingMode, lang })}`);
  return { source: 'fxtwitter', sourceNote: 'Data pihak ketiga (FxTwitter/FxEmbed), bukan API resmi X', status: cleanStatus(data.status),
    author: cleanUser(data.author), thread: (data.thread || []).map(status => cleanStatus(status)),
    replies: (data.replies || []).map(status => cleanStatus(status)), cursor: { top: str(data.cursor?.top), bottom: str(data.cursor?.bottom) },
    hasMore: Boolean(data.cursor?.bottom), rankingMode };
};

const reposters = async (input, { count = 20, cursor } = {}) => {
  const id = parseStatusId(input);
  const data = await fx(`/2/status/${id}/reposts${query({ count: clampCount(count, 20), cursor })}`, { retryFlaky: true });
  return { ...listResult(data, cleanUser), kind: 'reposters', statusId: id };
};

const quotes = async (input, { count = 20, cursor } = {}) => {
  const id = parseStatusId(input);
  const data = await fx(`/2/status/${id}/quotes${query({ count: clampCount(count, 20), cursor })}`, { searchFamily: true });
  return { ...listResult(data, cleanStatus), kind: 'quotes', statusId: id };
};

const likes = async () => fail('LIKES_NOT_LIVE',
  'Liked-posts list is not live anonymously: X made likes private and FxTwitter has no likes-list route; only the likes count is available via stalk()');

const trends = async ({ count = 20 } = {}, attempt = 0) => {
  const data = await fx(`/2/trends${query({ count: Math.max(20, clampCount(count, 20, 1, 50)), type: 'trending' })}`);
  const results = (data.trends || []).map((trend, index) => ({ position: index + 1, name: str(trend.name), context: str(trend.context),
    rank: num(trend.rank), searchUrl: trend.name ? `https://x.com/search?q=${encodeURIComponent(trend.name)}` : null }));
  if (!results.length && attempt < 1) {
    await sleep(700);
    return trends({ count }, attempt + 1);
  }
  if (!results.length) fail('TRENDS_EMPTY', 'FxTwitter (third-party) returned an empty trends list; treat as retryable, not as no trends existing');
  return { source: 'fxtwitter',
    sourceNote: 'Tren pihak ketiga (FxTwitter), tipis dan US-flavoured; tanpa volume, tanpa pilihan lokasi/Indonesia',
    timelineType: str(data.timeline_type), results: results.slice(0, clampCount(count, 20, 1, 50)), cursor: { top: str(data.cursor?.top),
    bottom: str(data.cursor?.bottom) } };
};

const search = async (q, { feed = 'latest', count = 20, cursor, lang } = {}) => {
  if (!String(q || '').trim()) fail('INVALID_QUERY', 'Search query is required');
  if (!['latest', 'top', 'media'].includes(feed)) fail('INVALID_FEED', 'feed must be latest, top, or media');
  const data = await fx(`/2/search${query({ q: String(q).trim(), feed, count: clampCount(count, 20), cursor, lang })}`, { searchFamily: true });
  return { ...listResult(data, cleanStatus), kind: 'search', query: String(q).trim(), feed };
};

const searchUsers = async (q, { count = 20, cursor } = {}) => {
  if (!String(q || '').trim()) fail('INVALID_QUERY', 'Search query is required');
  const data = await fx(`/2/search/users${query({ q: String(q).trim(), count: clampCount(count, 20), cursor })}`, { searchFamily: true });
  return { ...listResult(data, cleanUser), kind: 'searchUsers', query: String(q).trim() };
};

const cleanTopic = topic => typeof topic === 'string' ? { id: null, name: str(topic), description: null, url: null } : topic && typeof topic === 'object' ? {
  id: str(topic.id || topic.topic_id),
  name: str(topic.name || topic.title || topic.topic),
  description: str(topic.description),
  url: str(topic.url)
} : null;

const cleanEvent = event => typeof event === 'string' ? { id: null, name: str(event), description: null, url: null } : event && typeof event === 'object' ? {
  id: str(event.id || event.event_id),
  name: str(event.name || event.title || event.event),
  description: str(event.description),
  url: str(event.url)
} : null;

const typeahead = async (q, { resultType, src } = {}) => {
  if (!String(q || '').trim()) fail('INVALID_QUERY', 'Typeahead query is required');
  const data = await fx(`/2/typeahead${query({ q: String(q).trim(), result_type: resultType, src })}`, { searchFamily: true });
  return {
    source: 'fxtwitter',
    sourceNote: 'Data pihak ketiga (FxTwitter/FxEmbed), bukan API resmi X',
    query: str(data.query) || String(q).trim(),
    users: (data.users || []).map(cleanUser).filter(Boolean),
    topics: (data.topics || []).map(cleanTopic).filter(Boolean),
    events: (data.events || []).map(cleanEvent).filter(Boolean)
  };
};

const xmlItems = xml => [...String(xml || '').matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(match => match[1]);

const xmlTag = (item, tag) => {
  const match = item.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  return match ? cleanText(match[1].replace(/<!\[CDATA\[|\]\]>/g, '')) : null;
};

const rssItems = xml => xmlItems(xml).map(item => {
  const link = xmlTag(item, 'link');
  const statusMatch = link?.match(/\/([A-Za-z0-9_]{1,15})\/status\/(\d+)/);
  return {
    title: xmlTag(item, 'title'),
    text: xmlTag(item, 'description'),
    link,
    xUrl: statusMatch ? `https://x.com/${statusMatch[1]}/status/${statusMatch[2]}` : link,
    screenName: statusMatch?.[1] || xmlTag(item, 'dc:creator')?.replace(/^@/, '') || null,
    statusId: statusMatch?.[2] || null,
    publishedAt: xmlTag(item, 'pubDate'),
    guid: xmlTag(item, 'guid')
  };
});

const rss = async (input, { count = 20, withReplies = false, mediaOnly = false } = {}) => {
  const handle = parseHandle(input);
  const file = mediaOnly ? 'media.xml' : 'feed.xml';
  const rssUrl = `https://fxtwitter.com/${encodeURIComponent(handle)}/${file}`
    + query({ count: clampCount(count, 20, 1, 100), with_replies: withReplies });
  const { res, text } = await fetchText(rssUrl, {
    'user-agent': UA,
    accept: 'application/rss+xml, application/xml, text/xml'
  });
  if (res.status === 429) fail('RATE_LIMITED', 'FxTwitter RSS (third-party) returned HTTP 429; stop and back off');
  if (!res.ok || !text.includes('<item>')) fail('RSS_NOT_LIVE', `FxTwitter profile RSS (third-party) returned HTTP ${res.status} without items for @${handle}`);
  return { source: 'fxtwitter-rss', sourceNote: 'RSS profil pihak ketiga (FxTwitter), bukan RSS resmi X', handle, results: rssItems(text) };
};

const isPrivateHost = host => {
  const name = String(host || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!name || name === 'localhost' || name.endsWith('.local') || name.endsWith('.internal')) return true;
  if (name === '::1' || name.startsWith('fe80:') || name.startsWith('fc') && name.includes(':') || name.startsWith('fd') && name.includes(':')) return true;
  const parts = name.split('.').map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10 || parts[0] === 127 || parts[0] === 0
    || parts[0] === 169 && parts[1] === 254
    || parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31
    || parts[0] === 192 && parts[1] === 168
    || parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127;
};

const validateInstance = instance => {
  let parsed;
  try {
    parsed = new URL(String(instance));
  } catch {
    fail('INVALID_INSTANCE', 'searchExperimental instance must be a trusted https Nitter base URL; never pass user input as instance');
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || isPrivateHost(parsed.hostname)) {
    fail('INVALID_INSTANCE', 'searchExperimental instance must be https on a public host without credentials; never pass user input as instance');
  }
  return parsed.toString().replace(/\/$/, '');
};

const fetchInstance = async (url, attempt = 0) => {
  const target = validateInstance(url);
  let res;
  try {
    res = await fetch(target, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml' },
      signal: AbortSignal.timeout(25000), redirect: 'manual' });
  } catch (error) {
    fail('SEARCH_NOT_LIVE', `Experimental Nitter search (third-party volunteer instance) request failed: ${error.message}`);
  }
  if ([301, 302, 303, 307, 308].includes(res.status) && res.headers.get('location') && attempt < 3) {
    return fetchInstance(new URL(res.headers.get('location'), target).toString(), attempt + 1);
  }
  return { res, text: await res.text() };
};

const searchExperimental = async (q, { instance = NITTER } = {}) => {
  if (!String(q || '').trim()) fail('INVALID_QUERY', 'Search query is required');
  const base = validateInstance(instance);
  const { res, text } = await fetchInstance(`${base}/search/rss?f=tweets&q=${encodeURIComponent(String(q).trim())}`);
  if (res.status === 429) fail('SEARCH_NOT_LIVE',
    'Experimental Nitter search (third-party volunteer instance) returned HTTP 429; stop and back off, search is not stably live');
  if (!res.ok || !text.includes('<item>')) fail('SEARCH_NOT_LIVE',
    `Experimental Nitter search (third-party volunteer instance) returned HTTP ${res.status} without results; search is not stably live`);
  return { source: 'nitter-experimental',
    sourceNote: 'EKSPERIMENTAL pihak ketiga: instance Nitter sukarelawan, bisa mati/429 kapan saja; bukan search resmi X dan bukan fitur stabil',
    instance: base, query: String(q).trim(), results: rssItems(text) };
};

const oembed = async input => {
  const text = String(input ?? '').trim();
  const url = /status(?:es)?\/\d+/.test(text) ? `https://x.com/${parseHandle(text)}/status/${parseStatusId(text)}` : `https://x.com/${parseHandle(text)}`;
  const { res, text: body } = await fetchText(`https://publish.x.com/oembed?omit_script=true&url=${encodeURIComponent(url)}`);
  let data = null;
  try { data = JSON.parse(body); } catch { data = null; }
  if (!res.ok || !data) fail('NOT_FOUND', `Official X oEmbed returned HTTP ${res.status} for ${url}`);
  return { source: 'x-oembed', sourceNote: 'oEmbed resmi X (tipis): teks/author/tanggal di HTML, tanpa metrics/media URL',
    url: str(data.url) || url, authorName: str(data.author_name), authorUrl: str(data.author_url), html: str(data.html),
    text: cleanText(data.html), providerName: str(data.provider_name), cacheAge: num(data.cache_age) };
};

const PROBE_HOSTS = new Set(['pbs.twimg.com', 'video.twimg.com']);
const probeSize = async url => {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { sizeBytes: null, contentType: null, httpStatus: null, probeSkipped: 'invalid-url' };
  }
  if (parsed.protocol !== 'https:' || !PROBE_HOSTS.has(parsed.hostname)) {
    return { sizeBytes: null, contentType: null, httpStatus: null, probeSkipped: 'host-not-allowlisted' };
  }
  try {
    const res = await fetch(parsed.toString(), { headers: { 'user-agent': UA, range: 'bytes=0-0' }, signal: AbortSignal.timeout(20000), redirect: 'manual' });
    const range = res.headers.get('content-range');
    const total = range?.match(/\/(\d+)$/)?.[1];
    await res.arrayBuffer().catch(() => null);
    if (res.status >= 300 && res.status < 400) return { sizeBytes: null, contentType: null, httpStatus: res.status, probeSkipped: 'redirect-not-followed' };
    return { sizeBytes: total ? Number(total) : num(res.headers.get('content-length')), contentType: res.headers.get('content-type'), httpStatus: res.status };
  } catch {
    return { sizeBytes: null, contentType: null, httpStatus: null };
  }
};

const mapLimit = async (items, limit, worker) => {
  const results = new Array(items.length);
  let index = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current], current);
    }
  }));
  return results;
};

const collectMedia = (status, source, depth, out, notes) => {
  if (!status || depth > 3) return;
  if (status.unavailable) {
    notes.push({ type: 'unavailable', source, reason: status.reason || null });
    return;
  }
  const author = status.author ? { name: status.author.name, screenName: status.author.screenName, id: status.author.id } : null;
  for (const item of status.media || []) out.push({ ...item, source, statusId: status.id, statusUrl: status.url, author });
  if (status.externalMedia) out.push({ id: null, type: 'external', typeName: 'External Video', url: status.externalMedia.url,
    width: status.externalMedia.width, height: status.externalMedia.height, thumbnailUrl: status.externalMedia.thumbnailUrl, variants: [],
    streamUrl: null, downloadable: false, note: status.externalMedia.note, source, statusId: status.id, statusUrl: status.url, author });
  if (status.card?.imageUrl) out.push({ id: null, type: 'photo', typeName: 'Card Image', url: status.card.imageUrl, width: null, height: null,
    thumbnailUrl: null, altText: status.card.title, variants: [{ label: 'Original', name: 'orig', url: status.card.imageUrl }], streamUrl: null,
    card: status.card, source: source === 'own' ? 'card' : `${source}-card`, statusId: status.id, statusUrl: status.url, author });
  if (status.article?.coverUrl) out.push({ id: status.article.id, type: 'photo', typeName: 'Article Cover',
    url: photoVariant(status.article.coverUrl, 'orig'), width: status.article.coverWidth, height: status.article.coverHeight, thumbnailUrl: null,
    altText: status.article.title, variants: [{ label: 'Original', name: 'orig', url: photoVariant(status.article.coverUrl, 'orig') }],
    streamUrl: null, article: { id: status.article.id, title: status.article.title },
    source: source === 'own' ? 'article-cover' : `${source}-article-cover`, statusId: status.id, statusUrl: status.url, author });
  if (status.quote) collectMedia(status.quote, source === 'own' ? 'quoted' : `${source}-quoted`, depth + 1, out, notes);
};

const filenameFor = (item, index) => {
  const ext = item.type === 'photo' ? (item.url?.match(/\.(jpe?g|png|webp)(?:\?|$)/i)?.[1]?.toLowerCase() || 'jpg') : 'mp4';
  const prefix = item.source === 'quoted' ? 'quote-' : '';
  return `${prefix}${String(index + 1).padStart(2, '0')}-${item.statusId || 'x'}-${item.id || item.type}.${ext === 'jpeg' ? 'jpg' : ext}`;
};

const downloadAll = async (input, { thread: includeThread = false, replies: includeReplies = false, articleEmbeds = false,
  articleEmbedLimit = 10, probeSizes = true, lang, captions = false } = {}) => {
  const id = parseStatusId(input);
  const notes = [];
  let statuses = [];
  let root = null;
  let source = 'fxtwitter';
  let sourceNote = 'Discovery media pihak ketiga (FxTwitter/FxEmbed); file di pbs.twimg.com/video.twimg.com resmi dan bisa diunduh tanpa login';
  if (includeReplies) {
    const data = await conversation(id, { count: 100, lang });
    source = data.source;
    sourceNote = data.sourceNote;
    root = data.status;
    statuses = [...(data.thread?.length ? data.thread : [data.status]), ...(data.replies || [])];
    notes.push({ type: 'replies-included', count: data.replies?.length || 0, note: 'Media balasan orang lain ikut karena replies:true eksplisit' });
  } else if (includeThread) {
    const data = await thread(id, { lang });
    source = data.source;
    sourceNote = data.sourceNote;
    root = data.status;
    statuses = data.thread?.length ? data.thread : [data.status];
  } else {
    const data = await detail(id, { lang, captions });
    source = data.source;
    if (data.source === 'vxtwitter') {
      sourceNote = 'Discovery media pihak ketiga (VxTwitter fallback, bisa basi/cache, varian lebih sedikit); '
        + 'file di pbs.twimg.com/video.twimg.com resmi dan bisa diunduh tanpa login';
    }
    root = data.status;
    statuses = [data.status];
  }
  const rawItems = [];
  for (const status of statuses) collectMedia(status, includeThread || includeReplies ? 'thread' : 'own', 0, rawItems, notes);
  const embeddedIds = [...new Set(statuses.flatMap(status => status?.article?.embeddedTweetIds || []))];
  if (embeddedIds.length && !articleEmbeds) notes.push({ type: 'article-embeds-not-expanded', count: embeddedIds.length,
    embeddedTweetIds: embeddedIds, note: 'Set articleEmbeds:true untuk mengambil media tweet yang tertanam di artikel' });
  if (embeddedIds.length && articleEmbeds) {
    const limited = embeddedIds.slice(0, clampCount(articleEmbedLimit, 10, 1, 50));
    if (embeddedIds.length > limited.length) notes.push({ type: 'article-embeds-capped', total: embeddedIds.length, fetched: limited.length });
    for (const embedId of limited) {
      try {
        const data = await detail(embedId, { lang, fallback: false });
        collectMedia(data.status, 'article-embed', 0, rawItems, notes);
      } catch (error) {
        notes.push({ type: 'article-embed-unavailable', statusId: embedId, reason: error.message });
      }
    }
  }
  const seen = new Set();
  const items = rawItems.filter(item => {
    const key = item.id || item.url;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((item, index) => ({ ...item, downloadable: item.downloadable !== false && Boolean(item.url), filename: filenameFor(item, index) }));
  if (probeSizes) {
    const targets = [];
    for (const item of items) {
      if (!item.downloadable) continue;
      if (item.variants?.length) for (const variant of item.variants) targets.push(variant);
      else if (item.url) targets.push(item);
    }
    await mapLimit(targets, 6, async target => Object.assign(target, await probeSize(target.url)));
    for (const item of items) {
      const best = item.variants?.[0];
      item.sizeBytes = best?.sizeBytes ?? item.sizeBytes ?? null;
      item.contentType = best?.contentType ?? item.contentType ?? null;
    }
  }
  return {
    source,
    sourceNote,
    status: root,
    statusCount: statuses.length,
    mediaCount: items.length,
    downloadableCount: items.filter(item => item.downloadable).length,
    items,
    notes
  };
};

const download = (input, opts = {}) => downloadAll(input, { ...opts, thread: false, replies: false });

const capabilities = () => ({
  source: 'x-module',
  sourceNote: 'Sebagian besar data via FxTwitter/VxTwitter pihak ketiga (dilabeli per hasil); oEmbed/meta resmi X tipis; '
    + 'CDN media twimg resmi. Tanpa akun, tanpa cookie, tanpa secret tertanam',
  live: ['stalk', 'about', 'followers', 'following', 'mediaTimeline', 'articles', 'detail', 'thread', 'conversation', 'reposters', 'download',
    'downloadAll', 'trends', 'oembed', 'meta'],
  flaky: ['timeline', 'rss', 'mediaTimeline', 'followers', 'following', 'trends'],
  notLive: ['search', 'searchUsers', 'typeahead', 'quotes', 'likes'],
  experimental: ['searchExperimental'],
  notes: [
    'live = terbukti live pada tes integrator; flaky = bisa flip-flop upstream. timeline dan rss hanya flaky '
      + '(gagal tes integrator), bukan live; mediaTimeline/followers/following/trends live tapi ikut flaky',
    'Search/searchUsers/typeahead/quotes: resmi anon tertutup, FxTwitter 503; fungsi tetap mencoba FxTwitter dan jujur throw SEARCH_NOT_LIVE selama 503',
    'Likes list tidak live; hanya likes count di stalk',
    'Trends tipis US-flavoured, tanpa volume/lokasi',
    'Timeline dan RSS profil FxTwitter flip-flop: live di deep2/deep5, HTTP 500/404 saat tes integrator 2026-12-21; '
      + 'fungsi jujur throw TIMELINE_NOT_LIVE/RSS_NOT_LIVE saat upstream error',
    'Download all mencakup multi foto/video/GIF, quote rekursif, card image, article cover, thread/replies/article-embed opt-in; '
      + 'external player bukan file. Label source mengikuti discovery sebenarnya (fxtwitter atau vxtwitter fallback); '
      + 'probe ukuran hanya https pbs.twimg.com/video.twimg.com'
  ]
});

export { parseStatusId, parseHandle, profileRef, resolveId, meta, oembed, stalk, about, followers, following, timeline,
  mediaTimeline, articles, detail, thread, conversation, reposters, quotes, likes, trends, search, searchUsers, typeahead,
  searchExperimental, rss, download, downloadAll, capabilities };

export default { parseStatusId, parseHandle, profileRef, resolveId, meta, oembed, stalk, about, followers, following, timeline,
  mediaTimeline, articles, detail, thread, conversation, reposters, quotes, likes, trends, search, searchUsers, typeahead,
  searchExperimental, rss, download, downloadAll, capabilities };
