#!/bin/sh
# Makes the pictures of the itch.io page, itch/banner.png, embed.jpg and background.jpg, at the same time: sh scripts/itch/make.sh [--quick]
# Needs uv, and Chrome for the embed picture. The dragons are the cover's: run scripts/cover/make.sh once before, which makes them.
set -e
cd "$(dirname "$0")/../.."
export PYTHONUTF8=1
mkdir -p itch dist/itch
finish() { uv run -q --python 3.13 --with numpy --with scipy --with pillow --with fonttools --with brotli --with openimageio python scripts/itch/finish.py "$@"; }
banner() { uv run -q --python 3.13 --with bpy python scripts/itch/scene.py $1 > dist/itch/banner.log 2>&1 && finish banner itch/banner.png; }
# itch.io shows this one as large as it is, so it has the size of the game's window there: 1280x720
embed() { node scripts/art/gallery/shoot.mjs dist/itch/table.png "view=table&ids=vitrix-heron,mosshara-m4,cindra-m1,nocthra-m4,cindra-m6,vitrix-m4&zones=0,1,1,0,0,1" 1280 720 > dist/itch/embed.log 2>&1 && finish embed itch/embed.jpg; }
banner "$1" & A=$!
embed & B=$!
finish background itch/background.jpg & C=$!
wait $A; wait $B; wait $C
