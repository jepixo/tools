import React from 'react';
import type { ToolCategory } from '../types/tool';

// One standalone SVG per tool id. They are painted through a CSS mask, so any colour or gradient can fill them.
const files = import.meta.glob<string>('./tool-icons/*.svg', { query: '?raw', import: 'default', eager: true });
const MASKS = Object.fromEntries(Object.entries(files).map(([path, svg]) => [path.slice(path.lastIndexOf('/') + 1, -4), `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`]));
export const iconMask = (id: string) => MASKS[id] ?? MASKS['ui-toolkit'];

/** Suite's four lamp colours. */
export const HUE = { yellow: '#F2AA00', blue: '#3FC8FF', red: '#E03131', green: '#3FC557' };
const { yellow, blue, red, green } = HUE;
export const CATEGORY_HUE: Record<ToolCategory, string> = {
  PDF: blue, 'File Conversion': yellow, Images: blue, Audio: green, Video: red, Text: green, Developer: yellow, Calculators: red, Student: green, Utilities: blue,
};
/** A tool wears its category's colour; Video Studio sits among the images but is red inside. */
export const hueOf = (t: { id: string; category: ToolCategory }) => (t.id === 'video-studio' ? red : CATEGORY_HUE[t.category]);

export const ToolIcon: React.FC<{ id: string; className?: string }> = ({ id, className }) => (
  <span aria-hidden className={`tool-glyph${className ? ` ${className}` : ''}`} style={{ '--glyph': iconMask(id) } as React.CSSProperties} />
);
