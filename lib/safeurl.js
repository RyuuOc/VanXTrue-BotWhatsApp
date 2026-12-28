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

import dns from 'dns/promises';
import net from 'net';

const privateV4 = (ip) => {
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
};
const privateIp = (ip) => (net.isIPv4(ip) ? privateV4(ip) : /^(::1|fc|fd|fe80)/i.test(ip) || /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.test(ip) && privateV4(ip.split(':').pop()));

/** Tolak alamat lokal / jaringan privat (anti-SSRF). Return URL object bila aman. */
export async function assertPublicUrl(input) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`); } catch { throw new Error('URL tidak valid'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('hanya http/https');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new Error('domain tidak ditemukan');
  if (addrs.some((a) => privateIp(a.address))) throw new Error('alamat lokal/privat diblokir');
  return u;
}
