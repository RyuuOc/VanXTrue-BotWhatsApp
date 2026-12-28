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
 * VidGap TikTok Video & Audio Downloader (Zero Dependencies - Native Fetch + WebSocket)
 * Author: Vamz Spectre / VamxAPI
 *
 * Download:
 *   curl -sL "https://code.vamxapi.my.id/snippet/raw/vidgap" -o vidgap.js
 *
 * Contoh Penggunaan CLI:
 *   node vidgap.js "https://www.tiktok.com/@tiktok/video/7106594312292453675"
 */

const VIDGAP_URL = "https://vidgap.com";
const NEXT_ACTION_QUEUE = "407f1387cd8ddaaabf3063f03867b77a12d5f8c15f";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

async function createPageSession() {
  const res = await fetch(`${VIDGAP_URL}/api/page-session`, {
    method: "POST",
    headers: {
      "User-Agent": UA,
      Origin: VIDGAP_URL,
      Referer: `${VIDGAP_URL}/`,
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Gagal membuat page session (HTTP ${res.status})`);
  const cookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const cookieStr = cookies.map((c) => c.split(";")[0]).join("; ");
  if (!cookieStr) throw new Error("Cookie vg_session tidak diterima dari vidgap.com.");
  return cookieStr;
}

async function enqueueTikTok(url, cookieStr) {
  const res = await fetch(`${VIDGAP_URL}/`, {
    method: "POST",
    headers: {
      "Next-Action": NEXT_ACTION_QUEUE,
      Accept: "text/x-component",
      "Content-Type": "text/plain;charset=UTF-8",
      Origin: VIDGAP_URL,
      Referer: `${VIDGAP_URL}/`,
      "User-Agent": UA,
      Cookie: cookieStr,
    },
    body: JSON.stringify([
      {
        vLink: url,
        agent: "Web",
        tab: "all",
        amplified: false,
        platform: "tiktok",
      },
    ]),
    signal: AbortSignal.timeout(15000),
  });

  const text = await res.text();
  const line1 = text.split("\n").find((l) => l.startsWith("1:"));
  if (!line1) throw new Error("Respon Next-Action dari vidgap.com tidak valid.");

  const parsed = JSON.parse(line1.slice(2));
  if (parsed.blocked) {
    throw new Error(`Request diblokir vidgap.com: ${parsed.reason || "blocked"}`);
  }
  return parsed;
}

function waitSocketResult(sessionId, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket("wss://socket.vidgap.com/socket.io/?EIO=4&transport=websocket");
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { ws.close(); } catch {}
      reject(new Error("Timeout menunggu hasil dari socket.vidgap.com."));
    }, timeoutMs);

    const finish = (fn, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { ws.close(); } catch {}
      fn(val);
    };

    ws.onmessage = (ev) => {
      const msg = String(ev.data);
      if (msg.startsWith("0")) {
        ws.send("40");
      } else if (msg === "2") {
        ws.send("3");
      } else if (msg.startsWith("40")) {
        ws.send(`42["authenticate",${JSON.stringify(sessionId)}]`);
      } else if (msg.startsWith("42")) {
        try {
          const [event, payload] = JSON.parse(msg.slice(2));
          if (event === "authenticate" && payload?.status !== "success") {
            finish(reject, new Error("Autentikasi socket vidgap.com gagal."));
          } else if (event === "retrieve-data") {
            const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
            finish(resolve, parsed);
          } else if (event === "error" || event === "queue-limit-exceeded") {
            finish(reject, new Error(`Socket error: ${event}`));
          }
        } catch (err) {
          finish(reject, err);
        }
      }
    };

    ws.onerror = () => {
      finish(reject, new Error("Koneksi WebSocket ke socket.vidgap.com gagal."));
    };
  });
}

async function scrape(tiktokUrl) {
  const cleanUrl = String(tiktokUrl || "").trim();
  if (!cleanUrl || !/tiktok\.com/i.test(cleanUrl)) {
    throw new Error("URL TikTok wajib disertakan. Contoh: https://www.tiktok.com/@tiktok/video/7106594312292453675");
  }

  const cookieStr = await createPageSession();
  const queueRes = await enqueueTikTok(cleanUrl, cookieStr);

  const toAbs = (u) => (u && u.startsWith("/") ? `${VIDGAP_URL}${u}` : u || null);

  const rawObj =
    queueRes.cached && queueRes.data
      ? queueRes.data
      : queueRes._id || queueRes.clientVideoURL || queueRes.hdVideoURL || queueRes.videoURL
      ? queueRes
      : queueRes.sessionId
      ? await waitSocketResult(queueRes.sessionId)
      : null;

  const unwrapped = rawObj?.data ?? rawObj;
  const item = Array.isArray(unwrapped) ? unwrapped[0] : unwrapped;

  if (!item || item.title === "#NO_CONTENT#") {
    throw new Error("Video tidak ditemukan atau tidak didukung oleh vidgap.com.");
  }

  return {
    status: true,
    source: "vidgap.com",
    result: {
      title: item.title || item.desc || "",
      author: item.author || item.username || null,
      duration: item.duration || null,
      views: item.views ?? null,
      likes: item.like_count ?? null,
      comments: item.comment_count ?? null,
      thumbnail: item.thumbnail || item.thumbnailOrigin || null,
      video_nowm: toAbs(item.clientVideoURL?.nonwm || item.videoURL || item.videoUrl),
      video_wm: toAbs(item.clientVideoURL?.wm || item.wmURL || item.wmUrl),
      video_hd: toAbs(item.clientVideoURL?.hd || item.hdVideoURL || item.hdUrl),
      audio: toAbs(item.audioURL || item.musicURL || item.musicUrl || item.music),
      images: Array.isArray(item.images) && item.images.length ? item.images : undefined,
    },
  };
}

if (require.main === module) {
  scrape(process.argv[2])
    .then((res) => console.log(JSON.stringify(res, null, 2)))
    .catch((err) => {
      console.error(JSON.stringify({ status: false, error: err.message }, null, 2));
      process.exit(1);
    });
}

module.exports = { scrape };
