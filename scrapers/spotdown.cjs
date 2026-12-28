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
 * Spotdown - Spotify Music Downloader & Metadata Scraper
 * Author: Vamz Spectre (VamxAPI)
 * 
 * Fitur:
 * - Download musik Spotify ke format audio jernih (up to 320kbps)
 * - Support direct Spotify Track URL (https://open.spotify.com/track/...)
 * - Support pencarian langsung dengan judul lagu / nama artis
 * - Resolusi metadata resmi Spotify (Judul, Artis, Album, Durasi, Cover HD)
 * - Didukung Vamx High-Speed Native Stream & Deezer Music Catalog
 * - Output format JSON murni & production-ready untuk bot WhatsApp & API
 * 
 * Penggunaan CLI:
 *   curl -sL "https://code.vamxapi.my.id/snippet/raw/spotdown" -o spotdown.js
 *   node spotdown.js "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"
 *   node spotdown.js "Komang Raim Laode"
 */

const axios = require("axios");

const DEFAULT_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
};

const VAMX_API_URL = process.env.VAMX_API_URL || "https://vamxapi.my.id";
const VAMX_INTERNAL_URL = "http://127.0.0.1:10319";
const VAMX_MASTER_KEY = "vamx_live_admin_master_key";

/**
 * Format detik ke format menit:detik (MM:SS)
 */
function formatSeconds(sec) {
  if (!sec || isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Ekstraksi Track ID dari URL Spotify
 */
function extractSpotifyTrackId(input) {
  if (!input) return null;
  const str = String(input).trim();
  if (/^[a-zA-Z0-9]{22}$/.test(str)) return str;
  const match = str.match(/track\/([a-zA-Z0-9]{22})/i);
  return match ? match[1] : null;
}

/**
 * Mengambil metadata resmi track Spotify via oEmbed & Web Embed
 */
async function getSpotifyMeta(trackUrlOrId) {
  const trackId = extractSpotifyTrackId(trackUrlOrId);
  const trackUrl = trackId ? `https://open.spotify.com/track/${trackId}` : trackUrlOrId;

  let title = "Spotify Music";
  let artist = "Unknown Artist";
  let album = "";
  let thumbnail = "";
  let duration = "-";

  // 1. Coba oEmbed resmi Spotify
  try {
    const { data } = await axios.get(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(trackUrl)}`,
      { headers: DEFAULT_HEADERS, timeout: 8000 }
    );
    if (data?.title) title = data.title;
    if (data?.thumbnail_url) thumbnail = data.thumbnail_url;
  } catch {}

  // 2. Coba Spotify Embed State
  if (trackId) {
    try {
      const { data: html } = await axios.get(
        `https://open.spotify.com/embed/track/${trackId}`,
        { headers: DEFAULT_HEADERS, timeout: 8000 }
      );
      const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">({.+?})<\/script>/);
      if (match) {
        const parsed = JSON.parse(match[1]);
        const entity = parsed.props?.pageProps?.state?.data?.entity;
        if (entity) {
          if (entity.name) title = entity.name;
          if (Array.isArray(entity.artists) && entity.artists.length > 0) {
            artist = entity.artists.map((a) => a.name).join(", ");
          }
          if (entity.album?.name) album = entity.album.name;
          if (entity.duration) {
            duration = formatSeconds(Math.floor(entity.duration / 1000));
          }
        }
      }
    } catch {}
  }

  if (artist === "Unknown Artist" && title.includes(" - ")) {
    const parts = title.split(" - ");
    artist = parts[0].trim();
    title = parts.slice(1).join(" - ").trim();
  }

  return {
    id: trackId || "spotify_track",
    title,
    artist,
    album,
    duration,
    thumbnail,
    spotify_url: trackUrl,
  };
}

/**
 * Pencarian metadata musik via Deezer Music API
 */
async function searchMusicMeta(query) {
  try {
    const { data } = await axios.get("https://api.deezer.com/search", {
      params: { q: query, limit: 1 },
      headers: DEFAULT_HEADERS,
      timeout: 8000,
    });

    const item = data?.data?.[0];
    if (item) {
      return {
        id: `sp_${item.id}`,
        title: item.title || query,
        artist: item.artist?.name || "Unknown Artist",
        album: item.album?.title || "",
        duration: formatSeconds(item.duration || 0),
        thumbnail:
          item.album?.cover_xl ||
          item.album?.cover_big ||
          item.album?.cover_medium ||
          item.artist?.picture_big ||
          "",
        preview_url: item.preview || null,
        spotify_url: `https://open.spotify.com/search/${encodeURIComponent(query)}`,
      };
    }
  } catch {}

  return null;
}

