import { createContext } from 'react';

/** What a tool's drop area needs from the workspace: files taken there join the files panel and are ticked for the tool, and once there are files, a line about them stands in for the drop area. */
export interface Intake { add: (files: File[]) => void; /** Gives an attached file another name, without its ending. The renamed file takes its place. */ rename: (file: File, name: string) => File; note?: string; hint?: string; /** The open tool, and how it says that its settings now make it another one, or several. */ tool: string; become: (to?: Identity) => void }
/** `ids` are the tools it now is; empty if it only makes more `formats` under its own name. */
export interface Identity { ids: string[]; formats: number; preset: Record<string, unknown> }
export const IntakeContext = createContext<Intake | null>(null);

const JUNK = /^(\.|thumbs\.db$|desktop\.ini$)/i;
async function walk(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) return [await new Promise<File>((ok, no) => (entry as FileSystemFileEntry).file(ok, no))];
  const reader = (entry as FileSystemDirectoryEntry).createReader(), inside: FileSystemEntry[] = [];
  // A folder is handed out in batches until an empty one.
  for (;;) { const some = await new Promise<FileSystemEntry[]>((ok, no) => reader.readEntries(ok, no)); if (!some.length) break; inside.push(...some); }
  inside.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const out: File[] = []; for (const e of inside) if (!JUNK.test(e.name)) out.push(...await walk(e).catch(() => [])); return out;
}
/** Everything that was dropped, with folders opened up into the files inside them. Call it right in the drop event. */
export function droppedFiles(data: DataTransfer): Promise<File[]> {
  const files = [...data.files], entries = [...data.items].filter((i) => i.kind === 'file').map((i) => i.webkitGetAsEntry?.() ?? null);
  if (!entries.some((e) => e?.isDirectory)) return Promise.resolve(files);
  return Promise.all(entries.map((e, i) => (e ? walk(e).catch(() => []) : files[i] ? [files[i]] : []))).then((l) => l.flat());
}
