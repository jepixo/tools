import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { IconLayoutGrid, IconMovie, IconVector, IconWaveSine } from '@tabler/icons-react';
import { TOOLS, findToolByIdOrSlug } from './registry/tools';
import { classifyFile, matchTools } from './utils/matcher';
import { opens, studioFor } from './utils/suggest';
import type { ToolDefinition, ToolContextProps } from './types/tool';
import { Home } from './app/Home';
import { loadHistory, record, saveHistory } from './app/history';
import { keep, loadKept, renamed, type Kept } from './app/keep';
import * as tree from './app/tree';
import { useAccount } from './account/account';
import { useDrive } from './account/drive';
import { LOCK, PAID, useAccess } from './account/access';
import { AccountPage } from './account/AccountPage';
import { DOCS, type Doc } from './account/legal';
import { cameFromPaying } from './account/PlanPanel';
import { sameCard } from './app/Shelf';
import { leaveSplash, splashReady } from './app/splash';
import { S } from './app/strings';
import { join, least, makes, ticked, toggle, usable, type Ticks } from './app/ticks';
import { joinNames } from './app/names';
import { IntakeContext, droppedFiles, type Identity } from './components/intake';
import { localizeMatcherMessage, useI18n } from './i18n';
import { Loader, NavStrip, ToastHost, TooltipHost, toast } from './ui';

/** Runs a tool. Text and settings are those there were when it opened; the ticked files may change while it is open. */
const LiveTool: React.FC<ToolContextProps & { tool: ToolDefinition }> = ({ tool, attachedText, initialQuery, preset, ...rest }) => {
  const [first] = useState({ attachedText, initialQuery, preset });
  return <Suspense fallback={<div className="loading"><Loader label={S.loading} /></div>}><tool.component {...first} {...rest} /></Suspense>;
};
const STUDIO = new Set(['unified-studio', 'pdf-studio', 'image-studio', 'vector-studio', 'audio-studio', 'video-studio', 'live-studio', '3d-studio', 'sculpt-studio', 'document-studio', 'sheet-studio', 'slides-studio']);
/** A project of one of the studios. What it holds says which one. */
const PROJECT = /\.jpx(o|video|audio)$/i;
const DESIGN = /\.(fig|pen|sketch|xd|ait?|eps|idml|ind[dt]|psb|ora|kra|xcf|afdesign|afphoto|afpub|af|cdr|bbc)$/i;
/** Billblaze's home mark: a soft house with a short door line. */
const HomeIcon = () => <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10.1 2.9 3.7 7.9A3.6 3.6 0 0 0 2.4 11l1.1 7.1a4 4 0 0 0 3.9 3.3h9.2a4 4 0 0 0 3.9-3.3l1.1-7.1a3.6 3.6 0 0 0-1.3-3.1l-6.4-5a3.2 3.2 0 0 0-3.8 0Z" /><path d="M12 14.6v2.8" /></svg>;
const nav = () => [
  { id: '', label: S.navHome, icon: <HomeIcon /> },
  { id: 'image-studio', label: S.navStudio, icon: <IconVector size={27} stroke={1.6} /> },
  { id: 'audio-studio', label: S.navAudio, icon: <IconWaveSine size={27} stroke={1.6} /> },
  { id: 'video-studio', label: 'Video Studio', icon: <IconMovie size={27} stroke={1.6} /> },
  { id: 'tools', label: S.navTools, icon: <IconLayoutGrid size={27} stroke={1.6} /> },
];
const narrow = () => matchMedia('(max-width: 760px)').matches;

