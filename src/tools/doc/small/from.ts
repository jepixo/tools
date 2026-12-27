import { pagesOf } from '../../../studio/boards';
import type { Doc, Page } from '../../../studio/model';
export type { Doc, Field, Node, Page } from '../../../studio/model';
/** The pages of a file in their order: the sheets of a workbook, the slides of a deck. */
export const tabsIn = (d: Doc): Page[] => (d.boards ? d.boards.flatMap((b) => pagesOf(d, b.id)) : d.pages).filter((p) => !p.loose);
