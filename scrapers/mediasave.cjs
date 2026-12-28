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
 * MediaSave Multi-Platform Video Downloader Scraper (X, Instagram, Facebook, TikTok)
 * Source: https://mediasave.site/
 * Author: Vamz Spectre (VamxAPI)
 *
 * Usage:
 *   curl -sL "https://code.vamxapi.my.id/snippet/raw/mediasave" -o mediasave.js
 *   node mediasave.js "https://vt.tiktok.com/ZS6e6k5jF/"
 */

const BASE_URL = "https://mediasave.site";

const DEFAULT_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function getSession() {
  const res = await fetch(`${BASE_URL}/`, {
    method: "GET",
    headers: {
      "User-Agent": DEFAULT_UA,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!res.ok) {
    throw new Error(`Gagal membuka sesi MediaSave (HTTP ${res.status})`);
  }

  const html = await res.text();
  const csrfMatch = html.match(/<meta\s+name="csrf-token"\s+content="([^"]+)"/i);
  const csrfToken = csrfMatch ? csrfMatch[1] : "";

  const setCookies = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : [res.headers.get("set-cookie") || ""];
  const cookieHeader = setCookies
    .map((c) => String(c).split(";")[0].trim())
    .filter(Boolean)
    .join("; ");

  if (!csrfToken || !cookieHeader) {
    throw new Error("Gagal mendapatkan CSRF token atau cookie sesi MediaSave.");
  }

  return { csrfToken, cookieHeader };
}

async function resolveMedia(targetUrl) {
  const cleanUrl = String(targetUrl || "").trim();
  if (!cleanUrl) {
    throw new Error('Parameter URL wajib diisi. Contoh: node mediasave.js "https://vt.tiktok.com/ZS6e6k5jF/"');
  }

  const { csrfToken, cookieHeader } = await getSession();

  const res = await fetch(`${BASE_URL}/api/resolve`, {
    method: "POST",
    headers: {
      "User-Agent": DEFAULT_UA,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-CSRF-Token": csrfToken,
      Cookie: cookieHeader,
      Origin: BASE_URL,
      Referer: `${BASE_URL}/`,
    },
    body: JSON.stringify({ url: cleanUrl }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.success) {
    throw new Error(data?.message || `Gagal memproses URL di MediaSave (HTTP ${res.status})`);
  }

  const formats = (Array.isArray(data.formats) ? data.formats : []).map((f) => ({
    ...f,
    download_url:
      f.download_url && f.download_url.startsWith("/")
        ? `${BASE_URL}${f.download_url}`
        : f.download_url,
  }));

  return {
    status: true,
    creator: "VamxAPI",
    platform: data.platform || null,
    mediaType: data.media_type || null,
    title: data.title || null,
    author: data.author || null,
    duration: data.duration || null,
    thumbnail: data.thumbnail || null,
    formats,
  };
}

// CLI Runner
if (require.main === module) {
  (async () => {
    const input = process.argv[2];
    if (!input) {
      console.log(
        JSON.stringify(
          {
            status: false,
            error: 'Parameter URL wajib diisi. Contoh: node mediasave.js "https://vt.tiktok.com/ZS6e6k5jF/"',
          },
          null,
          2
        )
      );
      process.exit(1);
    }

    try {
      const result = await resolveMedia(input);
      console.log(JSON.stringify(result, null, 2));
    } catch (err) {
      console.log(JSON.stringify({ status: false, error: err.message }, null, 2));
      process.exit(1);
    }
  })();
}

module.exports = { resolveMedia };
