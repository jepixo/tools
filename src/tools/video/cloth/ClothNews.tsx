import React, { useEffect, useState } from 'react';
import type { Engine } from '../engine';
import { newsNow } from './news';

/** Says in the player how far cloth is that is still being worked out, and why it is not there if something went wrong. */
export const ClothNews: React.FC<{ engine: Engine }> = ({ engine }) => {
  const [text, setText] = useState(''); useEffect(() => { const id = setInterval(() => setText(engine.exporting ? '' : newsNow()), 250); return () => clearInterval(id); }, [engine]);
  return text ? <p className="ms-news" role="status">{text}</p> : null;
};
