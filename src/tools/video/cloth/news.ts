/** What the player says while cloth is being worked out, or could not be. One for each cloth, with the moment it was said. */
export const clothNews = new Map<object, { text: string; at: number }>();
/** The newest of them. Whoever has nothing to say any more goes quiet by itself. */
export const newsNow = () => { let best: { text: string; at: number } | undefined; for (const n of clothNews.values()) if (n.at > performance.now() - 1500 && (!best || n.at > best.at)) best = n; return best?.text ?? ''; };
