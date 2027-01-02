import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { IconArrowUpRight, IconBook2, IconMoon, IconPlus, IconSun, IconX } from '@tabler/icons-react';
import type { HistoryEntry, ToolCategory, ToolDefinition } from '../types/tool';
import { AccountPanel } from '../account/AccountPanel';
import { pendingLink, useAccount } from '../account/account';
import { usePlan } from '../account/access';
import { Face } from '../account/Face';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { LangMenu } from './LangMenu';
import { Belt } from './Belt';
import { CATEGORY_HUE, hueOf, ToolIcon } from './ToolIcon';
import { Scene } from './Scene';
import { Shelf, type ShelfProps } from './Shelf';
import { ToolStage, ToolView } from './ToolView';
import { idlePixels, tapPixels } from './pixels';
import { S } from './strings';
import { useTheme } from './theme';
import './home.css';

const hue = (t: ToolDefinition) => ({ '--hue': hueOf(t) }) as React.CSSProperties;
const useMedia = (q: string) => useSyncExternalStore((on) => { const mq = matchMedia(q); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on); }, () => matchMedia(q).matches);
const ago = (t: number) => {
  const m = Math.round((t - Date.now()) / 60000); const f = new Intl.RelativeTimeFormat(document.documentElement.lang || 'en', { numeric: 'auto', style: 'narrow' });
  return m > -60 ? f.format(m, 'minute') : m > -1440 ? f.format(Math.round(m / 60), 'hour') : f.format(Math.round(m / 1440), 'day');
};

const Sheet: React.FC<{ className: string; label: string; /** How much is in it. */ count?: string; onClose: () => void; children: React.ReactNode }> = ({ className, label, count, onClose, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={`sheet ${className}`} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet-in"><header><h2>{label}</h2>{count && <span className="sheet-count">{count}</span>}<button type="button" className="sheet-x" aria-label={S.close} onClick={onClose}><IconX size={22} /></button></header>{children}</div>
    </dialog>
  );
};

