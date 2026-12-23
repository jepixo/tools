// Reserved for the studio UI. Keys must start with `studio.`; add the same keys to
// ../<locale>/studio.ts for every other locale, then run `npm run i18n:check`.
import type { Message } from '../..';

export default {} satisfies Record<`studio.${string}`, Message>;
