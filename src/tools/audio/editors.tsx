import { IconAdjustmentsHorizontal, IconChartHistogram, IconFolder, IconGauge, IconGridDots, IconKeyboard, IconKeyframes, IconLayoutGrid, IconListDetails, IconPiano, IconPlugConnected, IconSchema, IconTimeline, IconWaveSine, IconWaveSquare } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import type { Editor } from '../media/panes';
import { AutoBody, AutoHead } from './Automation';
import { BrowserBody, BrowserHead, LoudBody, LoudHead, MixerBody, MixerHead, PropsBody, ScopeBody, ScopeHead } from './Desk';
import { RackBody, RackHead } from './Rack';
import { TracksBody, TracksHead } from './Tracks';
import { WaveBody, WaveHead } from './WaveEditor';
import { GraphBody, GraphHead } from './Graph';
import { InstBody, InstHead } from './Inst';
import { KeysBody, KeysHead } from './Keys';
import { LaunchBody, LaunchHead } from './Launch';
import { NotesBody, NotesHead } from './Notes';
import { StepsBody, StepsHead } from './Steps';
import './daw.css';
import './band.css';

/** Everything a panel can be. The video studio shows the same ones. */
const ALL: Record<string, Editor> = {
  tracks: { name: 'Multitrack', group: 'Edit', icon: IconTimeline, hue: HUE.green, Head: TracksHead, Body: TracksBody },
  wave: { name: 'Waveform', group: 'Edit', icon: IconWaveSquare, hue: HUE.green, Head: WaveHead, Body: WaveBody },
  props: { name: 'Properties', group: 'Edit', icon: IconListDetails, hue: HUE.yellow, Body: PropsBody },
  browser: { name: 'Browser', group: 'Edit', icon: IconFolder, hue: HUE.yellow, Head: BrowserHead, Body: BrowserBody },
  rack: { name: 'Plugins', group: 'Sound', icon: IconPlugConnected, hue: HUE.blue, Head: RackHead, Body: RackBody },
  auto: { name: 'Automation', group: 'Sound', icon: IconKeyframes, hue: HUE.yellow, Head: AutoHead, Body: AutoBody },
  graph: { name: 'Nodes', group: 'Sound', icon: IconSchema, hue: HUE.blue, Head: GraphHead, Body: GraphBody },
  mixer: { name: 'Mixer', group: 'Sound', icon: IconAdjustmentsHorizontal, hue: HUE.blue, Head: MixerHead, Body: MixerBody },
  scope: { name: 'Analyser', group: 'Measure', icon: IconChartHistogram, hue: HUE.red, Head: ScopeHead, Body: ScopeBody },
  loud: { name: 'Loudness', group: 'Measure', icon: IconGauge, hue: HUE.red, Head: LoudHead, Body: LoudBody },
};
export const EDITORS: Record<string, Editor> = Object.fromEntries(Object.entries(ALL).map(([id, e]) => [id, { ...e, own: 'is-daw' }]));
/** What only the audio studio has: everything that plays notes. */
const PLAY: Record<string, Editor> = {
  notes: { name: 'Notes', group: 'Make', icon: IconPiano, hue: HUE.green, Head: NotesHead, Body: NotesBody },
  steps: { name: 'Steps', group: 'Make', icon: IconLayoutGrid, hue: HUE.red, Head: StepsHead, Body: StepsBody },
  launch: { name: 'Clip launcher', group: 'Make', icon: IconGridDots, hue: HUE.yellow, Head: LaunchHead, Body: LaunchBody },
  inst: { name: 'Instrument', group: 'Make', icon: IconWaveSine, hue: HUE.blue, Head: InstHead, Body: InstBody },
  keys: { name: 'Keyboard', group: 'Make', icon: IconKeyboard, hue: HUE.green, Head: KeysHead, Body: KeysBody },
};
export const MAKERS: Record<string, Editor> = Object.fromEntries(Object.entries(PLAY).map(([id, e]) => [id, { ...e, own: 'is-daw is-band' }]));
/** The order on a phone, most used first. */
export const SHELF = ['rack', 'wave', 'mixer', 'auto', 'browser', 'graph', 'props', 'scope', 'loud'];
export const MAKER_SHELF = ['notes', 'steps', 'inst', 'keys', 'launch'];
