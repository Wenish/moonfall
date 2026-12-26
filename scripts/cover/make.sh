#!/bin/sh
# Makes cover.png from start to end: sh scripts/cover/make.sh [out.png]. About 90 seconds, or 40 once the creatures are there.
# Needs only uv: it fetches Blender (as the Python package bpy) and the rest. Add --quick to scene.py for a small draft.
set -e
cd "$(dirname "$0")/../.."
export PYTHONUTF8=1
OUT=${1:-cover.png} MADE=node_modules/.cache/creatures BLENDER="uv run -q --python 3.13 --with bpy python"
mkdir -p "$MADE/ply"
for id in cindra-wyvern vitrix-m6; do
  if [ ! -f "$MADE/ply/$id.ply" ]; then
    $BLENDER scripts/creatures/sculpt_all.py -- "$MADE" "$id"
    uv run -q --python 3.13 --with numpy --with scipy --with pillow --with xatlas python scripts/creatures/texture.py "$MADE" --card "$id"
  fi
done
$BLENDER scripts/cover/scene.py
uv run -q --python 3.13 --with numpy --with scipy --with pillow --with fonttools --with brotli --with openimageio python scripts/cover/title.py "$OUT"
