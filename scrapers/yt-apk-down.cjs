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
 * YouTube APK InnerTube Downloader Scraper (v21.49.127)
 * Extracted from com.google.android.youtube v21.49.127
 * Author: VamxAPI
 * Download: curl -sL "https://code.vamxapi.my.id/snippet/raw/yt-apk-down" -o yt-apk-down.js
 * Usage: node yt-apk-down.js "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
 *
 * [VanXtrue] Perubahan kecil: ytApkDownload(url, { cdn: false }) melewati upload ke CDN eksternal
 * (bot mengunduh langsung dari stream). Default tetap true seperti aslinya.
 */

const INNERTUBE_API_KEY = "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w";
const ANDROID_UA = "com.google.android.youtube/21.49.127 (Linux; U; Android 15; en_US) gzip";
const VR_UA = "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip";

function extractVideoId(input) {
  if (!input) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(input.trim())) return input.trim();
  const m = input.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

async function fetchPlayer(videoId, useVr = true) {
  const client = useVr
    ? {
        clientName: "ANDROID_VR",
        clientVersion: "1.60.19",
        androidSdkVersion: 32,
        deviceMake: "Oculus",
        deviceModel: "Quest 3",
        osName: "Android",
        osVersion: "12L",
        hl: "en",
        gl: "US",
      }
    : {
        clientName: "ANDROID",
        clientVersion: "21.49.127",
        androidSdkVersion: 35,
        osName: "Android",
        osVersion: "15",
        hl: "en",
        gl: "US",
      };

  const res = await fetch(
    `https://youtubei.googleapis.com/youtubei/v1/player?key=${INNERTUBE_API_KEY}&prettyPrint=false`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": useVr ? VR_UA : ANDROID_UA,
        "X-Goog-Api-Format-Version": "2",
      },
      body: JSON.stringify({
        context: { client },
        videoId,
        contentCheckOk: true,
        racyOk: true,
      }),
    }
  );
  if (!res.ok) throw new Error(`InnerTube player HTTP ${res.status}`);
  return res.json();
}

async function uploadVideoToCdn(videoUrl, userAgent, videoId = "video") {
  const vidRes = await fetch(videoUrl, { headers: { "User-Agent": userAgent } });
  if (!vidRes.ok) throw new Error(`Download video HTTP ${vidRes.status}`);
  const buffer = Buffer.from(await vidRes.arrayBuffer());
  const filename = `${videoId}.mp4`;

  // 1. Primary: Qu.ax
  try {
    const form = new FormData();
    form.append("files[]", new Blob([buffer], { type: "video/mp4" }), filename);
    const upRes = await fetch("https://qu.ax/upload.php", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30000),
    });
    const upJson = await upRes.json();
    const qUrl = upJson?.files?.[0]?.url;
    if (upJson?.success && qUrl) {
      return { url: qUrl, size: buffer.length, provider: "qu.ax" };
    }
  } catch (_) {}

  // 2. Fallback: Tmpfiles.org
  try {
    const form = new FormData();
    form.append("file", new Blob([buffer], { type: "video/mp4" }), filename);
    const upRes = await fetch("https://tmpfiles.org/api/v1/upload", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30000),
    });
    const upJson = await upRes.json();
    const tUrl = upJson?.data?.url;
    if (upJson?.status === "success" && tUrl) {
      return {
        url: tUrl.replace("https://tmpfiles.org/", "https://tmpfiles.org/dl/"),
        size: buffer.length,
        provider: "tmpfiles.org",
      };
    }
  } catch (_) {}

  throw new Error("Gagal upload video ke CDN eksternal");
}

async function ytApkDownload(urlOrId, opts = {}) {
  const videoId = extractVideoId(urlOrId);
  if (!videoId) {
    return { status: false, creator: "VamxAPI", message: "Invalid YouTube URL or Video ID" };
  }

  let data = await fetchPlayer(videoId, true);
  if (data.playabilityStatus?.status !== "OK") {
    data = await fetchPlayer(videoId, false);
  }

  if (data.playabilityStatus?.status !== "OK") {
    return {
      status: false,
      creator: "VamxAPI",
      message: data.playabilityStatus?.reason || "Video unavailable",
    };
  }

  const vd = data.videoDetails || {};
  const sd = data.streamingData || {};

  const muxed = (sd.formats || [])
    .filter((f) => f.url)
    .map((f) => ({
      itag: f.itag,
      quality: f.qualityLabel || f.quality,
      mimeType: f.mimeType,
      sizeBytes: f.contentLength ? Number(f.contentLength) : null,
      url: f.url,
    }));

  const adaptive = (sd.adaptiveFormats || []).filter((f) => f.url);
  const videoOnly = adaptive
    .filter((f) => f.mimeType?.startsWith("video/"))
    .map((f) => ({
      itag: f.itag,
      quality: f.qualityLabel || f.quality,
      fps: f.fps || null,
      mimeType: f.mimeType,
      sizeBytes: f.contentLength ? Number(f.contentLength) : null,
      url: f.url,
    }));

  const audioOnly = adaptive
    .filter((f) => f.mimeType?.startsWith("audio/"))
    .map((f) => ({
      itag: f.itag,
      quality: f.audioQuality || null,
      bitrate: f.bitrate || null,
      mimeType: f.mimeType,
      sizeBytes: f.contentLength ? Number(f.contentLength) : null,
      url: f.url,
    }));

  let cdn = null;
  if (opts.cdn !== false && muxed.length > 0 && muxed[0].url) {
    try {
      cdn = await uploadVideoToCdn(muxed[0].url, VR_UA, vd.videoId || videoId);
    } catch (e) {
      cdn = { error: e.message };
    }
  }

  return {
    status: true,
    creator: "VamxAPI",
    result: {
      videoId: vd.videoId,
      title: vd.title,
      author: vd.author,
      channelId: vd.channelId,
      durationSeconds: Number(vd.lengthSeconds || 0),
      viewCount: Number(vd.viewCount || 0),
      thumbnail: vd.thumbnail?.thumbnails?.slice(-1)[0]?.url || null,
      cdnUrl: cdn?.url || null,
      cdnSize: cdn?.size || null,
      muxed,
      videoOnly,
      audioOnly,
    },
  };
}

if (require.main === module) {
  const input = process.argv[2] || "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
  ytApkDownload(input)
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error(JSON.stringify({ status: false, creator: "VamxAPI", error: err.message }, null, 2));
      process.exit(1);
    });
}

module.exports = { ytApkDownload };
