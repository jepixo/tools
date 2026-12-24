import type { ToolDefinition } from '../types/tool';

const FILLER = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'for', 'and', 'or', 'my', 'me', 'is', 'as', 'with', 'from', 'into', 'by', 'how', 'make', 'file', 'online', 'tool']);
const words = (t: ToolDefinition) => new Set([t.name, ...t.keywords, ...t.phrases].join(' ').toLowerCase().split(/[^a-z0-9]+/).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w)).filter((w) => w.length > 1 && !FILLER.has(w)));

/**
 * How alike two tools are, 0 to about 1.3. Words they share count by rarity, so "crop" ties two tools together
 * and "pdf" barely does; a shared category settles the rest.
 */
export function similarity(tools: ToolDefinition[]): (a: ToolDefinition, b: ToolDefinition) => number {
  const bags = new Map(tools.map((t) => [t.id, words(t)])), seen = new Map<string, number>();
  for (const bag of bags.values()) for (const w of bag) seen.set(w, (seen.get(w) ?? 0) + 1);
  const worth = (w: string) => Math.log(tools.length / (seen.get(w) ?? 1)) ** 2;
  const total = (bag: Set<string>) => [...bag].reduce((n, w) => n + worth(w), 0) || 1;
  return (a, b) => {
    const x = bags.get(a.id), y = bags.get(b.id); if (!x || !y) return 0;
    let shared = 0; for (const w of x) if (y.has(w)) shared += worth(w);
    return shared / Math.sqrt(total(x) * total(y)) + (a.category === b.category ? 0.3 : 0);
  };
}
