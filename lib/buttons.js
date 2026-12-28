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

/** Helper pembuat tombol native-flow (interaktif) */
const mk = (name, params, label, cmd) => ({ name, buttonParamsJson: JSON.stringify(params), _label: label, _cmd: cmd });

export const btn = {
  /** Tombol balasan cepat — saat ditekan, `id` dikirim sebagai pesan/command */
  reply: (text, id) => mk('quick_reply', { display_text: text, id }, text, id),
  /** Tombol link */
  url: (text, url) => mk('cta_url', { display_text: text, url, merchant_url: url }, text, url),
  /** Tombol salin teks (mis. kode pairing) */
  copy: (text, code) => mk('cta_copy', { display_text: text, id: 'copy', copy_code: code }, text, code),
  /** Tombol pilihan (popup list). sections: [{ title, rows: [{ title, description, id }] }] */
  list: (title, sections) => mk(
    'single_select',
    {
      title,
      sections: sections.map((s) => ({
        title: s.title,
        rows: s.rows.map((r) => ({ header: r.header || '', title: r.title, description: r.description || '', id: r.id }))
      }))
    },
    title,
    sections.flatMap((s) => s.rows.map((r) => `${r.title} → ${r.id}`)).join('\n')
  )
};
