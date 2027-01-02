/* Who may open the studios. The server is what holds their code back (worker/gate.ts); this decides what to show. */
import { useEffect, useState } from 'react';
import { load, useAccount } from './account';
import { CloudError, request } from './cloud';

/** The studios themselves. The single-purpose tools built on the same engine stay free. */
export const PAID = new Set(['unified-studio', 'pdf-studio', 'image-studio', 'vector-studio', 'audio-studio', 'video-studio', '3d-studio', 'sculpt-studio', 'live-studio', 'document-studio', 'sheet-studio', 'slides-studio']);
/** Always on, except on this computer in a build or a dev server told otherwise, so that tests can reach the studios. */
export const LOCK = !!(window as { __jpxoLock?: boolean }).__jpxoLock || !(import.meta.env.VITE_STUDIO_LOCK === 'off' && location.hostname === 'localhost');

export type Access = 'checking' | 'yes' | 'signin' | 'plan' | 'offline';
/** The last answer, so that someone who has paid can work without a connection. */
const KEY = 'jpxo_paid';
const kept = (uid: string) => { try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { uid: string; until: number } | null; return !!k && k.uid === uid && k.until > Date.now(); } catch { return false; } };

export function useAccess(wanted: boolean): Access {
  const { who, fire, failed } = useAccount();
  const [got, setGot] = useState<{ uid: string; is: Access }>();
  useEffect(() => { if (wanted) void load().catch(() => undefined); }, [wanted]);
  useEffect(() => {
    if (!wanted || !who) { setGot(undefined); return; }
    let off = false; const uid = who.uid, tell = (is: Access) => { if (!off) setGot({ uid, is }); };
    void request<{ until: number }>('session', { method: 'POST' }).then(({ until }) => {
      try { localStorage.setItem(KEY, JSON.stringify({ uid, until })); } catch { /* storage is blocked */ }
      tell('yes');
    }).catch((e) => {
      console.warn('Could not check the plan', e);
      if (e instanceof CloudError && e.status === 402) { try { localStorage.removeItem(KEY); } catch { /* blocked */ } tell('plan'); }
      else tell(kept(uid) ? 'yes' : 'offline');
    });
    return () => { off = true; };
  }, [wanted, who?.uid]);
  if (failed) return 'offline';
  if (!fire) return 'checking';
  if (!who) return 'signin';
  return got?.uid === who.uid ? got.is : 'checking';
}

export type Plan = 'none' | 'pass' | 'basic' | 'plus' | 'pro';
const PLAN = 'jpxo_plan';
/** The plan of whoever is signed in, for showing only: it colours the mark in the ask box. The last one seen shows at once. */
export function usePlan(): Plan {
  const { who } = useAccount();
  const [plan, setPlan] = useState<Plan>('none');
  useEffect(() => {
    if (!who) { setPlan('none'); return; }
    let off = false; const uid = who.uid, now = (p: { plan: string; until: number }) => { if (!off) setPlan(p.until > Date.now() ? p.plan as Plan : 'none'); };
    try { const k = JSON.parse(localStorage.getItem(PLAN) ?? 'null') as { uid: string; plan: string; until: number } | null; if (k?.uid === uid) now(k); } catch { /* storage is blocked */ }
    void request<{ plan: string; paidUntil: number }>('me').then((me) => {
      const got = { plan: me.plan, until: me.paidUntil }; now(got);
      try { localStorage.setItem(PLAN, JSON.stringify({ uid, ...got })); } catch { /* storage is blocked */ }
    }).catch((e) => console.warn('Could not ask for the plan', e));
    return () => { off = true; };
  }, [who?.uid]);
  return plan;
}
