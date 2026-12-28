import { BOOK } from './book';
import './nature';
import './living';
import './home';
import './action';
import './motion';
import './signal';
import './places';

export interface Entry { id: string; name: string; cat: string; tags: string; loop?: boolean }
/** Everything that the library can make. */
export const ENTRIES: Entry[] = BOOK;