/** Runs `change`, then glides the shared pieces from where they were to where they now are. */
function glide(root: HTMLElement, change: () => void) {
  const parts = () => ['.landing-mark', '.t-tools', '.ask-name', '.ask-line', '.ask-box', '.landing-links button'].map((q) => root.querySelector<HTMLElement>(q));
  const was = parts().map((el) => el?.getBoundingClientRect()); change();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  parts().forEach((el, k) => {
    const a = was[k], b = el?.getBoundingClientRect(); if (!el || !a?.width || !b?.width) return;
    const timing = { duration: 650, easing: 'cubic-bezier(.76,0,.24,1)' };
    // These change width only, so they are resized rather than stretched.
    if (el.matches('.ask-box, .ask-line')) el.animate([{ marginLeft: `${a.left - b.left + parseFloat(getComputedStyle(el).marginLeft)}px` }, {}], timing);
    else el.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${el.matches('.ask-name') ? 1 : a.width / b.width})` }, { transformOrigin: '0 0', transform: 'none' }], timing);
  });
}

/** Tools that are mostly a canvas. On a phone everything around them gets small, as scrolling would fight with drawing. */
const ROOMY = new Set(['svg-editor', 'img-crop']);

export interface HomeProps {
  /** A tool is open, or files are attached: the page is the workspace rather than the landing page. */
  working: boolean; shelf: Pick<ShelfProps, 'files' | 'text' | 'textName' | 'onRemove' | 'onRemoveText' | 'onClear'>; onHome: () => void; onFiles: () => void;
  /** The tool ready to use in place, or nothing for the studios, which need the whole window. */
  stage: (t: ToolDefinition) => React.ReactNode;
  /** The tick boxes on the files for the tool in use. */
  ticks: (t: ToolDefinition) => ShelfProps['ticks'];
  /** The tool under the name its settings give it. */
  as: (t: ToolDefinition) => ToolDefinition;
  tool?: ToolDefinition; body?: React.ReactNode; related: ToolDefinition[]; onClose: () => void;
  /** The address asks for the list of all tools. */
  browsing: boolean; onBrowsed: () => void;
  /** The account page is over this one. */
  covered?: boolean;
  tools: ToolDefinition[]; results: ToolDefinition[]; searching: boolean; message: string; query: string; dragging: boolean; history: HistoryEntry[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  onQuery: (q: string) => void; onGo: () => void; onBrowse: () => void; onOpen: (t: ToolDefinition) => void; onClear: () => void;
}

export const Home: React.FC<HomeProps> = ({ working, as, tool, body, stage, ticks, related, onClose, browsing, onBrowsed, covered, shelf, onHome, onFiles, tools, results, searching, message, query, dragging, history, inputRef, onQuery, onGo, onBrowse, onOpen: openTool, onClear }) => {
  const { t: tr, locale } = useI18n();
  const [theme, setTheme] = useTheme();
  const plan = usePlan(), navigate = useNavigate();
  const [sheet, setSheet] = useState<'tools' | 'recents' | 'account' | null>(() => (pendingLink() ? 'account' : null));
  const { who } = useAccount(), accountName = tr(who ? 'shell.account.account' : 'shell.account.signIn');
  const [aimed, setAimed] = useState<ToolDefinition>();
  const root = useRef<HTMLDivElement>(null), word = useRef<HTMLSpanElement>(null);
  useEffect(() => idlePixels(word.current), []);
  useEffect(() => { if (browsing) setSheet('tools'); }, [browsing]);
  useEffect(() => { if (covered) setSheet(null); }, [covered]);
  const [away, setAway] = useState(working); // the belts and lights
  // Landing page to workspace: the belts and lights leave first, then everything else moves into place. Going back is the reverse.
  useLayoutEffect(() => {
    const el = root.current!, d = el.dataset, to = working ? 'files' : 'home', timers: number[] = [];
    if (!d.phase) { d.phase = to; return; }
    const later = (f: () => void, ms: number) => { timers.push(window.setTimeout(f, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms)); };
    if (working) {
      setAway(true); delete d.returning; if (d.phase === to) return; d.leaving = '';
      later(() => { d.arriving = ''; glide(el, () => { d.phase = to; delete d.leaving; }); later(() => delete d.arriving, 1500); }, 560);
    } else {
      delete d.leaving; delete d.arriving; if (d.phase !== to) glide(el, () => { d.phase = to; d.returning = ''; });
      later(() => setAway(false), 600);
    }
    return () => timers.forEach(clearTimeout);
  }, [working]);
  const byId = (id?: string) => tools.find((t) => t.id === id);
  // On the landing page, files left in the workspace wait behind a button; only typing starts a search there.
  const typed = !!query.trim(), asking = searching && (working || typed), held = shelf.files.length + (shelf.text ? 1 : 0);
  const best = asking && (!tool || typed) ? results[0] : undefined;
  // In the workspace one suggestion is always picked, the best one to begin with. Its scene plays; the others wait for a hover or a tap.
  const choosing = working && !tool, phone = useMedia('(max-width: 760px)'), wide = useMedia('(min-width: 1000px)'), list = choosing && asking ? (phone ? results : results.slice(0, 8)) : [];
  const [picked, setPicked] = useState<string>(), waiting = useRef(0), wasPicked = useRef(true);
  const pick = list.find((t) => t.id === picked) ?? list[0];
  useEffect(() => { setPicked(undefined); return () => clearTimeout(waiting.current); }, [best?.id, tool?.id]);
  const choose = (id: string, wait = 0) => { clearTimeout(waiting.current); waiting.current = window.setTimeout(() => setPicked(id), wait); };
  // With room for it, the picked tool itself runs beside the list. Only a click picks another one then, so passing over the list never swaps a tool that is in use.
  const running = pick && wide ? stage(pick) : null;
  const inUse = tool ?? (running ? pick : undefined);
  // With files in hand, an editor is offered as what it would do to them.
  const DO = ['unified-studio', 'pdf-studio', 'image-studio', 'svg-editor', 'audio-studio'] as const;
  const label = (t: ToolDefinition) => { const id = DO.find((d) => d === t.id); return id && choosing && shelf.files.length ? tr(`shell.do.${id}`) : t.name; };
  const now = pick ?? best ?? (tool ? undefined : byId(aimed?.id));
  // There the ask box waits behind a button.
  const roomy = !!tool && phone && ROOMY.has(tool.id), [chat, setChat] = useState(false);
  useEffect(() => setChat(false), [tool?.id, held]);
  useEffect(() => {
    if (!roomy || !chat) return;
    // The box starts below the edge, and the page must not scroll there to show it. Where the browser allows, the keyboard comes up over the page and only the box makes way for it.
    const keys = (navigator as { virtualKeyboard?: { overlaysContent: boolean } }).virtualKeyboard; if (keys) keys.overlaysContent = true;
    inputRef.current?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => { if (!(e.target as Element).closest('.landing-ask, .tool-ask')) setChat(false); };
    addEventListener('pointerdown', away, true); return () => { removeEventListener('pointerdown', away, true); if (keys) keys.overlaysContent = false; };
  }, [roomy, chat]);
  const close = () => { setSheet(null); if (browsing) onBrowsed(); };
  const onOpen = (t: ToolDefinition) => { setSheet(null); openTool(t); };
  const go = () => { if (pick) onOpen(pick); else if (tool && !typed) setSheet('tools'); else onGo(); };
  const row = (t: ToolDefinition, extra?: React.ReactNode, label = t.name) => <button key={t.id} type="button" className="sheet-row" style={hue(t)} onClick={() => onOpen(t)}><ToolIcon id={t.id} /><span>{label}</span>{extra}</button>;
  const cats = Object.keys(CATEGORY_HUE) as ToolCategory[];
  const studios = ['image-studio', 'audio-studio', 'video-studio', 'live-studio', '3d-studio', 'sculpt-studio', 'document-studio', 'sheet-studio', 'slides-studio'].map(byId).filter((t) => !!t);
  // What the menu lists: the studios on top, then each category. The other name of PDF Studio is left out.
  const shelves = cats.map((c) => ({ c, list: tools.filter((t) => t.category === c && !studios.includes(t) && t.id !== 'unified-studio') })), listed = studios.length + shelves.reduce((n, s) => n + s.list.length, 0);

  return (
    <div ref={root} className="landing" data-theme={theme} data-tool={tool ? '' : undefined} data-roomy={roomy ? (chat ? 'ask' : '') : undefined} data-one={held === 1 ? '' : undefined} data-empty={held ? undefined : ''} data-stage={pick && wide ? '' : undefined} data-picked={pick ? '' : undefined}>
      <div className="landing-mark" aria-hidden />
      <Belt tools={tools} match={best} away={away} onAim={setAimed} onOpen={onOpen} />
      <Shelf {...shelf} plain={roomy} ticks={inUse && ticks(inUse)} open={working} dark={theme === 'dark'} onRecents={() => setSheet('recents')} onAccount={() => setSheet('account')} />
      <button type="button" className="toolbox" aria-label={S.navTools} data-tip={S.navTools} data-tip-side="right" onClick={() => setSheet('tools')}><ToolIcon id="ui-toolkit" /></button>

      <h1 className="landing-title" aria-hidden={!!tool}>
        <span className="t-lead">{S.homeLead} <em>{S.homeMy}</em></span>{' '}
        <span ref={word} className="t-tools" onClick={(e) => tapPixels(e.currentTarget)} data-for={(inUse ?? now)?.slug}>TOOLs<i className="t-base" /></span>{' '}
        <span className="t-rest"><span className="t-in">{S.homeRest}</span></span>
      </h1>
      {working && <button type="button" className="logo-home" aria-label={S.navHome} onClick={onHome} />}
      <nav className="landing-links" aria-label={S.nav}>
        <button type="button" onClick={() => setSheet('tools')}>{S.navTools}<ToolIcon id="ui-toolkit" /></button>
        <button type="button" onClick={() => setSheet('recents')}>{S.recents}<ToolIcon id="ui-recents" /></button>
      </nav>

      <section className="landing-ask">
        {now && !tool && <button key={now.id} type="button" className="ask-name" style={hue(now)} onClick={() => onOpen(now)}>{label(as(now))}{pick && (wide || phone) && <IconArrowUpRight size="0.8em" stroke={2.6} />}</button>}
        {pick && !phone && <p className="ask-about" title={as(pick).description}>{as(pick).description}</p>}
        {pick && <div className={`ask-pick${running ? ' is-running' : ''}`} style={hue(pick)}>
          <div className="ask-more">{list.map((t, i) => (
            <button key={t.id} type="button" className={t === pick ? 'is-picked' : undefined} style={{ ...hue(t), '--i': i } as React.CSSProperties}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !wide) choose(t.id, 90); }} onPointerLeave={() => clearTimeout(waiting.current)} onFocus={() => { if (!wide) choose(t.id); }}
              onPointerDown={(e) => { wasPicked.current = e.pointerType === 'mouse' && !wide || t === pick; }} onClick={(e) => { const row = e.currentTarget; if (wide) { if (t !== pick) choose(t.id); else if (!running) onOpen(t); } else if (wasPicked.current) onOpen(t); else { choose(t.id); setTimeout(() => row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 330); } wasPicked.current = true; }}><ToolIcon id={t.id} />
              {/* On a phone the picked row opens up and holds its own description and scene. */}
              {phone ? <span className="row-text">{label(t)}{t === pick && <small>{t.description}</small>}</span> : label(t)}{phone && t === pick && <Scene slug={t.slug} />}</button>))}</div>
          {!phone && <div className="ask-scene" onClick={() => onOpen(pick)}><Scene slug={pick.slug} /></div>}
          {running && <ToolStage key={pick.id} tool={pick}>{running}</ToolStage>}
        </div>}
        {!choosing && asking && typed && results.length > 1 && <div className="ask-more">{results.slice(tool ? 0 : 1, tool ? 6 : 5).map((t, i) => <button key={t.id} type="button" style={{ ...hue(t), '--i': i } as React.CSSProperties} onClick={() => onOpen(t)}><ToolIcon id={t.id} />{t.name}</button>)}</div>}
        <div className={`ask-line${asking && typed ? '' : ' is-hint'}`}>
          <p>{asking && typed ? message : S.homeHint}</p>
          <button type="button" className="ask-account" aria-label={accountName} data-tip={accountName} onClick={() => setSheet('account')}><Face who={who} /></button>
          <button type="button" className="ask-recents" aria-label={S.recents} data-tip={S.recents} onClick={() => setSheet('recents')}><ToolIcon id="ui-recents" /></button>
        </div>
        {!working && held > 0 && <button type="button" className="ask-files" onClick={onFiles}><ToolIcon id="ui-attach" />{tr('shell.yourFiles', { count: held })}</button>}
        <form className={`ask-box${dragging ? ' is-drop' : ''}`} style={hue(now ?? tool ?? tools[0])} onSubmit={(e) => { e.preventDefault(); go(); }}>
          <button type="button" className="ask-attach" aria-label={S.homeAttach} data-tip={S.homeAttach} onClick={onBrowse}>
            <svg aria-hidden><rect x="1.5" y="1.5" rx="12" /></svg><ToolIcon id="ui-attach" /><IconPlus stroke={2.4} />
          </button>
          <input ref={inputRef} aria-label={S.askLabel} placeholder={S.homeAsk} value={query} onChange={(e) => onQuery(e.target.value)} enterKeyHint="go" autoComplete="off" />
          {/* With nothing typed a click on the mark leads to the plans; with words it, and Enter, open the best match. */}
          <button type="submit" className={`ask-go${asking && typed ? ' is-on' : ''}`} data-plan={plan} aria-label={typed ? S.go : tr('shell.plan.manage')} data-tip={typed ? S.go : tr('shell.plan.manage')} onClick={(e) => { if (!typed && e.detail > 0) { e.preventDefault(); navigate('/account'); } }}><span /></button>
        </form>
      </section>

      {tool && <ToolView key={tool.id} tool={as(tool)} related={related} onClose={onClose} onOpen={onOpen} onAsk={roomy ? () => setChat(!chat) : undefined} asking={chat}>{body}</ToolView>}

      {sheet === 'tools' && (
        <Sheet className="sheet-tools" label={S.navTools} count={tr('shell.count.tools', { count: listed })} onClose={close}>
          <div className="sheet-studios">{studios.map((t) => row(t, null, t.id === 'audio-studio' ? S.navAudio : t.id === 'video-studio' ? 'Video studio' : t.id === 'image-studio' ? S.navStudio : t.name))}</div>
          <div className="sheet-list">
            {shelves.map(({ c, list }) => <section key={c} style={{ '--hue': CATEGORY_HUE[c] } as React.CSSProperties}><h3>{tr(`shell.category.${c}`)} <span className="sheet-count" aria-label={tr('shell.count.tools', { count: list.length })}>{list.length}</span></h3><div>{list.map((t) => row(t))}</div></section>)}
          </div>
          <footer>
            <LangMenu />
            <a href={`/docs/${locale === 'en' ? '' : `${locale}/`}`}><IconBook2 size={20} />{tr('shell.nav.docs')}</a>
            <button type="button" aria-label={theme === 'dark' ? S.light : S.dark} data-tip={theme === 'dark' ? S.light : S.dark} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}</button>
            <button type="button" className="sheet-account-open" onClick={() => setSheet('account')}><Face who={who} />{accountName}</button>
          </footer>
        </Sheet>
      )}
      {sheet === 'account' && <Sheet className="sheet-account" label={tr(who ? 'shell.account.account' : 'shell.account.signIn')} onClose={close}><AccountPanel /></Sheet>}
      {sheet === 'recents' && (
        <Sheet className="sheet-recents" label={S.recents} onClose={close}>
          <div className="sheet-list">
            {history.length === 0 && <p className="sheet-empty">{S.recentEmpty}</p>}
            {history.map((h) => { const t = byId(h.toolId); return t && row(t, <small>{ago(h.timestamp)}</small>); })}
          </div>
          {history.length > 0 && <footer><button type="button" onClick={onClear}>{S.clear}</button></footer>}
        </Sheet>
      )}
    </div>
  );
};
