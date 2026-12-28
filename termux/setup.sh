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

# Setup VanXtrue di Termux (jalankan sekali):  bash termux/setup.sh
set -e
cd "$(dirname "$0")/.."

echo "==> Update paket Termux"
pkg update -y && pkg upgrade -y

echo "==> Pasang kebutuhan: nodejs, git (dependency Baileys), ffmpeg (.saudio), toolchain (build modul native)"
pkg install -y nodejs git ffmpeg libwebp python make clang pkg-config

echo "==> Node: $(node -v) | npm: $(npm -v)"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" || { echo "Node minimal v20. Jalankan: pkg install nodejs"; exit 1; }

echo "==> Pasang dependency (tanpa paket opsional yang tidak ada versi Android-nya)"
npm install --no-audit --no-fund --omit=optional
# canvas opsional (brat, .rbg, thumbnail, baca QR); kalau gagal, bot tetap jalan tanpa fitur itu
npm install --no-audit --no-fund --no-save @napi-rs/canvas || echo "!! @napi-rs/canvas gagal dipasang: fitur .brat/.bravid & baca QR nonaktif (bot tetap jalan)"

echo
echo "Selesai. Jalankan bot:  bash termux/start.sh"
echo "Tips: matikan 'Battery optimization' untuk Termux & jalankan 'termux-wake-lock' supaya bot tidak mati saat layar off."
