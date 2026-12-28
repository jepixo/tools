import { BOOK } from './book';
import './nature';
import './living';
import './home';
import './action';

export interface Entry { id: string; name: string; cat: string; tags: string; loop?: boolean }
/** Everything that the library can make. */
export const ENTRIES: Entry[] = BOOK;
