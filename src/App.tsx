import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { HashRouter, useLocation, useNavigate } from 'react-router-dom';
import { IconArrowLeft, IconLayoutGrid, IconVector, IconWaveSine, IconX } from '@tabler/icons-react';
import { TOOLS, findToolByIdOrSlug } from './registry/tools';
import { classifyFile, matchTools } from './utils/matcher';
import { formatBytes } from './utils/format';
import type { ToolDefinition } from './types/tool';
import { AskBar } from './app/AskBar';
import { Home } from './app/Home';
import { ToolsView } from './app/ToolsView';
import { loadHistory, record, saveHistory } from './app/history';
import { S } from './app/strings';
import { LanguageSwitcher, localizeMatcherMessage, useI18n } from './i18n';
import { Cradle, Elevated, NavStrip, ToastHost, TooltipHost, toast } from './ui';

const STUDIO = new Set(['unified-studio', 'pdf-studio', 'image-studio', 'vector-studio']);
const DESIGN = /\.(fig|pen|sketch|bbc)$/i;
/** Billblaze's home mark: a soft house with a short door line. */
const HomeIcon = () => <svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10.1 2.9 3.7 7.9A3.6 3.6 0 0 0 2.4 11l1.1 7.1a4 4 0 0 0 3.9 3.3h9.2a4 4 0 0 0 3.9-3.3l1.1-7.1a3.6 3.6 0 0 0-1.3-3.1l-6.4-5a3.2 3.2 0 0 0-3.8 0Z" /><path d="M12 14.6v2.8" /></svg>;
const nav = () => [
  { id: '', label: S.navHome, icon: <HomeIcon /> }, { id: 'studio', label: S.navStudio, icon: <IconVector size={27} stroke={1.6} /> },
  { id: 'audio-studio', label: S.navAudio, icon: <IconWaveSine size={27} stroke={1.6} /> }, { id: 'tools', label: S.navTools, icon: <IconLayoutGrid size={27} stroke={1.6} /> },
];
const narrow = () => matchMedia('(max-width: 760px)').matches;

