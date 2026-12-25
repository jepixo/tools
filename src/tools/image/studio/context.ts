import { createContext, useContext } from 'react';
/** What the panels of the image studio ask of the studio around them. */
export interface ImageApi { compact: boolean; /** Opens a panel, wherever it fits. */ show: (kind: string, opt?: Record<string, unknown>) => void; /** Asks for pictures to put on the page. */ pictures: () => void; /** Asks for a picture that goes into a layer. */ replace: (id: string) => void; files: (f: File[], at?: { x: number; y: number }) => void; open: () => void; fresh: () => void; /** Only the canvas is shown. */ full: boolean; setFull: (on: boolean) => void; extra: { carry: (board: string) => void } }
export const ImageContext = createContext<ImageApi>(null!);
export const useImage = () => useContext(ImageContext);
