import type { LocaleBundle } from '../..';
import ui from './ui';
import shell from './shell';
import studio from './studio';
import small from './small';
import film from './film';
import quick from './quick';
import apart from './apart';
import tools from './tools';

const bundle: LocaleBundle = { messages: { ...ui, ...shell, ...studio, ...small, ...film, ...apart, ...quick }, tools };
export default bundle;
