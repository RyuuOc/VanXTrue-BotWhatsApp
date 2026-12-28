#!/data/data/com.termux/files/usr/bin/bash
# <==Jangan Hapus CREDIT, Hargai Creator.==>
# <===================================>
# Name: 𝙑𝙖𝙣𝙓𝙏𝙧𝙪𝙚
# Creator: 𝙓𝙞𝙤𝙉𝙞𝙑
# System: Plugin ESM
#
# Source: https://whatsapp.com/channel/0029Vb9bleQ35fM4xLbGaZ31
# Update di saluran Versi Terbaru di Channel gua.
# <===================================>
# <==Jangan Hapus CREDIT, Hargai Creator.==>

# Jalankan VanXtrue di Termux dengan auto-restart:  bash termux/start.sh
cd "$(dirname "$0")/.."
command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock   # cegah Android mematikan proses saat layar off
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=384}"      # hemat RAM HP; ubah bila perlu
while true; do
  node index.js
  code=$?
  echo "[termux] bot berhenti (kode $code). Mulai ulang dalam 5 detik... (Ctrl+C untuk berhenti)"
  sleep 5
done
