import React, { useEffect, useState } from 'react';
import { IconBrandGoogleFilled, IconLogout, IconMail, IconReceipt } from '@tabler/icons-react';
import { useI18n } from '../i18n';
import { finishLink, load, pendingLink, sendLink, sentTo, useAccount } from './account';
import { Face } from './Face';
import { useNavigate } from 'react-router-dom';
import './account.css';

/** What Firebase says went wrong, and what to tell the person. Closing the Google window is not worth a word. */
type Why = 'popup' | 'domain' | 'off' | 'quota' | 'email' | 'link' | 'network' | 'other';
const WHY: Record<string, Why | ''> = {
  'popup-closed-by-user': '', 'cancelled-popup-request': '', 'user-cancelled': '',
  'popup-blocked': 'popup', 'unauthorized-domain': 'domain', 'unauthorized-continue-uri': 'domain', 'operation-not-allowed': 'off',
  'quota-exceeded': 'quota', 'too-many-requests': 'quota', 'invalid-email': 'email', 'invalid-action-code': 'link', 'expired-action-code': 'link', 'network-request-failed': 'network',
};

/** The inside of the account sheet. */
export const AccountPanel: React.FC<{ /** Why it came up by itself. */ why?: string; /** It is on the account page, not in the sheet. */ onPage?: boolean }> = ({ why, onPage }) => {
  const { t, locale } = useI18n();
  const { who, fire, failed } = useAccount();
  const navigate = useNavigate();
  const [email, setEmail] = useState(sentTo);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>();
  const linked = !!pendingLink();

  const explain = (e: unknown) => {
    console.warn(e);
    const why = WHY[String((e as { code?: string }).code ?? '').replace('auth/', '')] ?? 'other';
    setNote(why ? { text: t(`shell.account.error.${why}`), bad: true } : undefined);
  };
  const during = async (work: () => Promise<unknown>) => {
    setBusy(true); setNote(undefined);
    try { await work(); } catch (e) { explain(e); } finally { setBusy(false); }
  };

  // The library is fetched on opening, so that the Google window can be asked for right at the click.
  // A link opened in the browser it was asked from signs in by itself.
  useEffect(() => { void during(async () => { await load(); if (pendingLink() && sentTo()) await finishLink(sentTo()); }); }, []);

  if (failed) return <div className="account"><p className="account-note is-bad" role="alert">{t('shell.account.error.network')}</p></div>;
  if (who) {
    return (
      <div className="account">
      {why && <p><b>{why}</b></p>}
        <div className="account-who"><Face who={who} /><div>{who.name && <b>{who.name}</b>}<small>{who.email}</small></div></div>
        {!onPage && <button type="button" className="account-button is-main" onClick={() => navigate('/account')}><IconReceipt size={20} />{t('shell.plan.manage')}</button>}
        <p className="account-note">{t('shell.account.local')}</p>
        <button type="button" className="account-button" disabled={busy} onClick={() => void during(async () => { await fire!.leave(); })}><IconLogout size={20} />{t('shell.account.out')}</button>
      </div>
    );
  }
  return (
    <div className="account">
      {why && <p><b>{why}</b></p>}
      {linked ? <p className="account-note">{t('shell.account.confirm')}</p> : <>
        <button type="button" className="account-button is-main" disabled={!fire || busy} onClick={() => void during(() => fire!.google())}><IconBrandGoogleFilled size={20} />{t('shell.account.google')}</button>
        <p className="account-or"><span>{t('shell.account.or')}</span></p>
      </>}
      <form onSubmit={(e) => {
        e.preventDefault(); const to = email.trim();
        void during(async () => { if (linked) await finishLink(to); else { await sendLink(to, locale); setNote({ text: t('shell.account.sent', { email: to }) }); } });
      }}>
        <input type="email" required autoComplete="email" aria-label={t('shell.account.email')} placeholder={t('shell.account.email')} value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" className={`account-button${linked ? ' is-main' : ''}`} disabled={!fire || busy}><IconMail size={20} />{t(linked ? 'shell.account.finish' : 'shell.account.sendLink')}</button>
      </form>
      {note && <p className={`account-note${note.bad ? ' is-bad' : ''}`} role={note.bad ? 'alert' : 'status'}>{note.text}</p>}
    </div>
  );
};
