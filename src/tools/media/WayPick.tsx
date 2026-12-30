import React from 'react';
import { cx } from '../../ui';
import { Pop } from './panes';
import './wayPick.css';

/** The choice of a program that people know, at the top of a studio: panels, mouse and keys then go the way of that one. */
export const WayPick: React.FC<{ ways: { id: string; name: string; about: string }[]; now: string; onPick: (id: string) => void; note: string }> = ({ ways, now, onPick, note }) => <Pop tip="Work the way you are used to" wide className="wy-b" button={<span>{ways.find((w) => w.id === now)?.name}</span>}>{(shut) => <div className="wy"><h4>Work the way you are used to</h4>{ways.map((w) => <button key={w.id} type="button" className={cx(w.id === now && 'is-on')} aria-pressed={w.id === now} onClick={() => { shut(); onPick(w.id); }}><b>{w.name}</b><small>{w.about}</small></button>)}<p className="ms-note">{note}</p></div>}</Pop>;
