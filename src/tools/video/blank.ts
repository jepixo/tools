import { withBoards } from '../../studio/boards';
import { make } from '../../studio/model';
import { newDoc } from '../../studio/store';
import { TIME } from '../../studio/time';
import { uid } from '../media/kit';
import { facts } from './design';
import type { Asset, Design } from './model';

/** A see-through page as large as the video, that moves. */
export function blank(w: number, h: number, fps: number, name: string): Asset {
  const page = make.page(w, h, 'Page 1', { bg: null, margin: 0, time: { ...TIME, len: 5, fps: Math.min(60, Math.max(1, Math.round(fps))), loop: true } }), design: Design = { doc: withBoards(newDoc(name, [page])), page: page.id };
  return { id: uid(), name, kind: 'image', url: '', duration: 0, w, h, design, ...facts(design) };
}
