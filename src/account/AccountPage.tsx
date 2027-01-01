import React, { useEffect, useState } from 'react';
import { IconArrowLeft } from '@tabler/icons-react';
import { useTheme } from '../app/theme';
import '../app/home.css';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { useAccount } from './account';
import { AccountPanel } from './AccountPanel';
import { PlanPanel } from './PlanPanel';
import { DOCS, type Doc } from './legal';

/** How long the page takes to go; the same as in account.css. */
const LEAVE = 420;

/** Who is signed in, their plan, buying one, and past payments. A locked studio leads here too. It rises over the app
    and goes down again, so what was underneath is still there. */
export const AccountPage: React.FC<{ open: boolean; why?: string; /** A policy page instead of the account. */ doc?: Doc; onBack: () => void }> = ({ open, why, doc, onBack }) => {
  const { t } = useI18n(), { who } = useAccount(), [theme] = useTheme();
  const [there, setThere] = useState(open);
  useEffect(() => {
    if (open) { setThere(true); return; }
    const gone = setTimeout(() => setThere(false), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : LEAVE); return () => clearTimeout(gone);
  }, [open]);
  if (!there && !open) return null;
  const read = doc && DOCS[doc];
  return (
    <div className="landing account-page" data-theme={theme} data-leaving={open ? undefined : ''} inert={!open}>
      <div className="account-column">
        <header><button type="button" aria-label={t('shell.navHome')} onClick={onBack}><IconArrowLeft size={22} /></button><h1>{read?.title ?? t(who ? 'shell.account.account' : 'shell.account.signIn')}</h1></header>
        {read ? <article className="account-legal" lang="en">{read.parts.map(([head, lines]) => <section key={head}>{head && <h2>{head}</h2>}{lines.map((l) => <p key={l}>{l}</p>)}</section>)}</article> : <>
          {why && <p className="account-why">{why}</p>}
          <div className="account-who-box"><AccountPanel onPage /></div>
          <div className="account"><PlanPanel /></div>
        </>}
        <footer className="account-foot" lang="en">{(Object.keys(DOCS) as Doc[]).map((d) => <Link key={d} to={`/${d}`} aria-current={d === doc ? 'page' : undefined}>{DOCS[d].title}</Link>)}</footer>
      </div>
    </div>
  );
};
