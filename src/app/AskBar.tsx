import React from 'react';
import { IconArrowRight, IconPaperclip, IconSearch, IconX } from '@tabler/icons-react';
import { Elevated, Typewriter } from '../ui';
import { S } from './strings';

/** Home.dart's search pill: a grey well with typewriter hints beside a round elevated button. */
export const AskBar: React.FC<{ value: string; onChange: (v: string) => void; onGo?: () => void; onAttach?: () => void; inputRef: React.RefObject<HTMLInputElement | null> }> = ({ value, onChange, onGo, onAttach, inputRef }) => (
  <form className="ask" onSubmit={(e) => { e.preventDefault(); onGo?.(); }}>
    <div className="ask-bar">
      <IconSearch size={20} />
      <div className="ask-well">
        {!value && <span className="ask-hint" aria-hidden><Typewriter speed={60} pause={2200} key={S.hints} lines={S.hints.split('\n').map((text) => ({ text }))} /></span>}
        <input ref={inputRef} aria-label={S.askLabel} value={value} onChange={(e) => onChange(e.target.value)} />
        {value && <button type="button" className="ico" aria-label={S.clear} onClick={() => { onChange(''); inputRef.current?.focus(); }}><IconX size={16} /></button>}
      </div>
      {onAttach && <button type="button" className="ico" aria-label={S.dropTitle} data-tip={S.dropTitle} onClick={onAttach}><IconPaperclip size={19} /></button>}
    </div>
    {onGo && <Elevated type="submit" className="round" base="var(--green)" depth={4} radius={99} tip={S.go}><IconArrowRight size={22} /></Elevated>}
  </form>
);
