import { Suspense, lazy } from 'react';
import { IconAdjustmentsHorizontal, IconBinaryTree2, IconChartLine, IconCode, IconCube, IconKeyframes } from '@tabler/icons-react';
import { HUE } from '../../../app/ToolIcon';
import type { Editor } from '../../media/panes';

const Part = lazy(() => import('./parts').then((m) => ({ default: m.Part3 })));
const part = (kind: string, name: string, icon: Editor['icon'], hue: string): Editor => ({ name, group: '3D', icon, hue, Head: (p) => <Suspense fallback={null}><Part {...p} kind={kind} head /></Suspense>, Body: (p) => <Suspense fallback={null}><Part {...p} kind={kind} /></Suspense> });
/** The panels for things in space. They can stand in every studio that has the timeline, and are only loaded once one is open. */
export const SOLID: Record<string, Editor> = { view3d: part('view3d', 'Viewport', IconCube, HUE.blue), outline3d: part('outline3d', 'Outliner', IconBinaryTree2, HUE.blue), props3d: part('props3d', 'Properties', IconAdjustmentsHorizontal, HUE.blue), keys3d: part('keys3d', 'Keyframes', IconKeyframes, HUE.yellow), script3d: part('script3d', 'Script', IconCode, HUE.green) };
/** The graph editor, for what is chosen in the scene in place of a whole clip. */
export const CURVES3 = part('curves', 'Curves', IconChartLine, HUE.yellow);
