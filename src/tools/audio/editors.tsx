import { IconAdjustmentsHorizontal, IconChartHistogram, IconFolder, IconGauge, IconKeyframes, IconListDetails, IconPlugConnected, IconTimeline, IconWaveSquare } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import type { Editor } from '../media/panes';
import { AutoBody, AutoHead } from './Automation';
import { BrowserBody, BrowserHead, LoudBody, LoudHead, MixerBody, MixerHead, PropsBody, ScopeBody, ScopeHead } from './Desk';
import { RackBody, RackHead } from './Rack';
import { TracksBody, TracksHead } from './Tracks';
import { WaveBody, WaveHead } from './WaveEditor';
import './daw.css';

/** Everything a panel can be. The video studio shows the same ones. */
const ALL: Record<string, Editor> = {
  tracks: { name: 'Multitrack', group: 'Edit', icon: IconTimeline, hue: HUE.green, Head: TracksHead, Body: TracksBody },
  wave: { name: 'Waveform', group: 'Edit', icon: IconWaveSquare, hue: HUE.green, Head: WaveHead, Body: WaveBody },
  props: { name: 'Properties', group: 'Edit', icon: IconListDetails, hue: HUE.yellow, Body: PropsBody },
  browser: { name: 'Browser', group: 'Edit', icon: IconFolder, hue: HUE.yellow, Head: BrowserHead, Body: BrowserBody },
  rack: { name: 'Plugins', group: 'Sound', icon: IconPlugConnected, hue: HUE.blue, Head: RackHead, Body: RackBody },
  auto: { name: 'Automation', group: 'Sound', icon: IconKeyframes, hue: HUE.yellow, Head: AutoHead, Body: AutoBody },
  mixer: { name: 'Mixer', group: 'Sound', icon: IconAdjustmentsHorizontal, hue: HUE.blue, Head: MixerHead, Body: MixerBody },
  scope: { name: 'Analyser', group: 'Measure', icon: IconChartHistogram, hue: HUE.red, Head: ScopeHead, Body: ScopeBody },
  loud: { name: 'Loudness', group: 'Measure', icon: IconGauge, hue: HUE.red, Head: LoudHead, Body: LoudBody },
};
export const EDITORS: Record<string, Editor> = Object.fromEntries(Object.entries(ALL).map(([id, e]) => [id, { ...e, own: 'is-daw' }]));
/** The order on a phone, most used first. */
export const SHELF = ['rack', 'wave', 'mixer', 'auto', 'browser', 'props', 'scope', 'loud'];
