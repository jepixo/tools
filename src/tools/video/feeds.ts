/* Pictures that come in by themselves: cameras, shared screens, and films that run by their own clock. The engine asks here before it opens a file. */

type Shown = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement;
export interface Feed { /** What it shows now, if anything has arrived. */ now(): { src: Shown; w: number; h: number } | undefined }
/** By the id of the asset they stand for. */
export const feeds = new Map<string, Feed>();
/** How many pictures of a running film have come so far. It tells whether one has to go to the graphics card again. */
export const arrived = new WeakMap<object, number>();
