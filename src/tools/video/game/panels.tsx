import React, { Suspense, lazy } from 'react';
import { IconDeviceGamepad2, IconFolders, IconListDetails, IconPlugConnected, IconGridDots } from '@tabler/icons-react';
import { HUE } from '../../../app/ToolIcon';
import type { Editor } from '../../media/panes';

const Part = lazy(() => import('./parts').then((m) => ({ default: m.GamePart })));
const part = (kind: string, name: string, icon: Editor['icon'], hue: string): Editor => ({ name, group: 'Game', icon, hue, Head: (p) => <Suspense fallback={null}><Part {...p} kind={kind} head /></Suspense>, Body: (p) => <Suspense fallback={null}><Part {...p} kind={kind} /></Suspense> });
/** The panels a game is played and watched in. They stand in every studio with a timeline, and are only loaded once one is open. */
export const GAMES: Record<string, Editor> = { play: part('play', 'Game', IconDeviceGamepad2, HUE.green), output: part('output', 'Output', IconListDetails, HUE.green), signals: part('signals', 'Signals', IconPlugConnected, HUE.green), gamedraw: { ...part('gamedraw', '2D', IconGridDots, HUE.green), full: true }, gamefiles: part('gamefiles', 'Files', IconFolders, HUE.green) };
