import { useSyncExternalStore } from 'react';

export interface Who { uid: string; name: string; email: string; photo: string }
export type Fire = typeof import('./firebase');
/** `fire` is there once the sign-in library is, and then `who` is known. */
export interface Account { who: Who | null; fire: Fire | null; failed: boolean }

/** Set while someone is signed in here, so only they load the sign-in library on arrival. */
const SIGNED = 'jpxo_signed_in';
/** The address a link was last sent to, so opening the link does not ask for it again. */
const MAIL = 'jpxo_signin_email';
const read = (key: string) => { try { return localStorage.getItem(key) ?? ''; } catch { return ''; } };
const write = (key: string, value: string) => { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch { /* storage is blocked */ } };

/** The address the page was opened with, while it is a sign-in link from an email that has not been used. */
let link = /[?&]mode=signIn(&|$)/.test(location.search) && /[?&]oobCode=/.test(location.search) ? location.href : '';
export const pendingLink = () => link;
export const sentTo = () => read(MAIL);

let state: Account = { who: null, fire: null, failed: false };
const subs = new Set<() => void>();
const set = (to: Partial<Account>) => { state = { ...state, ...to }; subs.forEach((f) => f()); };
export const useAccount = () => useSyncExternalStore((on) => { subs.add(on); return () => { subs.delete(on); }; }, () => state);

let loading: Promise<Fire> | undefined;
export function load(): Promise<Fire> {
  return loading ??= import('./firebase').then((fire) => new Promise<Fire>((done) => {
    set({ failed: false });
    fire.watch((who) => { write(SIGNED, who ? '1' : ''); set({ who, fire }); done(fire); });
  })).catch((e: unknown) => { loading = undefined; set({ failed: true }); throw e; });
}
if (read(SIGNED)) void load().catch((e) => console.warn('Could not load sign-in', e));

export async function sendLink(email: string, language: string) {
  await (await load()).sendLink(email, language);
  write(MAIL, email);
}

/** Takes the code out of the address: it works once, and a reload must not try it again. */
const spend = () => { link = ''; history.replaceState(history.state, '', location.pathname + location.hash); };
let finishing: Promise<void> | undefined;
export function finishLink(email: string): Promise<void> {
  return finishing ??= (async () => {
    const used = link; if (!used) return;
    try { await (await load()).openLink(email, used); write(MAIL, ''); spend(); }
    catch (e) {
      // A mistyped address can be typed again; a spent or old link cannot be used at all.
      if (/action-code/.test((e as { code?: string }).code ?? '')) spend();
      throw e;
    }
  })().finally(() => { finishing = undefined; });
}
