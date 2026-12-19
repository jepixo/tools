import React, { useState } from 'react';
import { FileText, Image as ImageIcon, Layers, Film } from 'lucide-react';
import { PdfStudioTool } from '../pdf/PdfStudioTools';
import { PdfPageWorkshopTool } from '../pdf/PdfOrganizeTools';
import { ImageStudioTool } from '../image/ImageStudioTool';
import { AnimationStudioTool } from '../image/ImageQuickAndConvertTools';
import type { ToolContextProps } from '../../types/tool';

type StudioTab = 'pdf-editor' | 'pdf-pages' | 'image-editor' | 'animation';

export const UnifiedStudioTool: React.FC<ToolContextProps> = (props) => {
  const hasImage = props.attachedFiles.some(
    (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|avif|gif|bmp|tiff?|psd|tga|qoi|heic)$/i.test(f.name),
  );
  const [tab, setTab] = useState<StudioTab>(hasImage ? 'image-editor' : 'pdf-editor');

  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="row" style={{ background: 'var(--bg)', padding: 8, border: '2px solid var(--k)', gap: 6 }}>
        <button
          type="button"
          className={`btn-ghost btn-sm ${tab === 'pdf-editor' ? 'btn-ye' : ''}`}
          onClick={() => setTab('pdf-editor')}
        >
          <FileText size={14} /> PDF Editor & Forms
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${tab === 'pdf-pages' ? 'btn-ye' : ''}`}
          onClick={() => setTab('pdf-pages')}
        >
          <Layers size={14} /> PDF Page Workshop
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${tab === 'image-editor' ? 'btn-ye' : ''}`}
          onClick={() => setTab('image-editor')}
        >
          <ImageIcon size={14} /> Image Layer Studio
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${tab === 'animation' ? 'btn-ye' : ''}`}
          onClick={() => setTab('animation')}
        >
          <Film size={14} /> Animation Studio
        </button>
      </div>

      {tab === 'pdf-editor' && <PdfStudioTool {...props} />}
      {tab === 'pdf-pages' && <PdfPageWorkshopTool {...props} />}
      {tab === 'image-editor' && <ImageStudioTool {...props} />}
      {tab === 'animation' && <AnimationStudioTool {...props} />}
    </div>
  );
};
