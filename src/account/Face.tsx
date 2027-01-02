import React, { useState } from 'react';
import { IconUserFilled } from '@tabler/icons-react';
import type { Who } from './account';
import './account.css';

/** Whoever is signed in, as a small round picture: their photo, or their first letter where there is none. */
export const Face: React.FC<{ who: Who | null }> = ({ who }) => {
  const [broken, setBroken] = useState('');
  const photo = who?.photo && who.photo !== broken ? who.photo : '';
  return (
    <span className="face" aria-hidden>
      {/* Google turns away photo requests that say which page asks. */}
      {photo ? <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(photo)} /> : who ? <b>{(who.name || who.email).slice(0, 1).toUpperCase()}</b> : <IconUserFilled size="68%" />}
    </span>
  );
};
