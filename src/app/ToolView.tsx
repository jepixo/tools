import React, { useEffect, useRef } from 'react';
import { IconMessageCirclePlus, IconX } from '@tabler/icons-react';
import type { ToolDefinition } from '../types/tool';
import { CATEGORY_HUE, ToolIcon } from './ToolIcon';
import { ToolLamp, type LampHandle } from './ToolLamp';
import { mechanics } from './mechanics';
import { S } from './strings';
import './tool.css';

/** The picked suggestion, running beside the list. */
export const ToolStage: React.FC<{ tool: ToolDefinition; children: React.ReactNode }> = ({ tool, children }) => {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => mechanics(body.current!, () => null), []);
  return <section className="ask-stage" style={{ '--hue': CATEGORY_HUE[tool.category] } as React.CSSProperties} aria-label={tool.name}><div className="tool-scroll"><div ref={body} className="tool-body">{children}</div></div></section>;
};

/** An open tool: its icon under a lamp, its name, and the tool itself. */
export const ToolView: React.FC<{ tool: ToolDefinition; related: ToolDefinition[]; onClose: () => void; onOpen: (t: ToolDefinition) => void; /** Opens the ask box where it is put away to save room. */ onAsk?: () => void; asking?: boolean; children: React.ReactNode }> = ({ tool, related, onClose, onOpen, onAsk, asking, children }) => {
  const body = useRef<HTMLDivElement>(null), lamp = useRef<LampHandle>(null);
  useEffect(() => mechanics(body.current!, () => lamp.current), []);
  return (
    <section className="tool-view" style={{ '--hue': CATEGORY_HUE[tool.category] } as React.CSSProperties} aria-label={tool.name}>
      <header className="tool-head">
        <ToolLamp ref={lamp} id={tool.id} />
        <div><h1><span>{tool.name}</span>{onAsk && <button type="button" className="tool-ask" aria-label={S.askLabel} aria-expanded={asking} onClick={onAsk}><IconMessageCirclePlus size={24} stroke={2} /></button>}<button type="button" className="tool-close" aria-label={S.close} data-tip={S.close} onClick={onClose}><IconX size={20} stroke={2.4} /></button></h1><p>{tool.description}</p></div>
      </header>
      <div className="tool-scroll"><div ref={body} className="tool-body">{children}</div>
        {related.length > 0 && <nav className="tool-related" aria-label={S.related}><h2>{S.related}</h2><div>{related.map((t) => <button key={t.id} type="button" style={{ '--hue': CATEGORY_HUE[t.category] } as React.CSSProperties} onClick={() => onOpen(t)}><ToolIcon id={t.id} />{t.name}</button>)}</div></nav>}
      </div>
    </section>
  );
};
