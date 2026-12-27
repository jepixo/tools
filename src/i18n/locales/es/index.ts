import type { LocaleBundle } from '../..';
import ui from './ui';
import shell from './shell';
import studio from './studio';
import small from './small';
import tools from './tools';

const bundle: LocaleBundle = { messages: { ...ui, ...shell, ...studio, ...small }, tools };
export default bundle;
