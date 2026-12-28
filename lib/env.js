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

// Deteksi lingkungan: Termux (Android) atau panel/VPS biasa
export const isTermux = process.platform === 'android' || /com\.termux/.test(process.env.PREFIX || '') || !!process.env.TERMUX_VERSION;
export const platformLabel = isTermux ? 'Termux' : 'Panel';
