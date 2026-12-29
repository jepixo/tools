// Makes sculpt.wasm from the C files here. Needs clang 16 or later and wasm-ld. The result is in the repository, so nobody else needs them.
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
execFileSync(process.env.CLANG ?? 'clang', ['--target=wasm32', '-O3', '-ffast-math', '-fno-math-errno', '-msimd128', '-mbulk-memory', '-mnontrapping-fptoint', '-msign-ext', '-nostdlib', '-fno-builtin-memcpy', '-fno-builtin-memset', '-Wall', '-Wno-unused-function', '-Wno-incompatible-pointer-types-discards-qualifiers',
  '-Wl,--no-entry', '-Wl,--export-memory', '-Wl,--allow-undefined', '-Wl,--max-memory=4294967296', '-Wl,-z,stack-size=1048576', '-Wl,--strip-all', '-Wl,--lto-O3', '-flto', '-o', join(here, 'sculpt.wasm'), join(here, 'sculpt.c')], { stdio: 'inherit' });
