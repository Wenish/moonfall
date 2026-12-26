#!/bin/sh
# Makes the pictures of the itch.io page, itch/banner.png, embed.jpg and background.jpg, at the same time: sh scripts/itch/make.sh [--quick]
# Needs only uv. The dragons are the cover's: run scripts/cover/make.sh once before, which makes them.
set -e
cd "$(dirname "$0")/../.."
export PYTHONUTF8=1
mkdir -p itch dist/itch
finish() { uv run -q --python 3.13 --with numpy --with scipy --with pillow --with fonttools --with brotli --with openimageio python scripts/itch/finish.py "$@"; }
picture() { uv run -q --python 3.13 --with bpy python scripts/itch/scene.py "$1" $3 > "dist/itch/$1.log" 2>&1 && finish "$1" "$2"; }
picture banner itch/banner.png "$1" & A=$!
picture embed itch/embed.jpg "$1" & B=$!
finish background itch/background.jpg & C=$!
wait $A; wait $B; wait $C