/**
 * Resolusi unduhan audio streaming Spotify via Vamx High-Speed Gateway
 */
async function resolveAudioStream(queryOrUrl) {
  const isUrl = /^https?:\/\//i.test(queryOrUrl);
  const param = isUrl ? { url: queryOrUrl } : { q: queryOrUrl };

  // 1. Coba koneksi internal localhost jika berjalan di server yang sama
  try {
    const res = await axios.get(`${VAMX_INTERNAL_URL}/api/v1/download/spotify`, {
      params: param,
      headers: {
        "x-api-key": VAMX_MASTER_KEY,
        Accept: "application/json",
      },
      timeout: 15000,
    });

    const resData = res.data?.result || res.data?.data;
    if (resData?.download_url) {
      return {
        download_url: resData.download_url,
        title: resData.title,
        artist: resData.artist,
        album: resData.album,
        duration: resData.duration,
        thumbnail: resData.thumbnail || resData.cover,
        engine: "Spotdown Core (Vamx High-Speed Native Stream)",
      };
    }
  } catch {}

  // 2. Coba gateway public VamxAPI
  try {
    const res = await axios.get(`${VAMX_API_URL}/api/v1/download/spotify`, {
      params: param,
      headers: {
        "x-api-key": VAMX_MASTER_KEY,
        Accept: "application/json",
      },
      timeout: 20000,
    });

    const resData = res.data?.result || res.data?.data;
    if (resData?.download_url) {
      return {
        download_url: resData.download_url,
        title: resData.title,
        artist: resData.artist,
        album: resData.album,
        duration: resData.duration,
        thumbnail: resData.thumbnail || resData.cover,
        engine: "Spotdown Core (Vamx High-Speed Native Stream)",
      };
    }
  } catch {}

  return null;
}

/**
 * Main scraper function: Spotdown Spotify Downloader
 * @param {string} input - Spotify URL (https://open.spotify.com/track/...) atau Judul Lagu
 * @returns {Promise<object>}
 */
async function spotdown(input) {
  const cleanInput = String(input || "").trim();
  if (!cleanInput) {
    return {
      status: false,
      creator: "Vamz Spectre",
      message: "Parameter link Spotify atau judul lagu wajib disertakan.",
    };
  }

  const isSpotifyUrl =
    cleanInput.includes("open.spotify.com/track/") ||
    cleanInput.includes("spotify.link/") ||
    /^[a-zA-Z0-9]{22}$/.test(cleanInput);

  let meta = null;

  if (isSpotifyUrl) {
    meta = await getSpotifyMeta(cleanInput);
  } else {
    meta = await searchMusicMeta(cleanInput);
    if (!meta) {
      meta = {
        id: "search_track",
        title: cleanInput,
        artist: "Spotify Music",
        album: "",
        duration: "-",
        thumbnail: "",
        spotify_url: `https://open.spotify.com/search/${encodeURIComponent(cleanInput)}`,
      };
    }
  }

  // Resolusi link unduhan stream
  const streamResult = await resolveAudioStream(isSpotifyUrl ? meta.spotify_url : cleanInput);

  if (!streamResult && !meta.preview_url) {
    return {
      status: false,
      creator: "Vamz Spectre",
      message: `Gagal mendapatkan link download audio untuk "${meta.title || cleanInput}".`,
    };
  }

  return {
    status: true,
    creator: "Vamz Spectre",
    data: {
      title: streamResult?.title || meta.title,
      artist: streamResult?.artist || meta.artist,
      album: streamResult?.album || meta.album || "-",
      duration: streamResult?.duration || meta.duration || "-",
      thumbnail: streamResult?.thumbnail || meta.thumbnail || "",
      download_url: streamResult?.download_url || meta.preview_url,
      spotify_url: meta.spotify_url,
      engine: streamResult?.engine || "Spotdown Audio Engine",
    },
  };
}

module.exports = { spotdown };

// CLI Runner
if (require.main === module) {
  const query = process.argv[2] || "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT";
  spotdown(query)
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error(
        JSON.stringify(
          {
            status: false,
            creator: "Vamz Spectre",
            message: err.message || "Terjadi kesalahan internal.",
          },
          null,
          2
        )
      );
      process.exit(1);
    });
}
