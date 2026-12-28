import React, { useEffect, useRef, useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Dial } from '../parts/Dial';
import { More } from '../parts/quick';
import { Bell } from './ring';
import './pomodoro.css';

type Stage = 'focus' | 'short' | 'long';
interface Rules { focus: number; short: number; long: number; rounds: number; auto: boolean; sound: boolean; notice: boolean }
const KEEP = 'jpxo_pomodoro', USUAL: Rules = { focus: 25, short: 5, long: 15, rounds: 4, auto: false, sound: true, notice: false };
const kept = (): Rules => {
  const out = { ...USUAL }; try { const s = JSON.parse(localStorage.getItem(KEEP) ?? '{}'); for (const k of ['focus', 'short', 'long', 'rounds'] as const) if (Number.isInteger(s[k]) && s[k] > 0 && s[k] <= 180) out[k] = s[k]; for (const k of ['auto', 'sound', 'notice'] as const) if (typeof s[k] === 'boolean') out[k] = s[k]; } catch { /* storage is off, or holds something else */ }
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') out.notice = false; return out;
};

/** Goes by the clock on the wall: however rarely a hidden tab gets to look, the time left is right, and the bell is on time. */
export const PomodoroTool: React.FC<ToolContextProps> = () => {
  const { t } = useI18n(), [rules, setRules] = useState(kept), [stage, setStage] = useState<Stage>('focus'), [round, setRound] = useState(1), [left, setLeft] = useState(() => rules.focus * 60_000), [ends, setEnds] = useState<number | null>(null), [done, setDone] = useState<Stage | null>(null);
  const bell = useRef<Bell>(undefined), waker = useRef<Worker>(undefined), running = ends !== null, sec = Math.ceil(left / 1000), name = (s: Stage) => t(`q.pom.${s}`);
  const begin = (ms: number) => { setLeft(ms); setEnds(Date.now() + ms); setDone(null); if (rules.sound) (bell.current ??= new Bell()).in(ms / 1000); waker.current ??= new Worker(new URL('./wake.worker.ts', import.meta.url), { type: 'module' }); waker.current.onmessage = () => look.current(); waker.current.postMessage(ms); };
  const halt = () => { setEnds(null); bell.current?.off(); waker.current?.postMessage(-1); };
  const go = (s: Stage, n = round) => { halt(); setDone(null); setStage(s); setRound(n); setLeft(rules[s] * 60_000); };
  const after = (): [Stage, number] => (stage === 'focus' ? [round >= rules.rounds ? 'long' : 'short', round] : ['focus', stage === 'long' ? 1 : round + 1]);
  const look = useRef(() => {}); look.current = () => {
    if (ends === null) return; const rest = ends - Date.now(); if (rest > 0) return setLeft(rest);
    const [next, n] = after(), ms = rules[next] * 60_000; setDone(stage); setStage(next); setRound(n); setLeft(ms); setEnds(null);
    if (rules.notice) try { new Notification(t('q.pom.over', { stage: name(stage) }), { body: t('q.pom.then', { stage: name(next), count: rules[next] }), tag: 'pomodoro' }); } catch { /* some phones allow these from a service worker alone */ }
    if (rules.auto) { setDone(null); setEnds(Date.now() + ms); if (rules.sound) (bell.current ??= new Bell()).in(ms / 1000, true); waker.current?.postMessage(ms); }
  };
  useEffect(() => { if (ends === null) return; const tick = () => look.current(), id = setInterval(tick, 250); document.addEventListener('visibilitychange', tick); return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); }; }, [ends]);
  useEffect(() => () => { bell.current?.close(); waker.current?.terminate(); }, []);
  // The time left stands in the tab's name while it runs.
  const plain = useRef(''); const clock = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  useEffect(() => { if (!running) return; plain.current = document.title; return () => { document.title = plain.current; }; }, [running]); useEffect(() => { if (running) document.title = `${clock} · ${name(stage)}`; }, [running, clock, stage]);
  const rule = (part: Partial<Rules>) => { const next = { ...rules, ...part }; setRules(next); try { localStorage.setItem(KEEP, JSON.stringify(next)); } catch { /* it stays for this visit */ } if (!running && part[stage as 'focus']) setLeft(next[stage] * 60_000); if (part.sound !== undefined && ends !== null) { if (part.sound) (bell.current ??= new Bell()).in((ends - Date.now()) / 1000); else bell.current?.off(); } };
  const number = (k: 'focus' | 'short' | 'long' | 'rounds', label: string) => <label className="field"><span className="field-label">{label}</span><input className="input" type="number" inputMode="numeric" min={1} max={180} defaultValue={rules[k]} onChange={(e) => { const n = Math.trunc(Number(e.target.value)); if (n >= 1 && n <= 180) rule({ [k]: n }); }} /></label>;
  const ask = async (on: boolean) => { if (on && typeof Notification !== 'undefined' && Notification.permission !== 'granted') on = (await Notification.requestPermission()) === 'granted'; rule({ notice: on && typeof Notification !== 'undefined' }); };
  return (
    <div className="field pom" style={{ gap: 14 }}>
      <div className="row pom-stages" role="group" aria-label={t('q.pom.stage')}>{(['focus', 'short', 'long'] as Stage[]).map((s) => <button key={s} type="button" className="btn-ghost btn-sm" aria-pressed={s === stage} onClick={() => go(s)}>{name(s)} · {rules[s]}</button>)}</div>
      <Dial seconds={sec} running={running} label={name(stage)} onWind={(s) => { halt(); setDone(null); setLeft(s * 1000); }} />
      <div className="pom-round" role="status">{done ? t('q.pom.over', { stage: name(done) }) : t('q.pom.round', { round, rounds: rules.rounds })}</div>
      <div className="row"><button type="button" className="btn" onClick={() => (running ? (setLeft(Math.max(1000, ends! - Date.now())), halt()) : begin(left))}>{t(running ? 'student.pause' : 'student.start')}</button><button type="button" className="btn-ghost" onClick={() => go(...after())}>{t('q.pom.skip')}</button></div>
      <More label={t('q.pom.settings')}><div className="grid-2">{number('focus', t('q.pom.min', { stage: name('focus') }))}{number('short', t('q.pom.min', { stage: name('short') }))}{number('long', t('q.pom.min', { stage: name('long') }))}{number('rounds', t('q.pom.rounds'))}</div>
        <div className="row"><label className="row"><input type="checkbox" checked={rules.sound} onChange={(e) => rule({ sound: e.target.checked })} /><span>{t('q.pom.sound')}</span></label><label className="row"><input type="checkbox" checked={rules.auto} onChange={(e) => rule({ auto: e.target.checked })} /><span>{t('q.pom.auto')}</span></label>{typeof Notification !== 'undefined' && <label className="row"><input type="checkbox" checked={rules.notice} onChange={(e) => void ask(e.target.checked)} /><span>{t('q.pom.notice')}</span></label>}</div></More>
    </div>
  );
};
