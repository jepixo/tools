import type { HistoryEntry, ToolDefinition } from '../types/tool';
const KEY = 'jepixo_tools_history_v1';
export function loadHistory(): HistoryEntry[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function saveHistory(list: HistoryEntry[]) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ } }
export function record(list: HistoryEntry[], tool: ToolDefinition, query: string): HistoryEntry[] {
  const e: HistoryEntry = { id: `${Date.now()}-${tool.id}`, toolId: tool.id, toolName: tool.name, query: query.trim() || undefined, timestamp: Date.now() };
  return [e, ...list.filter((h) => h.toolId !== tool.id)].slice(0, 25);
}
