import React, { useEffect, useRef } from 'react';
import type { PaneProps } from '../media/panes';
import { Pick } from '../media/kit';
import { LOOKS, plotter, type Look } from '../media/scope';
import { useStudio } from './studio';

const lookOf = (opt: Record<string, unknown>): Look => LOOKS.find((x) => x === opt.look) ?? 'wave';
export const ScopesHead: React.FC<PaneProps> = ({ opt, set }) => <Pick<Look> label="Scope" value={lookOf(opt)} items={[{ value: 'wave', label: 'Light', tip: 'How bright each part of the picture is, left to right' }, { value: 'parade', label: 'RGB', tip: 'Red, green and blue side by side' }, { value: 'hist', label: 'Histogram', tip: 'How much of the picture is dark, middle or bright' }, { value: 'vector', label: 'Colour', tip: 'Which way the colours lean, and how strong they are' }]} onChange={(look) => set({ look })} />;

export const ScopesBody: React.FC<PaneProps> = ({ opt, w, h }) => {
  const { engine } = useStudio(), ref = useRef<HTMLCanvasElement>(null), look = lookOf(opt);
  useEffect(() => {
    const c = ref.current; if (!c || w < 20 || h < 20) return;
    const dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const plot = plotter(c, look);
    return engine.watch(() => plot(engine.picture));
  }, [engine, look, w, h]);
  return <canvas ref={ref} className="ms-scope" role="img" aria-label="Picture scope" />;
};
