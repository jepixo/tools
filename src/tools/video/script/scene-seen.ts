import { F64, I32, type T } from './blood';
/** What a script knows without being told: the moment in seconds, the picture counted from 1, and how many points there are. */
export const SEEN: Record<string, T> = { time: F64, frame: I32, count: I32 };
