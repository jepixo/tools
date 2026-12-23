import React from 'react';
import { IconArrowsExchange, IconCalculator, IconCode, IconFileTypePdf, IconPhoto, IconSchool, IconTextSize, IconTool, IconWaveSine } from '@tabler/icons-react';
import type { ToolCategory } from '../types/tool';
export const CATEGORY: Record<ToolCategory, { icon: React.ReactNode; tint: string }> = {
  'File Conversion': { icon: <IconArrowsExchange size={20} />, tint: '#f9dc5c' }, PDF: { icon: <IconFileTypePdf size={20} />, tint: '#f28473' },
  Images: { icon: <IconPhoto size={20} />, tint: '#a594f9' }, Audio: { icon: <IconWaveSine size={20} />, tint: '#8fcbf8' }, Text: { icon: <IconTextSize size={20} />, tint: '#eaeaea' },
  Developer: { icon: <IconCode size={20} />, tint: '#94d197' }, Calculators: { icon: <IconCalculator size={20} />, tint: '#f6ae2d' }, Student: { icon: <IconSchool size={20} />, tint: '#c9aee6' }, Utilities: { icon: <IconTool size={20} />, tint: '#d7dcdc' },
};