const Workspace: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  const [query, setQuery] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState('');
  const [preset, setPreset] = useState<Record<string, unknown>>({});
  const [history, setHistory] = useState(loadHistory);
  const [dragging, setDragging] = useState(false);
  const [mobile, setMobile] = useState(narrow);
  const input = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);

  const { t: tr, toolName, toolDescription, locale } = useI18n();
  // Names and descriptions in the active language; English words keep working in search.
  const all = useMemo(() => (locale === 'en' ? TOOLS : TOOLS.map((t) => ({ ...t, name: toolName(t), description: toolDescription(t), keywords: [...t.keywords, t.name.toLowerCase()] }))), [locale]);
  const tool = useMemo(() => { const id = slug && slug !== 'tools' ? findToolByIdOrSlug(slug)?.id : undefined; return id ? all.find((t) => t.id === id) : undefined; }, [slug, all]);
  const match = useMemo(() => matchTools(all, query, files, text), [all, query, files, text]);
  const searching = !!(query.trim() || files.length || text);
  const isStudio = !!tool && (STUDIO.has(tool.id) || (tool.component as { studio?: boolean }).studio === true);

  const open = (t: ToolDefinition, p?: Record<string, unknown>) => {
    setPreset(p ?? match.preset);
    setHistory((h) => { const n = record(h, t, query); saveHistory(n); return n; });
    navigate(`/${t.slug}`);
  };
  const openId = (id: string, p?: Record<string, unknown>) => { const t = findToolByIdOrSlug(id); if (t) open(t, p); };

  const add = async (list: FileList | File[]) => {
    const all = [...list]; const usable: File[] = [], bad: string[] = [];
    for (const f of all) {
      const kind = classifyFile(f);
      if (DESIGN.test(f.name)) usable.push(f);
      else if (kind === 'text') setText((await f.text()).slice(0, 500_000));
      else if (kind === 'other') bad.push(f.name);
      else usable.push(f);
    }
    if (usable.length) setFiles((p) => [...p, ...usable]);
    if (bad.length) toast(`${S.unsupported} ${bad.join(', ')}`, 'bad', 5000);
    if (usable.some((f) => DESIGN.test(f.name))) openId('unified-studio');
  };
  const live = useRef({ add, isStudio }); live.current = { add, isStudio };

  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files') && !live.current.isStudio;
    const over = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    const enter = (e: DragEvent) => { if (hasFiles(e)) { depth++; setDragging(true); } };
    const leave = (e: DragEvent) => { if (hasFiles(e) && --depth <= 0) { depth = 0; setDragging(false); } };
    const drop = (e: DragEvent) => { if (!e.dataTransfer?.files.length) return; e.preventDefault(); depth = 0; setDragging(false); if (!live.current.isStudio) live.current.add(e.dataTransfer.files); };
    const paste = (e: ClipboardEvent) => { if (!live.current.isStudio && e.clipboardData?.files.length) live.current.add(e.clipboardData.files); };
    const key = (e: KeyboardEvent) => { if (e.key === '/' && !(e.target as HTMLElement).closest('input,textarea,select,[contenteditable]') && input.current) { e.preventDefault(); input.current.focus(); } };
    const mq = matchMedia('(max-width: 760px)'); const size = () => setMobile(mq.matches);
    window.addEventListener('dragover', over); window.addEventListener('dragenter', enter); window.addEventListener('dragleave', leave); window.addEventListener('drop', drop);
    window.addEventListener('paste', paste); window.addEventListener('keydown', key); mq.addEventListener('change', size);
    return () => {
      window.removeEventListener('dragover', over); window.removeEventListener('dragenter', enter); window.removeEventListener('dragleave', leave); window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste); window.removeEventListener('keydown', key); mq.removeEventListener('change', size);
    };
  }, []);
  useEffect(() => { main.current?.scrollTo(0, 0); document.title = tool ? `${tool.name} | JPXO Tools` : 'JPXO Tools'; }, [slug, tool]);

  const clearFiles = () => { setFiles([]); setText(''); };
  const body = tool && (
    <Suspense fallback={<div className="loading"><Cradle label={S.loading} /></div>}>
      <tool.component key={tool.id} attachedFiles={files} attachedText={text} initialQuery={query} preset={preset} onClearFiles={clearFiles} onOpenTool={openId} />
    </Suspense>
  );
  const picked = <input ref={picker} type="file" multiple hidden onChange={(e) => { if (e.target.files?.length) add(e.target.files); e.target.value = ''; }} />;
  if (isStudio) return <div className="app"><div className="app-studio">{body}</div></div>;

  const at = tool?.id === 'audio-studio' ? 2 : !slug ? 0 : 3;
  const ask = <AskBar value={query} inputRef={input} onChange={setQuery} onAttach={() => picker.current?.click()} onGo={() => (match.strong && match.results[0] ? open(match.results[0]) : navigate('/tools'))} />;
  const chips = (files.length > 0 || text) && (
    <div className="files">
      {files.map((f, i) => <span key={`${f.name}${i}`} className="file-chip">{f.name} · {formatBytes(f.size)}<button type="button" aria-label={`${S.remove} ${f.name}`} onClick={() => setFiles((p) => p.filter((_, k) => k !== i))}><IconX size={13} /></button></span>)}
      {text && <span className="file-chip">{S.pasted}<button type="button" aria-label={`${S.remove} ${S.pasted}`} onClick={() => setText('')}><IconX size={13} /></button></span>}
    </div>
  );
  const related = tool ? all.filter((t) => t.id !== tool.id && t.category === tool.category && t.keywords.some((k) => tool.keywords.includes(k))).slice(0, 6) : [];
  return (
    <div className="app">
      <NavStrip label={S.nav} items={nav()} index={at} accent={at === 0} horizontal={mobile} onSelect={(id) => { if (id === '') { setQuery(''); navigate('/'); } else if (id === 'tools') { setQuery(''); navigate('/tools'); } else openId(id); }} />
      <main ref={main} className="app-main">
        {tool?.id === 'audio-studio' ? body : tool ? (
          <div className="table-top grid-bg"><div className="tool-page">
            <header className="tool-page-head">
              <Elevated className="round" radius={99} depth={4} base="var(--green)" tip={S.back} onClick={() => navigate('/tools')}><IconArrowLeft size={22} /></Elevated>
              <div><h1>{tool.name}</h1><p>{tool.description}</p></div><LanguageSwitcher />
            </header>
            {chips}<div className="card tool-sheet">{body}</div>
            {related.length > 0 && <nav className="related" aria-label={S.related}>{related.map((t) => <button key={t.id} type="button" className="chip" onClick={() => open(t)}>{t.name}</button>)}</nav>}
          </div></div>
        ) : searching || slug ? (
          <ToolsView tools={searching ? match.results : all} message={searching ? localizeMatcherMessage(match.message, tr) : undefined} ask={<>{ask}{chips && <div style={{ marginTop: 12 }}>{chips}</div>}</>} onOpen={open} />
        ) : <Home tools={all} ask={ask} dragging={dragging} history={history} onBrowse={() => picker.current?.click()} onOpen={openId} onClear={() => { setHistory([]); saveHistory([]); }} />}
      </main>
      {picked}
    </div>
  );
};

export const App: React.FC = () => <HashRouter><Workspace /><TooltipHost /><ToastHost /></HashRouter>;
export default App;
