#!/usr/bin/env bash
set -euo pipefail

# Exécuter depuis la racine du dépôt, après le rendu Blender.
render_dir="${ZETA_RENDER_DIR:-/tmp/zeta-final}"
output="${1:-videos/selection/skieur.mp4}"

ffmpeg -hide_banner -y -framerate 12 -i "$render_dir/frame-%03d.png" \
  -filter_threads 4 \
  -vf "hqdn3d=1.5:1.2:2.5:2,tpad=stop_mode=clone:stop_duration=0.25,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" \
  -t 6 -an -c:v libx264 -threads 6 -preset medium -crf 19 -pix_fmt yuv420p \
  -movflags +faststart "$output"
