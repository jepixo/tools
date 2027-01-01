#!/bin/bash
# Turns paths.cpp and Recast into ../paths.wasm. Only needed when paths.cpp changes.
#   GODOT=path/to/godot (git clone --depth 1 -b 4.8-stable https://github.com/godotengine/godot)   and emcc 4.0.11 in PATH.
set -e; cd "$(dirname "$0")"; R=${GODOT:?where Godot is}/thirdparty/recastnavigation/Recast
emcc -std=c++17 -O2 -flto -msimd128 -DNDEBUG -fno-exceptions -fno-rtti -w -I"$R/Include" paths.cpp "$R"/Source/*.cpp -sSTANDALONE_WASM --no-entry -sALLOW_MEMORY_GROWTH -sINITIAL_MEMORY=4MB -sSTACK_SIZE=256KB -sMALLOC=emmalloc -sFILESYSTEM=0 -Wl,--gc-sections -Wl,--strip-all -o ../paths.wasm
ls -l ../paths.wasm | awk '{ print $5 " bytes" }'