const Workspace: React.FC<{ kept: Kept }> = ({ kept }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  const [query, setQuery] = useState('');
  const [files, setFiles] = useState(kept.files);
  const [text, setText] = useState(kept.text);
  const [textName, setTextName] = useState(kept.textName);
  const [handed, setHanded] = useState(false); // a studio opened from here takes the files along; one opened by its address goes on with its own last document
  const [preset, setPreset] = useState<Record<string, unknown>>({});
  const [history, setHistory] = useState(loadHistory);
  const [dragging, setDragging] = useState(false);
  const [mobile, setMobile] = useState(narrow);
  const [asked, setAsked] = useState(''); // what was typed when the open tool was chosen
  const [fed, setFed] = useState(0); // counts changes to the text while a tool is open, which start the tool again with it
  const [ticks, setTicks] = useState<Ticks>(); // files ticked by hand for the tool in use
  const [named, setNamed] = useState<Identity & { of: string }>(); // what the running tool has become through its settings
  const input = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);

  const { t: tr, toolName, toolDescription, locale, intlLocale } = useI18n();
  // Names and descriptions in the active language; English words keep working in search.
  const all = useMemo(() => (locale === 'en' ? TOOLS : TOOLS.map((t) => ({ ...t, name: toolName(t), description: toolDescription(t), keywords: [...t.keywords, t.name.toLowerCase()] }))), [locale]);
  const tool = useMemo(() => { const id = slug && slug !== 'tools' && slug !== 'files' ? findToolByIdOrSlug(slug)?.id : undefined; return id ? all.find((t) => t.id === id) : undefined; }, [slug, all]);
  const match = useMemo(() => matchTools(all, query, files, text), [all, query, files, text]);
  const searching = !!(query.trim() || files.length || text);
  const fills = (t: ToolDefinition) => STUDIO.has(t.id) || (t.component as { studio?: boolean }).studio === true; // takes the whole window
  const isStudio = !!tool && fills(tool);

  const known = (id: string) => { if (id !== 'img-pdf') return all.find((t) => t.id === id); const png = all.find((t) => t.id === 'img-png'); return png && { ...png, id: 'img2pdf', name: png.name.replace('PNG', 'PDF'), description: tr('img.fmt.pdf') }; };
  /** The tool as its settings make it now: "Image to PNG" with WebP picked is "Image to WebP". */
  const as = (t: ToolDefinition): ToolDefinition => {
    const now = named?.of === t.id ? named.ids.flatMap((id) => known(id) ?? []) : [];
    if (now.length < 2) return now[0] ? { ...t, id: now[0].id, name: now[0].name, description: now[0].description } : t;
    return { ...t, name: joinNames(now.map((n) => n.name), intlLocale ?? 'en'), description: tr('img.everyFormat') };
  };

  const open = (from: ToolDefinition, p?: Record<string, unknown>) => {
    // A tool that was changed beside the list opens as what it is now, with the same ticks.
    const kept = !p && !tool && named?.of === from.id ? named : undefined, t = (kept?.ids.length === 1 && all.find((x) => x.id === kept.ids[0])) || from;
    if (t !== from) setTicks((k) => (k?.id === from.id ? { ...k, id: t.id } : k));
    setHanded(true); setPreset(p ?? { ...match.preset, ...kept?.preset }); setAsked(query); setQuery('');
    setHistory((h) => { const n = record(h, t, query); saveHistory(n); return n; });
    navigate(`/${t.slug}`);
  };
  const openId = (id: string, p?: Record<string, unknown>) => { const t = findToolByIdOrSlug(id); if (t) open(t, p); };

  /** Takes in files from anywhere on the page, or `given` to a tool in its own drop area. */
  const add = async (list: FileList | File[], given?: ToolDefinition) => {
    // What the open tool reads itself stays there.
    const every = [...list], to = given ?? live.current.tool, mine = (f: File) => !!to && !fills(to) && opens(to, f); const fresh: File[] = [], bad: string[] = []; let studio = '';
    for (const f of every) {
      const kind = classifyFile(f);
      if (mine(f)) fresh.push(f);
      else if (PROJECT.test(f.name)) { const made = await import('./tools/media/jpxo').then((m) => m.kindOfJpxo(f)).then(async (k) => (k === 'image' ? (await import('./studio/io/files')).modeOf(f) : k)).catch((e) => { console.warn(e); return null; }); if (made) { studio ||= `${made}-studio`; fresh.push(f); } else toast(`${f.name} is damaged or not a project`, 'bad', 5000); }
      else if (DESIGN.test(f.name) || studioFor(TOOLS, f)) fresh.push(f);
      else if (kind === 'text') { setText((await f.text()).slice(0, 500_000)); setTextName(f.name); setFed((n) => n + 1); }
      else if (kind === 'other') bad.push(f.name);
      else fresh.push(f);
    }
    if (fresh.length) {
      const now = live.current, t = given ?? now.tool ?? TOOLS.find((x) => x.id === now.ticks?.id), more = t && join(t, ticked(t, now.files, now.ticks), fresh, !!given);
      if (more) setTicks(more);
      setFiles((p) => [...p, ...fresh]);
    }
    if (bad.length) toast(`${S.unsupported} ${bad.slice(0, 4).join(', ')}${bad.length > 4 ? ` … (${bad.length})` : ''}`, 'bad', 5000);
    // A file from an office program goes to its own studio. Several kinds of them share one file in the PDF Studio.
    const office = [...new Set(fresh.filter((f) => !mine(f)).map((f) => studioFor(TOOLS, f)?.id))];
    if (studio) openId(studio);
    else if (fresh.some((f) => DESIGN.test(f.name) && !mine(f))) openId('image-studio');
    else if (office.some(Boolean)) openId(office.length === 1 ? office[0]! : 'pdf-studio');
    else if ((fresh.length || every.some((f) => classifyFile(f) === 'text')) && !live.current.slug) navigate('/files');
  };
  const live = useRef({ add, isStudio, slug, tool, files, ticks }); live.current = { add, isStudio, slug, tool, files, ticks };

  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files') && !live.current.isStudio;
    const over = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    const enter = (e: DragEvent) => { if (hasFiles(e)) { depth++; setDragging(true); } };
    const leave = (e: DragEvent) => { if (hasFiles(e) && --depth <= 0) { depth = 0; setDragging(false); } };
    const drop = (e: DragEvent) => { const taken = e.defaultPrevented; if (!e.dataTransfer?.files.length) return; e.preventDefault(); depth = 0; setDragging(false); if (!live.current.isStudio && !taken) void droppedFiles(e.dataTransfer).then((fs) => live.current.add(fs)); };
    const paste = (e: ClipboardEvent) => {
      if (live.current.isStudio || !e.clipboardData) return;
      if (e.clipboardData.files.length) return live.current.add(e.clipboardData.files);
      // Copied SVG code is a picture, not a search. Fields inside a tool keep it as text.
      const code = e.clipboardData.getData('text/plain').trim(); if ((e.target as HTMLElement).closest('.tool-body') || !/^(<\?xml[\s\S]*?)?<svg[\s>][\s\S]*<\/svg>$/i.test(code)) return;
      e.preventDefault(); live.current.add([new File([code], 'pasted.svg', { type: 'image/svg+xml' })]);
    };
    const key = (e: KeyboardEvent) => { if (e.key === '/' && !(e.target as HTMLElement).closest('input,textarea,select,[contenteditable]') && input.current) { e.preventDefault(); input.current.focus(); } };
    const mq = matchMedia('(max-width: 760px)'); const size = () => setMobile(mq.matches);
    window.addEventListener('dragover', over); window.addEventListener('dragenter', enter); window.addEventListener('dragleave', leave); window.addEventListener('drop', drop);
    window.addEventListener('paste', paste); window.addEventListener('keydown', key); mq.addEventListener('change', size);
    return () => {
      window.removeEventListener('dragover', over); window.removeEventListener('dragenter', enter); window.removeEventListener('dragleave', leave); window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste); window.removeEventListener('keydown', key); mq.removeEventListener('change', size);
    };
  }, []);
  useEffect(() => { main.current?.scrollTo(0, 0); setHistory(loadHistory()); /* a studio's own menu may have added to it */ }, [slug, tool]);
  const title = tool && as(tool).name;
  useEffect(() => { document.title = title ? `${title} | JPXO Tools` : 'JPXO Tools'; }, [title]);

  const attached = files.length > 0 || !!text;
  // The files page needs files: removing the last one, or opening its address cold, leads home.
  useEffect(() => { if (slug === 'files' && !attached) navigate('/', { replace: true }); }, [slug, attached]);

  useEffect(() => { keep({ files, text, textName }).catch((e) => { console.warn('Could not keep the files', e); toast(S.notKept, 'bad', 6000); }); tree.holds(files); }, [files, text, textName]);
  // Signed in, the workspace is the same everywhere, and it is where the app starts.
  const { who } = useAccount(), landed = useRef(false);
  useEffect(() => { if (!who || !files.length || landed.current) return; landed.current = true; if (!slug) navigate('/files'); }, [who?.uid, files.length]);

  const clearFiles = () => { setFiles([]); setText(''); };
  const remove = (f: File) => {
    setFiles((p) => p.filter((x) => x !== f));
    // A tool for one file goes on with another one; the rest keep their ticks.
    setTicks((t) => (t && ['single', 'compare'].includes(makes(t.id)) && t.files.includes(f) ? undefined : t));
  };
  const rename = (f: File, name: string) => {
    const to = new File([f], name + (/\.[^.]+$/.exec(f.name)?.[0] ?? ''), { type: f.type, lastModified: f.lastModified }), swap = (l: File[]) => l.map((x) => (x === f ? to : x));
    tree.adopt(to, tree.info(f)); renamed(f, to); sameCard(f, to); setFiles(swap); setTicks((t) => t && { ...t, files: swap(t.files) }); return to;
  };
  useEffect(() => { tree.serve({ add: (list) => setFiles((p) => [...p, ...list]), remove: (list) => setFiles((p) => p.filter((x) => !list.includes(x))) }); }, []);
  useDrive({ files, add: (list) => setFiles((p) => [...p, ...list]), remove: (list) => { setFiles((p) => p.filter((x) => !list.includes(x))); setTicks((t) => (t?.files.some((x) => list.includes(x)) ? undefined : t)); }, replace: (from, to) => { renamed(from, to); sameCard(from, to); setFiles((p) => p.map((x) => (x === from ? to : x))); setTicks((t) => t && { ...t, files: t.files.map((x) => (x === from ? to : x)) }); } });
  /** The tick boxes for a tool, or nothing if none of the files are for it. */
  const ticksFor = (t: ToolDefinition) => {
    if (!files.some((f) => usable(t, f))) return undefined;
    const on = ticked(t, files, ticks);
    return { on, can: (f: File) => usable(t, f), toggle: (f: File) => setTicks(toggle(t, on, f)) };
  };
  /** Says what the tool will do with the ticked files. */
  const noteFor = (t: ToolDefinition, on: File[]) => {
    if (!on.length) return files.some((f) => usable(t, f)) ? tr('shell.uses.none') : undefined;
    const formats = named?.of === t.id ? named.formats : 1, kind = makes(formats === 1 ? as(t).id : t.id), name = on[0].name;
    if (on.length < least(t.id)) return tr('shell.uses.more', { name });
    if (kind === 'compare') return tr('shell.uses.compare', { name, other: on[1].name });
    if (on.length === 1 && kind !== 'pdf' && !(kind === 'each' && formats > 1)) return tr('shell.uses.file', { name });
    const parts = (['image', 'pdf', 'audio', 'video'] as const).flatMap((k) => { const count = on.filter((f) => classifyFile(f) === k).length; return count ? tr(`shell.count.${k}`, { count }) : []; });
    const rest = on.filter((f) => !['image', 'pdf', 'audio', 'video'].includes(classifyFile(f))).length; if (rest) parts.push(tr('q.off.files', { count: rest }));
    return tr(kind === 'pdf' ? 'shell.uses.toPdf' : kind === 'one' ? 'shell.uses.toOne' : 'shell.uses.toEach', { count: kind === 'each' ? on.length * formats : on.length, files: new Intl.ListFormat(intlLocale ?? 'en').format(parts) });
  };
  const own = isStudio || tool?.id === 'audio-studio';
  // A studio is not put on the screen, nor its code asked for, until the plan is known to cover it.
  const locked = LOCK && !!tool && PAID.has(tool.id), access = useAccess(locked), shut = locked && access !== 'yes';
  const [refused, setRefused] = useState<string>();
  useEffect(() => { if (!shut || access === 'checking' || !tool) return; setRefused(access === 'offline' ? tr('shell.account.error.network') : tr('shell.studio.locked', { name: tool.name })); navigate('/account', { replace: true }); }, [shut, access, tool?.id]);
  // Back from PayU: the account page says how it went.
  useEffect(() => { if (cameFromPaying()) navigate('/account', { replace: true }); }, []);
  useEffect(() => { if (slug !== 'account') setRefused(undefined); }, [slug]);
  // The account page lies over whatever was open, which stays as it was and is returned to.
  const doc = Object.hasOwn(DOCS, slug) ? slug as Doc : undefined, paying = slug === 'account' || !!doc, under = useRef('');
  if (!paying && !PAID.has(tool?.id ?? '')) under.current = slug;
  const runTool = (t: ToolDefinition) => {
    const on = ticked(t, files, ticks), swap = makes(t.id) === 'single' && on.length === 1 && files.filter((f) => usable(t, f)).length > 1;
    return (
      <IntakeContext value={{ add: (fs) => void add(fs, t), rename, note: noteFor(t, on), hint: swap ? tr('shell.uses.swap') : undefined, tool: t.id, become: (to) => setNamed((n) => (to ? { ...to, of: t.id } : n?.of === t.id ? undefined : n)) }}>
        <LiveTool key={`${t.id}${fed}`} tool={t} attachedFiles={on} attachedText={text} initialQuery={tool ? asked : query} preset={tool ? preset : match.preset} onClearFiles={clearFiles} onOpenTool={openId} />
      </IntakeContext>
    );
  };
  const body = shut ? undefined : tool && !own ? runTool(tool) : tool && (
    <Suspense fallback={<div className="loading"><Loader full label={S.loading} /></div>}>
      <tool.component key={tool.id} attachedFiles={isStudio && !handed ? [] : text && !files.length && /^(document|sheet)-studio$/.test(tool.id) ? [new File([text], textName || (tool.id === 'sheet-studio' ? `${S.pasted}.csv` : `${S.pasted}.md`))] : files} attachedText={text} initialQuery={asked} preset={preset} onClearFiles={clearFiles} onOpenTool={openId} />
    </Suspense>
  );
  const picked = <input ref={picker} type="file" multiple hidden onChange={(e) => { if (e.target.files?.length) add(e.target.files); e.target.value = ''; }} />;
  if (shut) return <div className="app"><div className="loading"><Loader full label={S.loading} /></div></div>;
  if (isStudio) return <div className="app"><div className="app-studio">{body}</div></div>;

  if (tool?.id === 'audio-studio') {
    return (
      <div className="app">
        <NavStrip label={S.nav} items={nav()} index={2} accent={false} horizontal={mobile} onSelect={(id) => { if (id === '') { setQuery(''); navigate(attached ? '/files' : '/'); } else if (id === 'tools') { setQuery(''); navigate('/tools'); } else openId(id); }} />
        <main ref={main} className="app-main">{body}</main>{picked}
      </div>
    );
  }

  const related = tool ? all.filter((t) => t.id !== tool.id && t.category === tool.category && t.keywords.some((k) => tool.keywords.includes(k))).slice(0, 6) : [];
  const back = () => navigate(attached ? '/files' : '/');
  return (
    <div className="app"><main ref={main} className="app-home">
      <Home covered={paying} working={paying ? attached && under.current === 'files' : !!tool || attached && (slug === 'files' || slug === 'tools')} as={as} tool={tool} body={body} stage={(t) => (fills(t) || t.id === 'audio-studio' ? null : runTool(t))} related={related} onClose={back} browsing={slug === 'tools'} onBrowsed={back}
          onHome={() => navigate('/')} onFiles={() => navigate('/files')}
          shelf={{ files, text, textName, onRemove: remove, onRemoveText: () => { setText(''); setFed((n) => n + 1); }, onClear: () => { clearFiles(); setFed((n) => n + 1); } }}
          ticks={ticksFor} tools={all} results={match.results} searching={searching} message={localizeMatcherMessage(match.message, tr)} query={query} dragging={dragging} history={history} inputRef={input}
          onQuery={setQuery} onBrowse={() => picker.current?.click()} onOpen={(t) => open(t)} onClear={() => { setHistory([]); saveHistory([]); }}
          onGo={() => { if (match.strong && match.results[0]) open(match.results[0]); else navigate('/tools'); }} />
    </main>{picked}<AccountPage open={paying} why={refused} doc={doc} onBack={() => navigate(doc ? '/account' : `/${under.current}`)} /></div>
  );
};

const lastTime = loadKept();
export const App: React.FC = () => {
  const [kept, setKept] = useState<Kept>();
  // The page is put up only when it can be shown as it should look; its entrance starts by itself then.
  useEffect(() => { void lastTime.then(async (k) => { await splashReady(); setKept(k); }); }, []);
  useEffect(() => { if (kept) leaveSplash(); }, [kept]);
  return <BrowserRouter>{kept && <Workspace kept={kept} />}<TooltipHost /><ToastHost /></BrowserRouter>;
};
export default App;
