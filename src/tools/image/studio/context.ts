import { createContext, useContext } from 'react';
import type { Page } from '../../../studio/model';
import type { Kind } from './kinds';
/** What the panels of the image studio ask of the studio around them. */
export interface ImageApi { /** Puts files that are at hand into the design. */ give: (files: File[]) => void; /** Paints what lies beneath a page without a background, in page units. True when it did. */ under?: (g: CanvasRenderingContext2D, p: Page) => boolean; /** Pictures, documents or drawings. */ kind: Kind; /** The tools shown while nothing is selected. */ base?: string; /** Asks for a signature. */ sign: () => void; compact: boolean; /** A phone on its side. */ lying: boolean; /** Where the tools go on a phone on its side: the rail on the left. */ rail?: HTMLElement | null; /** Opens a panel, wherever it fits. */ show: (kind: string, opt?: Record<string, unknown>) => void; /** Asks for pictures to put on the page. */ pictures: () => void; /** Asks for a picture that goes into a layer. */ replace: (id: string) => void; files: (f: File[], at?: { x: number; y: number }) => void; open: () => void; fresh: () => void; /** Only the canvas is shown. */ full: boolean; setFull: (on: boolean) => void; extra: { carry: (board: string) => void } }
export const ImageContext = createContext<ImageApi>(null!);
export const useImage = () => useContext(ImageContext);
