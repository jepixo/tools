import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface DropZoneProps {
  accept: string;
  multiple?: boolean;
  label: string;
  hint?: string;
  onFiles: (files: File[]) => void;
}

export const DropZone: React.FC<DropZoneProps> = ({
  accept,
  multiple = false,
  label,
  hint,
  onFiles,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const filterAccepted = (list: FileList | File[]) => {
    const tokens = accept.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const arr = Array.from(list).filter((file) => {
      if (!tokens.length || tokens.includes('*/*')) return true;
      const type = file.type.toLowerCase();
      const name = file.name.toLowerCase();
      return tokens.some((tok) => {
        if (tok.startsWith('.')) return name.endsWith(tok);
        if (tok.endsWith('/*')) return type.startsWith(tok.slice(0, -1));
        return type === tok;
      });
    });
    if (!arr.length) return;
    onFiles(multiple ? arr : [arr[0]]);
  };

  return (
    <div
      className={`dropzone${over ? ' dragover' : ''}`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setOver(false);
        if (e.dataTransfer.files?.length) filterAccepted(e.dataTransfer.files);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <Upload size={20} />
      <span>{label}</span>
      {hint && <small style={{ color: 'var(--mute)', fontWeight: 400 }}>{hint}</small>}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hide"
        onChange={(e) => {
          if (e.target.files?.length) filterAccepted(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
};
