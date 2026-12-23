import type { LocaleBundle } from '../..';
import ui from './ui';
import studio from './studio';
import tools from './tools';

const bundle: LocaleBundle = { messages: { ...ui, ...studio }, tools };
export default bundle;
