/** What the finer water needs from WebGPU: a device, and small programs over long lists of numbers. */
export interface Store { b: GPUBuffer; /** What one entry is, in WGSL. */ of: string }
export interface Kernel { pipe: GPUComputePipeline; group: GPUBindGroup }
let asked: Promise<GPUDevice | undefined> | undefined;
/** The device, or nothing where there is none. It is asked for once. */
export const deviceOf = (from: GPU | undefined = typeof navigator === 'undefined' ? undefined : navigator.gpu): Promise<GPUDevice | undefined> => (asked ??= (async () => {
  try { const a = await from?.requestAdapter({ powerPreference: 'high-performance' }); if (!a) return undefined; const { maxBufferSize, maxStorageBufferBindingSize, maxStorageBuffersPerShaderStage } = a.limits; if (maxStorageBuffersPerShaderStage < 8) return undefined;
    const d = await a.requestDevice({ requiredLimits: { maxBufferSize, maxStorageBufferBindingSize } }); void d.lost.then(() => { asked = undefined; }); return d; } catch { return undefined; }
})());

/** Numbers and programs that belong to one simulation. A program names the lists it uses, and gets just those. */
export class Kit {
  private stores = new Map<string, Store>(); private made: Kernel[] = []; bytes = 0; said = ''; readonly second: GPUBindGroupLayout;
  constructor(readonly d: GPUDevice, private head: string) { this.second = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } }] }); d.addEventListener('uncapturederror', this.hear); }
  private hear = (e: Event) => { const t = (e as GPUUncapturedErrorEvent).error.message; if (!this.said) console.error(t); this.said ||= t.slice(0, 300); };
  store(name: string, count: number, of: string, size: number, more = 0) { const b = this.d.createBuffer({ size: Math.max(16, count * size), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST | more }); this.bytes += count * size; this.stores.set(name, { b, of }); return b; }
  /** The same numbers under another name, so that a program can be given one list or the other, or see it as atomic. */
  also(name: string, b: GPUBuffer, of: string) { this.stores.set(name, { b, of }); }
  /** `code` has a function `main`, and marks what it writes to with a line like `// writes U, F`. `swap` gives other lists for some names. */
  kernel(code: string, size = '64', swap: Record<string, string> = {}): Kernel {
    const writes = new Set((code.match(/^\/\/ writes (.*)$/m)?.[1] ?? '').split(/,\s*/)), used = [...this.stores.keys(), ...Object.keys(swap)].filter((k, i, l) => l.indexOf(k) === i && new RegExp(`\\b${k}\\b`).test(code.replace(/^\/\/.*$/gm, ''))), names = used.map((k) => this.stores.get(swap[k] ?? k)!);
    const text = `${this.head}\n${used.map((k, i) => `@group(0) @binding(${i}) var<storage,${writes.has(k) || names[i].of.includes('atomic') ? 'read_write' : 'read'}> ${k}:array<${names[i].of}>;`).join('\n')}\n@group(1) @binding(0) var<uniform> Q:Params;\n${code.replace('fn main(', `@compute @workgroup_size(${size}) fn main(`)}`;
    const module = this.d.createShaderModule({ code: text }), first = this.d.createBindGroupLayout({ entries: used.map((k, binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type: writes.has(k) || names[binding].of.includes('atomic') ? 'storage' : 'read-only-storage' } })) });
    const pipe = this.d.createComputePipeline({ layout: this.d.createPipelineLayout({ bindGroupLayouts: [first, this.second] }), compute: { module, entryPoint: 'main' } }), k = { pipe, group: this.d.createBindGroup({ layout: first, entries: names.map((s, binding) => ({ binding, resource: { buffer: s.b } })) }) }; this.made.push(k); return k;
  }
  drop() { this.d.removeEventListener('uncapturederror', this.hear); new Set([...this.stores.values()].map((s) => s.b)).forEach((b) => b.destroy()); this.stores.clear(); }
}
