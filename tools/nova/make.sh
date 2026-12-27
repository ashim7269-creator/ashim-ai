#!/usr/bin/env bash
# Собирает видео с персонажем Nova: голос -> кадры -> out.mp4
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p models
B=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
get(){ [ -f "$1" ] || { curl -fL -o "$1.part" "$2"; mv "$1.part" "$1"; }; }
get models/kokoro.onnx $B/kokoro-v1.0.onnx
get models/voices.bin $B/voices-v1.0.bin
if [ ! -f venv/ok ]; then
  python3 -m venv venv
  venv/bin/pip -q install kokoro-onnx==0.7.0 onnx soundfile numpy
  touch venv/ok
fi
venv/bin/python voice.py
rm -rf fr
pids=(); for w in 0 1 2; do node render.js "" $w 3 & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -y -loglevel error -framerate 30 -i fr/%05d.jpg -i voice.wav \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -crf 15 -preset medium -c:a aac -b:a 192k -ar 48000 \
  -af loudnorm=I=-15:TP=-1.5 -movflags +faststart out.mp4
echo "Готово: $PWD/out.mp4"
