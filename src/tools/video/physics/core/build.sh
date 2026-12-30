#!/bin/bash
# Turns world.cpp and Jolt into ../world.wasm. Only needed when world.cpp or slide.h change.
#   GODOT=path/to/godot (git clone --depth 1 -b 4.8-stable https://github.com/godotengine/godot)   and emcc 4.0.11 in PATH.
set -e; cd "$(dirname "$0")"; here=$PWD; J=${GODOT:?where Godot is}/thirdparty/jolt_physics; O=${OBJ:-$(mktemp -d)}; mkdir -p "$O"
F="-ferror-limit=60 -std=c++17 ${OPT:--O2} -msimd128 -msse4.2 -ffp-contract=off -fno-exceptions -fno-rtti -ffunction-sections -fdata-sections -flto -DNDEBUG -DJPH_CROSS_PLATFORM_DETERMINISTIC -DJPH_OBJECT_LAYER_BITS=32 -DJPH_NO_DEBUG -I$J -w"
# Soft bodies, vehicles, ragdolls and what only draws or logs stay out where nothing asks for them: the linker drops them.
cd "$J"; find Jolt -name '*.cpp' | grep -v -e StateRecorderImpl -e DeterminismLog -e Renderer/ -e JobSystemThreadPool -e Hair/ -e Compute/ -e Shaders -e RegisterTypes | while read f; do o="$O/$(echo "$f" | tr / _).o"; [ "$o" -nt "$f" ] || echo "$f $o"; done | xargs -r -P "$(nproc)" -L1 sh -c 'emcc '"$F"' -c "$0" -o "$1"'
cd "$here"; emcc $F -c world.cpp -o "$O/world.o"
emcc ${OPT:--O2} -flto -msimd128 -sSTANDALONE_WASM --no-entry -sALLOW_MEMORY_GROWTH -sINITIAL_MEMORY=16MB -sSTACK_SIZE=1MB -sMALLOC=emmalloc -sFILESYSTEM=0 -fno-exceptions -fno-rtti -Wl,--gc-sections -Wl,--strip-all "$O"/*.o -o ../world.wasm
ls -l ../world.wasm | awk '{ print $5 " bytes" }'; gzip -9 -c ../world.wasm | wc -c
