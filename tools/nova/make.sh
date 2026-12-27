#!/usr/bin/env bash
# Собирает видео с Новой: script.json -> голос -> кадры -> out.mp4
# С двумя ведущими и съёмкой: ./make.sh whatif/sun.json whatif/sun.clips.json папка_с_исходниками
set -euo pipefail
cd "$(dirname "$0")"
SCRIPT="${1:-script.json}"
mkdir -p models
K=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
S=https://github.com/k2-fsa/sherpa-onnx/releases/download
get(){ [ -f "$1" ] || { curl -fL -o "$1.part" "$2"; mv "$1.part" "$1"; }; }
pack(){ [ -d "models/$1" ] || { curl -fL -o models/pack.tbz "$2/$1.tar.bz2"; mkdir -p models/tmp; tar xjf models/pack.tbz -C models/tmp --no-same-owner; mv "models/tmp/$1" "models/$1"; rm -f models/pack.tbz; rmdir models/tmp; }; }
get models/kokoro.onnx $K/kokoro-v1.0.onnx
get models/voices.bin $K/voices-v1.0.bin
pack sherpa-onnx-pocket-tts-int8-2026-01-26 $S/tts-models
pack sherpa-onnx-whisper-base.en $S/asr-models
if [ ! -f venv/ok2 ]; then
  python3 -m venv venv
  venv/bin/pip -q install kokoro-onnx==0.7.0 sherpa-onnx==2.0.4 onnx soundfile numpy librosa praat-parselmouth
  touch venv/ok2
fi
venv/bin/python voice.py "$SCRIPT" 2> voice.log || { tail -20 voice.log; exit 1; }
if [ -n "${2:-}" ]; then python3 clips.py "$2" "$3"; else rm -rf clips; fi   # съёмка: спецификация и папка с исходниками
rm -rf fr
pids=(); for w in 0 1 2 3; do node render.js "" $w 4 & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -y -loglevel error -framerate 30 -i fr/%05d.jpg -i voice.wav \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -crf 16 -preset medium -c:a aac -b:a 192k -ar 48000 \
  -af loudnorm=I=-15:TP=-1.5 -movflags +faststart out.mp4
echo "Готово: $PWD/out.mp4"
