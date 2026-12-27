import { search, type Asked } from './regex';
onmessage = (e: MessageEvent<{ id: number; ask: Asked }>) => postMessage({ id: e.data.id, ...search(e.data.ask) });
