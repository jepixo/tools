import type { ComponentType } from 'react';

export type ToolCategory =
  | 'File Conversion'
  | 'PDF'
  | 'Images'
  | 'Audio'
  | 'Video'
  | 'Text'
  | 'Developer'
  | 'Calculators'
  | 'Student'
  | 'Utilities';

export interface ToolContextProps {
  attachedFiles: File[];
  attachedText: string;
  initialQuery: string;
  preset?: Record<string, unknown>;
  onClearFiles: () => void;
  onOpenTool: (toolId: string, preset?: Record<string, unknown>) => void;
}

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  category: ToolCategory;
  categories?: ToolCategory[];
  description: string;
  keywords: string[];
  phrases: string[];
  accepts?: ('pdf' | 'image' | 'audio' | 'video' | 'text')[];
  /** Kinds of file it opens by their ending, such as docx. It gets them as files, also those that are text. */
  opens?: string[];
  popular?: boolean;
  badge?: string;
  component: ComponentType<ToolContextProps>;
}

export interface HistoryEntry {
  id: string;
  toolId: string;
  toolName: string;
  query?: string;
  timestamp: number;
}
