#!/usr/bin/env bash
# Recompile shaders/world/*.{vert,frag} into src/world/shaders.axle.
# Only needed when a shader changes: the result is committed, so building the
# project takes nothing but the Axle compiler.
#
# Usage:  tools/build_shaders.sh <path to glslang>
#         (https://github.com/KhronosGroup/glslang/releases; PYTHON overrides the interpreter)
set -euo pipefail
glslang="${1:?usage: tools/build_shaders.sh <path to glslang>}"
python="${PYTHON:-$(command -v python3 || command -v python)}"
cd "$(dirname "$0")/.."
"$python" vendor/smalt/tools/spirv_tables.py --glslang "$glslang" \
    --include shaders/world -I vendor/smalt/shaders \
    --out src/world/shaders.axle --class Shaders --visibility "pub(crate)" \
    --header shaders/world/header.txt --doc "Les étages compilés du monde animé." \
    "toon.vert:toonVert:Place et anime les sommets" \
    "toon.frag:toonFrag:La gouache : aplats et détail dessiné" \
    "sky.frag:sky:Le ciel peint, derrière tout" \
    "ink.frag:ink:Les contours à la plume" \
    "blur.frag:blur:Un flou dans une direction, pour la lueur" \
    "finish.frag:finish:Lueur, grain et bords"
