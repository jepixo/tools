/** The text styles of the image studio, for the texts of a video. */
import React from 'react';
import { TextLooks } from '../../studio/Shelves';
import { TEXT_STYLES } from './model';
import { useStudio } from './studio';
import { worn } from './words';

export const TextWords: React.FC = () => {
  const s = useStudio(), x = s.sel?.kind === 'text' ? s.project.texts.find((t) => t.id === s.sel!.id && !t.sticker) : undefined, plain = TEXT_STYLES[0].style;
  return <TextLooks chosen={x?.id} onNew={() => s.addText({ ...plain, text: 'Your text' })} onPick={(l) => (x ? s.onText(x.id, worn(l)) : s.addText({ ...plain, text: l.name, motion: 'none', ...worn(l) }))} />;
};
