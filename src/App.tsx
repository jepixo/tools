import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { HashRouter, useLocation, useNavigate } from 'react-router-dom';
import { History, LayoutGrid, Plus, X, ArrowLeft, FileText, Image as ImageIcon, Upload, Search, AudioLines, Home } from 'lucide-react';
import { TOOLS, findToolByIdOrSlug } from './registry/tools';
import { classifyFile, matchTools } from './utils/matcher';
import { formatBytes } from './utils/format';
import type { HistoryEntry, ToolCategory, ToolDefinition } from './types/tool';
import { version } from '../package.json';
import { useI18n, type MessageKey } from './i18n';
import { localizeMatcherMessage } from './i18n/matcherMessage';
import { LanguageSwitcher } from './components/LanguageSwitcher';

const CATEGORIES: ('All' | ToolCategory)[] = [
  'All',
  'File Conversion',
  'PDF',
  'Images',
  'Audio',
  'Text',
  'Developer',
  'Calculators',
  'Student',
  'Utilities',
];

const inCategory = (t: ToolDefinition, cat: 'All' | ToolCategory) =>
  cat === 'All' || t.category === cat || Boolean(t.categories?.includes(cat));

const HISTORY_KEY = 'jepixo_tools_history_v1';

function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

const Workspace: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, toolName, toolDescription, locale, intlLocale } = useI18n();
  const categoryLabel = (c: 'All' | ToolCategory) => t(`category.${c}` as MessageKey);

  // Let search match the localized name and description as well as the English ones.
  const searchable = useMemo(
    () =>
      locale === 'en'
        ? TOOLS
        : TOOLS.map((tool) => ({
            ...tool,
            keywords: [...tool.keywords, toolName(tool).toLocaleLowerCase(locale)],
            phrases: [...tool.phrases, toolDescription(tool).toLocaleLowerCase(locale)],
          })),
    [locale],
  );

  const [query, setQuery] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [attachedText, setAttachedText] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | ToolCategory>('All');
  const [preset, setPreset] = useState<Record<string, unknown>>({});
  const [sheet, setSheet] = useState<'none' | 'all' | 'history'>('none');
  const [sheetSearch, setSheetSearch] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [unsupported, setUnsupported] = useState('');
  const [visibleCount, setVisibleCount] = useState(18);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const activeTool: ToolDefinition | undefined = useMemo(() => {
    const slug = location.pathname.replace(/^\/+|\/+$/g, '');
    return slug ? findToolByIdOrSlug(slug) : undefined;
  }, [location.pathname]);

  const matchResult = useMemo(() => {
    const base = matchTools(searchable, query, attachedFiles, attachedText);
    if (!query.trim() && !attachedFiles.length && !attachedText && activeCategory !== 'All') {
      return {
        ...base,
        message: t('match.category', { category: categoryLabel(activeCategory) }),
        results: TOOLS.filter((t) => inCategory(t, activeCategory)),
      };
    }
    return { ...base, message: localizeMatcherMessage(base.message, t) };
  }, [query, attachedFiles, attachedText, activeCategory, searchable, t]);

  const openTool = (tool: ToolDefinition, customPreset?: Record<string, unknown>) => {
    setPreset(customPreset || matchResult.preset || {});
    setSheet('none');
    navigate(`/${tool.slug}`);
    const entry: HistoryEntry = {
      id: `${Date.now()}-${tool.id}`,
      toolId: tool.id,
      toolName: tool.name,
      query: query.trim() || undefined,
      timestamp: Date.now(),
    };
    const next = [entry, ...history.filter((h) => h.toolId !== tool.id)].slice(0, 25);
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const closeTool = () => {
    navigate('/');
  };

  const handleAddFiles = async (list: FileList | File[]) => {
    const arr = Array.from(list);
    const bad: string[] = [];
    const usable: File[] = [];
    let newText = '';

    for (const f of arr) {
      const k = classifyFile(f);
      if (k === 'text') {
        newText = (await f.text()).slice(0, 500000);
      } else if (k === 'other') {
        bad.push(f.name);
      } else {
        usable.push(f);
      }
    }

    if (usable.length) setAttachedFiles((prev) => [...prev, ...usable]);
    if (newText) setAttachedText(newText);
    setUnsupported(bad.join(', '));
  };

  // Global drag/drop, paste, and '/' shortcut
  useEffect(() => {
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer?.files?.length) handleAddFiles(e.dataTransfer.files);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (e.clipboardData?.files?.length) {
        handleAddFiles(e.clipboardData.files);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement)?.tagName || '')) {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Reset incremental list when filter/query changes
  useEffect(() => {
    setVisibleCount(18);
  }, [query, activeCategory, attachedFiles.length, attachedText]);

  // Incrementally reveal more tool cards on scroll
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || activeTool) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => Math.min(matchResult.results.length, c + 18));
        }
      },
      { rootMargin: '220px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [activeTool, matchResult.results.length]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (matchResult.strong && matchResult.results.length > 0) {
      openTool(matchResult.results[0]);
    }
  };

  const ActiveComponent = activeTool?.component;
  const isStudio =
    activeTool?.id === 'pdf-studio' ||
    activeTool?.id === 'image-studio' ||
    activeTool?.id === 'audio-studio' ||
    activeTool?.id === 'unified-studio';

  const openStudioById = (id: string) => {
    const t = findToolByIdOrSlug(id);
    if (t) openTool(t);
  };

  return (
    <div className={`app-shell ${isStudio ? 'is-studio' : ''}`}>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => {
              setQuery('');
              setActiveCategory('All');
              closeTool();
            }}
          >
            <img src="./brand/jpxo-wordmark-white.png" alt="JPXO" className="brand-logo" />
            <span className="brand-divider" />
            <span className="brand-tag">{t('brand.tools')}</span>
          </button>

          <div className="topbar-end">
          <div className="top-actions">
            <button
              type="button"
              className={`top-btn ${sheet === 'history' ? 'active' : ''}`}
              onClick={() => setSheet((s) => (s === 'history' ? 'none' : 'history'))}
            >
              <History size={15} /> {t('nav.history')}
            </button>
            <button
              type="button"
              className={`top-btn ${sheet === 'all' ? 'active' : ''}`}
              onClick={() => setSheet((s) => (s === 'all' ? 'none' : 'all'))}
            >
              <LayoutGrid size={15} /> {t('nav.allToolsCount', { count: TOOLS.length })}
            </button>
          </div>
            <a className="topbar-link" href={`./docs/${locale === 'en' ? '' : `${locale}/`}`}>
              {t('nav.docs')}
            </a>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <div className="shell-body">
        {/* PC Left Side Strip Menu */}
        <aside className="left-strip" aria-label={t('nav.primary')}>
          <button
            type="button"
            className={`strip-btn ${!activeTool ? 'active' : ''}`}
            onClick={() => {
              setQuery('');
              setActiveCategory('All');
              closeTool();
            }}
          >
            <Home size={18} />
            <span>{t('nav.home')}</span>
          </button>
          <button
            type="button"
            className={`strip-btn ${activeTool?.id === 'pdf-studio' ? 'active' : ''}`}
            onClick={() => openStudioById('pdf-studio')}
          >
            <FileText size={18} />
            <span>{t('nav.pdf')}</span>
          </button>
          <button
            type="button"
            className={`strip-btn ${activeTool?.id === 'image-studio' ? 'active' : ''}`}
            onClick={() => openStudioById('image-studio')}
          >
            <ImageIcon size={18} />
            <span>{t('nav.image')}</span>
          </button>
          <button
            type="button"
            className={`strip-btn ${activeTool?.id === 'audio-studio' ? 'active' : ''}`}
            onClick={() => openStudioById('audio-studio')}
          >
            <AudioLines size={18} />
            <span>{t('nav.audio')}</span>
          </button>

          <div className="strip-spacer" />

          <button
            type="button"
            className={`strip-btn ${sheet === 'all' ? 'active' : ''}`}
            onClick={() => setSheet((s) => (s === 'all' ? 'none' : 'all'))}
          >
            <LayoutGrid size={18} />
            <span>{t('nav.allTools')}</span>
          </button>
          <button
            type="button"
            className={`strip-btn ${sheet === 'history' ? 'active' : ''}`}
            onClick={() => setSheet((s) => (s === 'history' ? 'none' : 'history'))}
          >
            <History size={18} />
            <span>{t('nav.history')}</span>
          </button>
          <small className="app-version" title={t('shell.version', { version })}>v{version}</small>
        </aside>

        <main className="workspace">
        {!isStudio && (
          <div className="bot-msg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h1 className="bot-text">{activeTool ? toolName(activeTool) : matchResult.message}</h1>
              <p className="bot-sub">
                {activeTool
                  ? `${categoryLabel(activeTool.category)} · ${toolDescription(activeTool)}`
                  : t('shell.tagline')}
              </p>
            </div>
            {activeTool && (
              <button type="button" className="panel-close" onClick={closeTool} style={{ flexShrink: 0 }}>
                <ArrowLeft size={15} /> {t('shell.backToSearch')}
              </button>
            )}
          </div>
        )}

        {(attachedFiles.length > 0 || attachedText) && (
          <div className="files-bar">
            {attachedFiles.map((f, idx) => (
              <span key={`${f.name}-${idx}`} className="file-chip">
                {f.name} · {formatBytes(f.size)}
                <button
                  type="button"
                  aria-label={t('shell.removeFile', { name: f.name })}
                  onClick={() => setAttachedFiles((p) => p.filter((_, i) => i !== idx))}
                >
                  ✕
                </button>
              </span>
            ))}
            {attachedText && (
              <span className="file-chip">
                {t('shell.textChip', { count: attachedText.length })}
                <button type="button" aria-label={t('shell.removeText')} onClick={() => setAttachedText('')}>
                  ✕
                </button>
              </span>
            )}
          </div>
        )}

        {unsupported && <div className="notice warn">{t('shell.unsupported', { files: unsupported })}</div>}

        {!activeTool && !query.trim() && !attachedFiles.length && !attachedText && (
          <>
            <div className="hero-grid">
              {/* Drop Zone (visible on both PC & Phone) */}
              <div
                className="hero-dropzone"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="hero-drop-icon">
                  <Upload size={22} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{t('shell.dropTitle')}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--mute)' }}>
                    {t('shell.dropHint')}
                  </div>
                </div>
              </div>

              {/* Right Column on PC (Search + Studio Launchers); stacked on Phone */}
              <div className="hero-right">
                <form
                  className="hero-search-box"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmit();
                  }}
                >
                  <Search size={16} className="hero-search-icon" />
                  <input
                    type="text"
                    className="hero-search-input"
                    placeholder={t('shell.searchPlaceholder', { count: TOOLS.length })}
                    aria-label={t('shell.searchPlaceholder', { count: TOOLS.length })}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </form>

                <div className="mobile-quick-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  <button type="button" className="mobile-quick-btn" onClick={() => openStudioById('pdf-studio')}>
                    <FileText size={15} /> {t('nav.pdf')}
                  </button>
                  <button type="button" className="mobile-quick-btn" onClick={() => openStudioById('image-studio')}>
                    <ImageIcon size={15} /> {t('nav.image')}
                  </button>
                  <button type="button" className="mobile-quick-btn" onClick={() => openStudioById('audio-studio')}>
                    <AudioLines size={15} /> {t('nav.audio')}
                  </button>
                </div>
              </div>
            </div>

            <div className="cat-pills">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cat-pill ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {categoryLabel(cat)}
                </button>
              ))}
            </div>
          </>
        )}

        {activeTool ? (
          <>
            {!isStudio && matchResult.results.length > 1 && (
              <div className="results-mini">
                {matchResult.results.slice(0, 6).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`tool-pill ${t.id === activeTool.id ? 'active' : ''}`}
                    onClick={() => openTool(t)}
                  >
                    {toolName(t)}
                  </button>
                ))}
              </div>
            )}

            {isStudio ? (
              <section className="panel">
                {activeTool.id !== 'pdf-studio' && (
                  <div className="studio-subbar">
                    <div>
                      <span className="studio-subbar-title">{toolName(activeTool)}</span>
                      <span className="studio-subbar-desc">{toolDescription(activeTool)}</span>
                    </div>
                    <button type="button" className="panel-close" style={{ padding: '4px 10px', fontSize: 12 }} onClick={closeTool}>
                      <ArrowLeft size={14} /> {t('nav.allTools')}
                    </button>
                  </div>
                )}
                {ActiveComponent && (
                  <Suspense fallback={<div className="notice" style={{ margin: 16 }}>{t('shell.loadingStudio')}</div>}>
                    <ActiveComponent
                      key={activeTool.id}
                      attachedFiles={attachedFiles}
                      attachedText={attachedText}
                      initialQuery={query}
                      preset={preset}
                      onClearFiles={() => {
                        setAttachedFiles([]);
                        setAttachedText('');
                      }}
                      onOpenTool={(id, nextPreset) => {
                        const target = findToolByIdOrSlug(id);
                        if (target) openTool(target, nextPreset);
                      }}
                    />
                  </Suspense>
                )}
              </section>
            ) : (
              <div className="tool-bare-stage">
                {ActiveComponent && (
                  <Suspense fallback={<div className="notice">{t('shell.loadingTool')}</div>}>
                    <ActiveComponent
                      key={activeTool.id}
                      attachedFiles={attachedFiles}
                      attachedText={attachedText}
                      initialQuery={query}
                      preset={preset}
                      onClearFiles={() => {
                        setAttachedFiles([]);
                        setAttachedText('');
                      }}
                      onOpenTool={(id, nextPreset) => {
                        const target = findToolByIdOrSlug(id);
                        if (target) openTool(target, nextPreset);
                      }}
                    />
                  </Suspense>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="results-grid">
              {matchResult.results.slice(0, visibleCount).map((tool, i) => (
                <button
                  key={tool.id}
                  type="button"
                  className={`tool-card ${matchResult.strong && i === 0 ? 'top-match' : ''}`}
                  onClick={() => openTool(tool)}
                >
                  <div className="tool-card-head">
                    <span className="tool-card-title">{toolName(tool)}</span>
                    <span className="tool-card-cat">{categoryLabel(tool.category)}</span>
                  </div>
                  <span className="tool-card-desc">{toolDescription(tool)}</span>
                </button>
              ))}
            </div>
            {visibleCount < matchResult.results.length && (
              <div ref={loadMoreRef} className="row" style={{ justifyContent: 'center', padding: '8px 0' }}>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => setVisibleCount((c) => Math.min(matchResult.results.length, c + 18))}
                >
                  {t('shell.loadMore', { count: matchResult.results.length - visibleCount })}
                </button>
              </div>
            )}
          </>
        )}
      </main>
      </div>

      {/* Bottom Chat Composer */}
      {!isStudio && (
        <div className="composer-wrap">
          <form className="composer-row" onSubmit={handleSubmit}>
            <div className="composer">
              <button
                type="button"
                className="composer-att"
                aria-label={t('shell.attach')}
                title={t('shell.attachTitle')}
                onClick={() => fileInputRef.current?.click()}
              >
                <Plus size={20} />
              </button>
              <textarea
                ref={textareaRef}
                className="composer-input"
                rows={1}
                placeholder={t('shell.composerPlaceholder')}
                aria-label={t('shell.composerPlaceholder')}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (activeTool) closeTool();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
              />
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hide"
                onChange={(e) => {
                  if (e.target.files?.length) handleAddFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>
            <button type="submit" className="composer-go" aria-label={t('shell.go')}>
              {t('shell.go')}
            </button>
          </form>
        </div>
      )}

      {/* All Tools Drawer */}
      {sheet === 'all' && (
        <div className="sheet-backdrop" onClick={() => setSheet('none')}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h2>
                {t('nav.allTools')} ({TOOLS.length}) <small className="app-version">v{version}</small>
              </h2>
              <button type="button" className="btn-ghost btn-sm" aria-label={t('shell.close')} onClick={() => setSheet('none')}>
                <X size={16} />
              </button>
            </div>
            <div className="sheet-body">
              <input
                className="input"
                placeholder={t('shell.filterPlaceholder')}
                value={sheetSearch}
                onChange={(e) => setSheetSearch(e.target.value)}
                autoFocus
              />
              {CATEGORIES.filter((c) => c !== 'All').map((cat) => {
                const needle = sheetSearch.trim().toLocaleLowerCase(locale);
                const items = TOOLS.filter(
                  (tool) =>
                    inCategory(tool, cat) &&
                    (!needle ||
                      [tool.name, tool.description, toolName(tool), toolDescription(tool)].some((s) =>
                        s.toLocaleLowerCase(locale).includes(needle),
                      )),
                );
                if (!items.length) return null;
                return (
                  <div key={cat}>
                    <h3 className="sheet-cat-title">{categoryLabel(cat)} ({items.length})</h3>
                    <div className="sheet-grid">
                      {items.map((t) => (
                        <button key={t.id} type="button" className="sheet-item" onClick={() => openTool(t)}>
                          <b>{toolName(t)}</b>
                          <small>{toolDescription(t)}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* History Drawer */}
      {sheet === 'history' && (
        <div className="sheet-backdrop" onClick={() => setSheet('none')}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <h2>{t('shell.recentHistory')}</h2>
              <button type="button" className="btn-ghost btn-sm" aria-label={t('shell.close')} onClick={() => setSheet('none')}>
                <X size={16} />
              </button>
            </div>
            <div className="sheet-body">
              {history.length === 0 ? (
                <div className="notice">{t('shell.noHistory')}</div>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => {
                      setHistory([]);
                      localStorage.removeItem(HISTORY_KEY);
                    }}
                  >
                    {t('shell.clearHistory')}
                  </button>
                  {history.map((h) => {
                    const tool = findToolByIdOrSlug(h.toolId);
                    if (!tool) return null;
                    return (
                      <button key={h.id} type="button" className="sheet-item" onClick={() => openTool(tool)}>
                        <b>{toolName(tool)}</b>
                        <small>
                          {h.query ? `${t('shell.historyQuery', { query: h.query })} · ` : ''}
                          {new Date(h.timestamp).toLocaleString(intlLocale)}
                        </small>
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <HashRouter>
    <Workspace />
  </HashRouter>
);

export default App;
