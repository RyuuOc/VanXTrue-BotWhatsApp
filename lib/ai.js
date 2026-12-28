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
import setting from '../setting.js';
import log from './log.js';
import { http, pickText } from './http.js';

export const hasKey = (k) => !!k && !/KAMU/i.test(k);
const history = new Map();   // memori percakapan (hanya untuk provider OpenAI-compatible)

/** AXAI: GET /api/ai/<endpoint>?prompt=...  (header x-api-key) */
async function axai(name, prompt, system) {
  const A = setting.api.axai;
  const r = await http.get(`${A.base}/api/ai/${A.endpoints[name] || name}`, {
    params: { prompt, ...(system ? { system } : {}) }, headers: { 'x-api-key': A.key }, timeout: 90000
  });
  if (r.status >= 400) throw new Error(`HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
  const t = pickText(r.data).trim();
  if (!t) throw new Error('respons kosong');
  return t;
}

/** Pollinations (endpoint baru gen.pollinations.ai). Key opsional. */
async function pollinations(prompt, system) {
  const key = setting.api.pollinations?.key;
  const r = await http.get(`https://gen.pollinations.ai/text/${encodeURIComponent(prompt.slice(0, 1500))}`, {
    params: { model: 'openai', ...(system ? { system } : {}), ...(key ? { key } : {}) },
    headers: key ? { Authorization: `Bearer ${key}` } : {}, responseType: 'text', transformResponse: (d) => d, timeout: 90000
  });
  if (r.status >= 400) throw new Error(`HTTP ${r.status} ${String(r.data).slice(0, 100)}`);
  const t = String(r.data || '').trim();
  if (!t) throw new Error('respons kosong');
  return t;
}

/** Endpoint OpenAI-compatible bebas (setting.ai.endpoint / apikey / model) — mis. endpoint lama atau layananmu sendiri */
async function openaiCompat(prompt, system, memKey) {
  const C = setting.ai;
  const past = history.get(memKey) || [];
  const messages = [{ role: 'system', content: system || C.systemPrompt }, ...past, { role: 'user', content: prompt }];
  const r = await http.post(C.endpoint, { model: C.model, messages }, {
    headers: { 'Content-Type': 'application/json', ...(C.apikey ? { Authorization: `Bearer ${C.apikey}` } : {}) }, timeout: C.timeoutMs || 60000
  });
  if (r.status >= 400) throw new Error(`HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 100)}`);
  const t = r.data?.choices?.[0]?.message?.content?.trim();
  if (!t) throw new Error('respons kosong');
  history.set(memKey, [...past, { role: 'user', content: prompt }, { role: 'assistant', content: t }].slice(-(C.maxHistory || 6) * 2));
  return t;
}

/** Daftar provider untuk satu command. `name` = nama endpoint AXAI (ai, coderai, gpt, ...) */
export function providersFor(name, memKey = 'x') {
  const list = [];
  if (hasKey(setting.api.axai.key)) list.push({ id: `axai:${name}`, run: (p, s) => axai(name, p, s) });
  if (name === 'ai') {   // fallback hanya untuk .ai biasa
    list.push({ id: 'pollinations', run: (p, s) => pollinations(p, s || setting.ai.systemPrompt) });
    if (setting.ai.endpoint) list.push({ id: 'openai-compat', run: (p, s) => openaiCompat(p, s, memKey) });
  }
  return list;
}

/** Coba provider berurutan. Return { text, tried:[{id, ok, ms, err}] } */
export async function askAI(name, prompt, { system, memKey } = {}) {
  const tried = [];
  for (const p of providersFor(name, memKey)) {
    const t0 = Date.now();
    try {
      const text = await p.run(prompt, system);
      tried.push({ id: p.id, ok: true, ms: Date.now() - t0 });
      return { text, tried };
    } catch (e) {
      tried.push({ id: p.id, ok: false, ms: Date.now() - t0, err: e.message });
      log.warn(`[ai] ${p.id}: ${e.message}`);
    }
  }
  return { text: '', tried };
}
