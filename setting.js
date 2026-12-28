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
 * ╭──────────────────────────────────────────────╮
 * │  VANXTRUE  ·  setting.js                     │
 * │  Semua pengaturan bot diubah di file ini.    │
 * ╰──────────────────────────────────────────────╯
 */
export default {
  // ───────── IDENTITAS ─────────
  botName: 'VanXtrue',
  version: '0.0.1',
  ownerName: 'XioNiV',
  owner: ['6281234567890'],          // GANTI: nomor owner XioNiV (tanpa +, boleh lebih dari satu). Bisa ditambah via .addowner
  prefix: ['.'],                     // boleh banyak: ['.', '!', '#']
  timezone: 'Asia/Jakarta',

  /**
   * MODE BOT (ganti lewat chat owner: .public .privat .gruponly .pvonly .self)
   *  public   → semua orang, di grup & chat pribadi
   *  privat   → hanya owner + admin bot (.addadmin)
   *  gruponly → semua orang, tapi hanya di grup
   *  pvonly   → semua orang, tapi hanya di chat pribadi
   *  self     → hanya owner
   * Owner selalu bisa memakai bot di mana saja.
   */
  mode: 'public',

  // ───────── PENAUTAN ─────────
  connection: {
    method: 'pairing',               // 'pairing' (default) | 'qr'
    number: '',                      // nomor bot utk pairing, cth: '6285xxxxxxxxx'. Kosong = ditanya di console panel
    browser: ['Ubuntu', 'Chrome', '22.04.4'],
    sessionDir: 'session',           // folder sesi bot utama
    allowSelfCommand: true           // pesan dari nomor bot sendiri (HP) tetap bisa jadi command
  },

  // ───────── GAYA PESAN: FORWARDED SALURAN ─────────
  channel: {
    name: 'VanXtrue',                                         // nama saluran yang tampil di label "diteruskan"
    link: 'https://whatsapp.com/channel/0029Vb9bleQ35fM4xLbGaZ31',
    jid: '',                                                  // kosong = otomatis diambil dari link saat bot online
    autoFollow: true,                                         // nomor bot (utama & jadibot) otomatis follow saluran
    serverMessageId: 100
  },
  ui: {
    adReply: true,                   // kartu kecil (thumbnail + judul) di atas pesan teks
    adTitle: '',                     // kosong = pakai nama bot
    adBody: 'Powered by XioNiV',
    // tema tabel / kotak
    theme: { top: '╭', side: '│', bottom: '╰', dash: '─', bullet: '✦', item: '◦' }
  },

  // ───────── BANNER ─────────  (ganti file di folder /assets sesuka hati)
  banner: {
    start: './assets/start.jpg',
    menu: './assets/menu.jpg',
    allmenu: './assets/allmenu.jpg',
    downloader: './assets/downloader.jpg',
    ai: './assets/ai.jpg',
    game: './assets/game.jpg',
    music: './assets/music.jpg',
    primbon: './assets/primbon.jpg',
    canvas: './assets/canvas.jpg',
    tools: './assets/tools.jpg',
    welcome: './assets/welcome.jpg',
    leave: './assets/leave.jpg'
  },
  music: {
    enabled: true,                   // kirim musik setelah .menu / .allmenu
    file: './assets/music.mp3'       // taruh file mp3 kamu di sini (kalau tidak ada, dilewati)
  },

  // ───────── KATEGORI MENU ─────────  (kategori = nama folder di /plugins)
  categories: {
    main: { label: 'Main', emoji: '🏠', banner: 'menu' },
    owner: { label: 'Owner', emoji: '👑', banner: 'menu' },
    downloader: { label: 'Downloader', emoji: '📥', banner: 'downloader' },
    tools: { label: 'Tools', emoji: '🧰', banner: 'tools' },
    information: { label: 'Information', emoji: '📰', banner: 'tools' },
    ai: { label: 'AI', emoji: '🤖', banner: 'ai' },
    bypass: { label: 'Bypass', emoji: '🔓', banner: 'tools' },
    sticker: { label: 'Stiker', emoji: '🖼', banner: 'canvas' },
    search: { label: 'Search', emoji: '🔎', banner: 'tools' },
    game: { label: 'Game', emoji: '🎮', banner: 'game' },
    music: { label: 'Music', emoji: '🎵', banner: 'music' },
    primbon: { label: 'Primbon', emoji: '🔮', banner: 'primbon' },
    canvas: { label: 'Canvas', emoji: '🎨', banner: 'canvas' }
  },

  // ───────── SECURITY ─────────  ('on' / 'off')
  security: {
    anticall: 'on',                  // tolak panggilan masuk
    antichatpv: 'off',               // blok pemakaian bot di chat pribadi oleh non-owner
    antichatov: 'on',                // anti chat overflow (pesan kepanjangan)
    antispam: 'on',                  // batasi spam command
    antibug: 'on',                   // anti pesan crash / bug (= antivirtex)
    antibot: 'off'                   // keluarkan bot lain dari grup (butuh bot jadi admin)
  },
  securityOptions: {
    anticall: { block: false },                                   // true = blok penelpon
    antichatpv: { action: 'warn' },                               // ignore | warn | block
    antichatov: { maxLength: 3000, action: 'warn' },              // ignore | warn | block
    antispam: { maxCommands: 5, perSeconds: 10, muteSeconds: 30 },
    antibot: { prefixes: ['BAE5', 'B1EY', 'NJX'] },               // awalan ID pesan khas bot lain (heuristik)
    antibug: {
      action: 'block',                                            // ignore | warn | block (block hanya di chat pribadi)
      maxPayload: 150000,                                         // ukuran JSON pesan maksimal
      maxMentions: 300,
      maxInvisible: 150,                                          // karakter tak terlihat / combining
      blockTypes: [
        'interactiveMessage', 'buttonsMessage', 'listMessage', 'templateMessage',
        'orderMessage', 'productMessage', 'paymentInviteMessage', 'requestPaymentMessage'
      ]
    }
  },

  // ───────── LOADING ─────────
  loading: {
    enabled: true,
    mode: 'react',                   // 'react' (reaksi emoji) | 'text' (pesan loading) | 'both'
    emoji: '⏳',
    doneEmoji: '✅',
    failEmoji: '❌',
    text: '⏳ _Sebentar ya, VanXtrue lagi memproses..._',
    doneText: '✅ _Selesai!_'
  },

  // ───────── WELCOME / LEAVE (grup) ─────────
  welcome: {
    enabled: true,
    welcome: '👋 Halo @{user}!\nSelamat datang di *{group}*.\nKetik *{prefix}menu* untuk melihat fitur bot.',
    leave: '🍂 Sayonara @{user}...\nSemoga ketemu lagi di lain waktu.'
  },

  // ───────── DOWNLOADER ─────────
  downloader: {
    maxFileMB: 100,                  // batas ukuran file yang dikirim
    maxQuality: 1080,                // kualitas video tertinggi yang dipilih otomatis
    maxImages: 10,                   // maksimal foto yang dikirim (slide)
    debug: false                     // true = log struktur data scraper ke console panel
  },

  // ───────── AI ─────────  (format OpenAI-compatible, ganti endpoint/key sesuka hati)
  ai: {
    endpoint: 'https://text.pollinations.ai/openai',
    apikey: '',
    model: 'openai',
    systemPrompt: 'Kamu adalah VanXtrue, asisten bot WhatsApp ramah buatan XioNiV. Jawab singkat, jelas, dan pakai bahasa pengguna.',
    maxHistory: 6,                   // jumlah giliran percakapan yang diingat per user
    timeoutMs: 60000
  },

  // ───────── API EKSTERNAL ─────────  (isi API key kamu)
  api: {
    axai: {                                    // https://api.axai.my.id  (header x-api-key)
      base: 'https://api.axai.my.id',
      key: 'XA_APIKEY_KAMU',
      // nama path per command. gemini & unliai = TEBAKAN pola, sesuaikan dgn dokumentasi API-mu
      endpoints: { ai: 'auto', coderai: 'ai-coder', gpt: 'gpt-5-nano', hapgeta: 'hapgeta', gemini: 'gemini', unliai: 'unliai' }
    },
    pollinations: { key: '' },                 // opsional: API key dari enter.pollinations.ai (fallback .ai gratis; tanpa key bisa kena limit)
    izzxd: { base: 'https://api.izzxd.my.id', key: 'APIKEY_KAMU' },   // human, picai, bypass, auralys
    virustotal: '',                            // API key VirusTotal (untuk .vtotal)
    removebg: '',                              // API key remove.bg (untuk .rbg)
    kodepos: 'https://kodepos.vercel.app/search/?q='   // untuk .scodepos / .ccodepos
  },

  // ───────── SUMBER BERITA (RSS) ─────────  (ganti bila feed berubah)
  news: {
    cnn: 'https://www.cnnindonesia.com/nasional/rss',
    cnbc: 'https://www.cnbcindonesia.com/news/rss',
    antara: 'https://www.antaranews.com/rss/terkini.xml',
    detikcom: 'https://news.detik.com/berita/rss',
    inews: 'https://www.inews.id/feed',
    kompastv: 'https://www.kompas.tv/rss',
    liputan6: 'https://feed.liputan6.com/rss/news',
    merdeka: 'https://www.merdeka.com/feed/',
    bmkg: 'https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json'
  },

  // ───────── STIKER BERSUARA (.saudio) ─────────
  saudio: {
    maxSeconds: 300,                 // durasi suara maksimal (dipakai penuh sesuai durasi video)
    maxVideoMB: 50                   // ukuran video/gambar maksimal yang diproses
  },

  // ───────── JADIBOT ─────────  (hanya ada di bot utama)
  jadibot: {
    enabled: true,
    max: 10,
    sessionDir: 'sessions/jadibot',
    pairTimeoutSec: 180              // batas waktu memasukkan kode pairing
  },

  // ───────── SEMUA PESAN ERROR (bebas diubah) ─────────
  // Variabel: {prefix} {cmd} {user} {name} {owner} {usage} {err} {suggest}
  messages: {
    cmdError: '❌ Waduh, command *{prefix}{cmd}* lagi error. Coba lagi nanti ya.',
    ownerOnly: '👑 Command ini khusus *Owner* ya, {user}.',
    groupOnly: '👥 Command ini cuma bisa dipakai di *grup*.',
    privateOnly: '💬 Command ini cuma bisa dipakai di *chat pribadi*.',
    adminOnly: '🛡 Command ini khusus *admin grup*.',
    botAdminOnly: '🤖 Jadikan bot sebagai *admin* dulu supaya command ini bisa dipakai.',
    mainOnly: '🖥 Fitur ini hanya tersedia di *bot utama*.',
    noLink: '🔗 Linknya mana, {user}?\nContoh: *{prefix}{cmd} {usage}*',
    invalidLink: '⚠️ Link tidak cocok untuk command ini.\nCoba pakai *{prefix}aio <link>* untuk semua platform.',
    noMedia: '😢 Media tidak ditemukan di link tersebut.',
    noAudio: '😢 Audio tidak tersedia untuk link ini.',
    tooBig: '📦 File terlalu besar (maks {max} MB).',
    dlFailed: '❌ Gagal mengunduh media. Coba lagi beberapa saat lagi.',
    noText: '✍️ Tulis pertanyaannya atau reply pesan.\nContoh: *{prefix}{cmd} {usage}*',
    aiFailed: '🤖 AI lagi tidak bisa menjawab. Coba lagi nanti ya.',
    typo: '🤔 Kayaknya command yang kamu maksud ini 👇',
    spam: '🚫 Pelan-pelan {user}, kamu terlalu cepat. Tunggu {sec} detik ya.',
    antiCall: '📵 Maaf, bot tidak menerima panggilan. Panggilanmu ditolak otomatis.',
    antiChatPv: '🔒 Bot tidak bisa dipakai di chat pribadi. Silakan pakai di grup.',
    antiChatOv: '📏 Pesanmu terlalu panjang dan diabaikan.',
    antiBug: '🛑 Pesan mencurigakan terdeteksi dan diabaikan.',
    modeBlocked: '',                 // kosong = bot diam saja saat mode tidak cocok
    jadibotNoNumber: '⚠️ Nomormu tidak terbaca. Coba chat dari akun yang bukan LID atau hubungi owner.',
    jadibotMax: '😵 Slot JadiBot penuh ({max}). Coba lagi nanti.',
    jadibotRunning: '✅ Kamu sudah jadi bot. Ketik *{prefix}jadibot stop* untuk berhenti.',
    jadibotCode: '🔑 *Kode Pairing:* {code}\n\nBuka WhatsApp › Perangkat tertaut › Tautkan dengan nomor telepon, lalu masukkan kode di atas.\n⏳ Berlaku {sec} detik.',
    jadibotConnected: '🎉 Berhasil! Nomormu sekarang jadi bot.\nCoba ketik *{prefix}menu* dari nomormu sendiri.',
    jadibotTimeout: '⌛ Waktu habis, kode pairing kedaluwarsa. Ketik *{prefix}jadibot* lagi.',
    jadibotStopped: '🛑 JadiBot dihentikan dan sesi dihapus.',
    jadibotNone: '🤷 Kamu belum jadi bot.',
    jadibotFailed: '❌ Gagal membuat kode pairing. Coba lagi.',
    modeChanged: '⚙️ Mode bot sekarang: *{mode}*',
    botOff: '',                      // kosong = bot diam saat dimatikan (.off)
    banned: '',                      // kosong = user yang diban diabaikan diam-diam
    botAfk: '😴 Bot lagi AFK{reason}.\nSejak {since}. Nanti ya!',
    noTarget: '👤 Tag, reply, atau tulis nomor targetnya.\nContoh: *{prefix}{cmd} @user*',
    noImage: '🖼 Kirim / reply *gambar* dengan caption *{prefix}{cmd}*.',
    noArg: '✍️ Isi dulu parameternya.\nContoh: *{prefix}{cmd} {usage}*',
    apiFailed: '❌ Layanan lagi bermasalah atau API key belum diisi. Coba lagi nanti.',
    needKey: '🔑 API key untuk fitur ini belum diisi di *setting.js*.',
    ffmpegMissing: '🎞 ffmpeg tidak ditemukan di server. Install ffmpeg dulu untuk fitur ini.'
  }
};
