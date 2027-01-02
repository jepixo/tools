/* A studio's projects in the cloud. Saving sends the files the server does not have yet and then the project itself;
   opening fetches only what this browser does not already hold. The server is worker/. */
import { bundle, type Studio } from '../tools/media/pack';
import { all, copyOf, read, receive, unpack, type Kind, type Meta } from '../tools/media/vault';
import { load } from './account';

/** The same as the server's: larger files go up in parts of this size. */
const PART = 50 * 1024 ** 2;
export interface Remote { id: string; kind: Kind; name: string; version: number; size: number; updated: number }

const SAY: Record<string, string> = {
  'sign-in': 'Sign in on the home page to use cloud storage.', unverified: 'This email address is not confirmed yet.', plan: 'Saving to the cloud needs a paid plan.',
  full: 'Your cloud storage is full.', 'too-large': 'This project is too large to save.',
};
export class CloudError extends Error { constructor(readonly code: string, readonly status = 0) { super(SAY[code] ?? 'The cloud could not be reached. Try again.'); } }

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await (await load()).token(); if (!token) throw new CloudError('sign-in');
  const got = await fetch(`/api/${path}`, { ...init, headers: { ...init.headers, authorization: `Bearer ${token}` } }).catch(() => { throw new CloudError('network'); });
  if (!got.ok) throw new CloudError(((await got.json().catch(() => ({}))) as { error?: string }).error ?? 'server', got.status);
  return got;
}
const json = async <T>(path: string, init?: RequestInit) => { const got = await api(path, init); if (!got.headers.get('content-type')?.includes('json')) throw new CloudError('server'); return got.json() as Promise<T>; };

export const request = <T>(path: string, init?: RequestInit) => json<T>(path, init);
export const download = (path: string) => api(path);

/** A file's name on the server, which takes no slashes. */
const fileUrl = (id: string) => `files/${encodeURIComponent(encodeURIComponent(id))}`;

/** Which version of each project this browser last saw, and how its own copy was dated then. */
type Seen = Record<string, { version: number; changed: number }>;
const KEY = 'jpxo_cloud';
const seen = (): Seen => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Seen; } catch { return {}; } };
const note = (id: string, to: Seen[string] | null) => { const s = seen(); if (to) s[id] = to; else delete s[id]; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage is blocked */ } };

export const list = async (kind: Kind) => (await json<Remote[]>('projects')).filter((p) => p.kind === kind);
export async function forget(id: string) { await api(`projects/${encodeURIComponent(id)}`, { method: 'DELETE' }); note(id, null); }

export async function sendFile(id: string, file: Blob) {
  if (file.size <= PART) { await api(fileUrl(id), { method: 'PUT', body: file }); return; }
  const at = fileUrl(id), { upload } = await json<{ upload?: string }>(`${at}/parts?size=${file.size}`, { method: 'POST' }); if (!upload) return;
  const sent = [];
  for (let n = 1, from = 0; from < file.size; n++, from += PART) sent.push(await json(`${at}/parts/${n}?upload=${encodeURIComponent(upload)}`, { method: 'PUT', body: file.slice(from, from + PART) }));
  await api(`${at}/parts?upload=${encodeURIComponent(upload)}`, { method: 'POST', body: JSON.stringify(sent) });
}

/**
 * Sends a project up. If the cloud has a newer one than this browser has seen, nothing is overwritten: this one goes
 * up as a copy beside it, and `copied` is its name.
 */
export async function save(id: string, say: (what: string) => void = () => undefined, keepBoth = true): Promise<{ copied?: string }> {
  const project = await read(id); if (!project) throw new Error('This project is gone');
  const { backs: _, from: _from, ...meta } = project.meta;
  const there = new Set((await json<{ id: string }[]>('files')).map((f) => f.id)), wanted = Object.keys(meta.files).filter((f) => project.files.has(f));
  const missing = wanted.filter((f) => !there.has(encodeURIComponent(f)));
  for (const [i, f] of missing.entries()) { say(`Uploading ${i + 1} of ${missing.length}…`); await sendFile(f, project.files.get(f)!); }
  say('Uploading…');
  const form = new FormData();
  form.set('meta', JSON.stringify({ kind: meta.kind, name: meta.name, base: seen()[id]?.version ?? 0, files: wanted.map((f) => encodeURIComponent(f)) }));
  // Only files that are really here are promised, so opening never asks for one that was never sent.
  form.set('data', bundle({ ...meta, files: Object.fromEntries(wanted.map((f) => [f, meta.files[f]])) } as Meta & { kind: Studio }, project.body, []));
  try {
    const { version } = await json<{ version: number }>(`projects/${encodeURIComponent(id)}`, { method: 'PUT', body: form });
    note(id, { version, changed: meta.changed }); return {};
  } catch (e) {
    if (!(e instanceof CloudError && e.status === 409) || !keepBoth) throw e;
    const copied = `${meta.name || 'Untitled'} (this device)`;
    await save(await copyOf(id, copied), say); return { copied };
  }
}

/** Brings a cloud project into this browser and gives back its id. Changes here that never went up are kept as a copy. */
export async function open(remote: Remote, say: (what: string) => void = () => undefined): Promise<{ id: string; copied?: string }> {
  const { id } = remote, local = (await all(remote.kind)).find((m) => m.id === id), was = seen()[id];
  if (local && was?.version === remote.version) return { id };
  let copied: string | undefined;
  if (local && local.changed !== was?.changed) { copied = `${local.name || 'Untitled'} (this device)`; await copyOf(id, copied); }
  say('Downloading…');
  const got = await api(`projects/${encodeURIComponent(id)}`), version = Number(got.headers.get('x-version'));
  const { meta, body } = await unpack(await got.blob());
  const stored = await receive({ ...meta, id }, body, async (f) => { say('Downloading files…'); return (await api(fileUrl(f))).blob(); });
  note(id, { version, changed: stored.changed });
  return { id, copied };
}

/** Projects go up by themselves a little after they were last stored here. */
const due = new Map<string, number>(), stuck = new Set<string>();
export function autoSave(id: string, kind: Kind, tell: (problem: string) => void) {
  clearTimeout(due.get(id)); if (stuck.has(id)) return;
  due.set(id, window.setTimeout(() => void (async () => {
    const local = (await all(kind)).find((m) => m.id === id); if (!local || seen()[id]?.changed === local.changed) return;
    try { await save(id, undefined, false); }
    catch (e) {
      console.warn('Could not sync the project', e);
      // A newer copy elsewhere, no plan or no room will not mend by trying again, so it is said once.
      if (e instanceof CloudError && e.status && e.status < 500) { stuck.add(id); tell(e.status === 409 ? 'This project is newer in the cloud. Open it from Projects, under In the cloud.' : e.message); }
    }
  })(), 6000));
}
