#!/bin/sh
# Turns cloth.c into core.ts. Needs clang with its WebAssembly linker, and only when cloth.c changes.
set -e; cd "$(dirname "$0")"; out=$(mktemp)
clang --target=wasm32 -O3 -msimd128 -ffp-contract=off -nostdlib -fno-builtin-memset -fno-builtin-memcpy -Wl,--no-entry,--export=run,--export=lay,--export=finer,--export=facing,--export=at,--export=__heap_base,--import-memory,-z,stack-size=16384,--strip-all -o "$out" cloth.c
{ echo '/** `cloth.c` as WebAssembly. Made by `build.sh`, do not change it by hand. */'; printf "export const CORE = '%s';\n" "$(base64 -w0 "$out")"; } > core.ts; ls -l "$out" | awk '{ print $5 " bytes" }'; rm "$out"
