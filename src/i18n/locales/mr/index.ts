import type { LocaleBundle } from '../..';
import ui from './ui';
import shell from './shell';
import studio from './studio';
import tools from './tools';

const bundle: LocaleBundle = { messages: { ...ui, ...shell, ...studio }, tools };
export default bundle;
