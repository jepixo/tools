import { Color } from '../parts/Color';
import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { copyToClipboard, triggerDownload } from '../../utils/format';
import { Dial } from '../parts/Dial';
import { Reel } from '../parts/Reel';
import { Drum } from '../parts/Drum';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Select } from '../parts/Select';

/* 1. CGPA to Percentage */
export const CgpaTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [cgpa, setCgpa] = useState(8.5);
  const [scale, setScale] = useState(9.5);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('student.cgpa')}</span><input className="input" type="number" step={0.01} value={cgpa} onChange={(e) => setCgpa(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('student.multiplier')}</span><input className="input" type="number" step={0.1} value={scale} onChange={(e) => setScale(Number(e.target.value))} /></label>
      </div>
      <div className="stat-card"><div className="stat-label">{t('student.equivalent')}</div><Drum>{(cgpa * scale).toFixed(2)}%</Drum></div>
    </div>
  );
};

/* 2. Attendance Calculator */
export const AttendanceTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [attended, setAttended] = useState(42);
  const [total, setTotal] = useState(55);
  const [target, setTarget] = useState(75);
  const current = total ? (attended / total) * 100 : 0;
  const need = current < target ? Math.ceil((target * total - 100 * attended) / Math.max(0, 100 - target)) : 0;
  const canSkip = current >= target ? Math.floor((100 * attended - target * total) / Math.max(0, target)) : 0;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('student.attended')}</span><input className="input" type="number" value={attended} onChange={(e) => setAttended(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('student.total')}</span><input className="input" type="number" value={total} onChange={(e) => setTotal(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('student.target')}</span><input className="input" type="number" value={target} onChange={(e) => setTarget(Number(e.target.value))} /></label>
      </div>
      <div className="grid-2">
        <div className="stat-card"><div className="stat-label">{t('student.current')}</div><Drum>{current.toFixed(1)}%</Drum></div>
        <div className="stat-card"><div className="stat-label">{t(current < target ? 'student.mustAttend' : 'student.canSkip')}</div><Drum>{Number.isFinite(need) && Number.isFinite(canSkip) ? t('student.classes', { count: current < target ? need : canSkip }) : '—'}</Drum></div>
      </div>
    </div>
  );
};

/* 3. Citation Generator */
export const CitationTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [author, setAuthor] = useState('Doe, J.');
  const [year, setYear] = useState('2025');
  const [title, setTitle] = useState('Modern Offline Web Tools');
  const [source, setSource] = useState('Journal of Web Engineering');
  const [style, setStyle] = useState<'APA' | 'MLA' | 'Chicago'>('APA');
  const out =
    style === 'APA'
      ? `${author} (${year}). ${title}. ${source}.`
      : style === 'MLA'
        ? `${author} "${title}." ${source}, ${year}.`
        : `${author} "${title}." ${source} (${year}).`;
  return (
    <div className="field" style={{ gap: 10 }}>
      <div className="grid-2">
        <input className="input" placeholder={t('student.author')} value={author} onChange={(e) => setAuthor(e.target.value)} />
        <input className="input" placeholder={t('student.year')} value={year} onChange={(e) => setYear(e.target.value)} />
        <input className="input" placeholder={t('student.title')} value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input" placeholder={t('student.source')} value={source} onChange={(e) => setSource(e.target.value)} />
      </div>
      <div className="row">
        <Select style={{ maxWidth: 160 }} value={style} onChange={(v) => setStyle(v)}>
          <option value="APA">APA</option><option value="MLA">MLA</option><option value="Chicago">Chicago</option>
        </Select>
        <button type="button" className="btn" onClick={() => copyToClipboard(out)}>{t('student.copyCitation')}</button>
      </div>
      <div className="notice">{out}</div>
    </div>
  );
};

/* 4. Pomodoro Timer */
export const PomodoroTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [sec, setSec] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => { if (!sec) setRunning(false); }, [sec]);
  return (
    <div className="field" style={{ gap: 12, alignItems: 'center', textAlign: 'center' }}>
      <Dial seconds={sec} running={running} label={t('student.focus')} onWind={(s) => { setRunning(false); setSec(s); }} />
      <div className="row">
        <button type="button" className="btn" disabled={!sec} onClick={() => setRunning((r) => !r)}>{t(running ? 'student.pause' : 'student.start')}</button>
        <button type="button" className="btn-ghost" onClick={() => { setRunning(false); setSec(25 * 60); }}>{t('student.focus')}</button>
        <button type="button" className="btn-ghost" onClick={() => { setRunning(false); setSec(5 * 60); }}>{t('student.break')}</button>
      </div>
    </div>
  );
};

/* 5. QR Code Generator */
export const QrCodeTool: React.FC<ToolContextProps> = ({ preset, initialQuery }) => {
  const { t, intlLocale } = useI18n();
  const [text, setText] = useState((preset?.text as string) || (initialQuery?.startsWith('http') ? initialQuery : 'https://jepixo.com'));
  const [dataUrl, setDataUrl] = useState('');
  useEffect(() => {
    if (!text.trim()) { setDataUrl(''); return; }
    QRCode.toDataURL(text, { width: 320, margin: 2 }).then(setDataUrl).catch(() => setDataUrl(''));
  }, [text]);
  return (
    <div className="field" style={{ gap: 12 }}>
      <input className="input" placeholder={t('student.qrPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
      {dataUrl && (
        <div className="row" style={{ gap: 16 }}>
          <img src={dataUrl} alt={t('student.qrAlt')} style={{ width: 180, height: 180, borderRadius: 14 }} />
          <button type="button" className="dl-link" onClick={async () => triggerDownload(await (await fetch(dataUrl)).blob(), 'qrcode.png')}>
            <Download size={16} /> {t('student.downloadQr')}
          </button>
        </div>
      )}
    </div>
  );
};

/* 6. Password Generator */
export const PasswordGenTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [len, setLen] = useState(16);
  const [symbols, setSymbols] = useState(true);
  const gen = (length = len, symbolsToo = symbols) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' + (symbolsToo ? '!@#$%^&*_-+=' : '');
    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => chars[n % chars.length]).join('');
  };
  const [pw, setPw] = useState(() => gen());
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="row">
        <label className="row" style={{ gap: 6 }}><span>{t('student.length', { count: len })}</span><input type="range" min={8} max={48} value={len} onChange={(e) => { const n = Number(e.target.value); setLen(n); setPw(gen(n)); }} /></label>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={symbols} onChange={(e) => { setSymbols(e.target.checked); setPw(gen(len, e.target.checked)); }} /><span>{t('student.symbols')}</span></label>
        <button type="button" className="btn" onClick={() => setPw(gen())}>{t('student.regenerate')}</button>
        <button type="button" className="btn-ye" onClick={() => copyToClipboard(pw)}>{t('common.copy')}</button>
      </div>
      <div className="stat-card"><Drum each style={{ fontFamily: 'var(--mono)', fontSize: 18 }}>{pw}</Drum></div>
    </div>
  );
};

/* 7. Color Converter */
export const ColorConverterTool: React.FC<ToolContextProps> = ({ preset }) => {
  const [hex, setHex] = useState((preset?.text as string)?.startsWith('#') ? (preset?.text as string) : '#1f3dff');
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const valid = /^[0-9a-f]*$/i.test(clean);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="row">
        <Color label="HEX" value={valid ? `#${full}` : '#000000'} onChange={setHex} />
        <input className="input mono" style={{ maxWidth: 160 }} value={hex} onChange={(e) => setHex(e.target.value)} />
      </div>
      <div className="grid-2">
        <div className="stat-card"><div className="stat-label">HEX</div><Drum style={{ fontFamily: 'var(--mono)', fontSize: 18 }}>{valid ? `#${full.toUpperCase()}` : '—'}</Drum></div>
        <div className="stat-card"><div className="stat-label">RGB</div><Drum style={{ fontFamily: 'var(--mono)', fontSize: 18 }}>{valid ? `rgb(${r}, ${g}, ${b})` : '—'}</Drum></div>
      </div>
    </div>
  );
};

/* 8. Time Zone Converter */
export const TimeZoneTool: React.FC<ToolContextProps> = () => {
  const { intlLocale } = useI18n();
  const zones = ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney'];
  const [now] = useState(() => new Date());
  return (
    <div className="grid-2">
      {zones.map((tz) => (
        <div key={tz} className="stat-card">
          <div className="stat-label">{tz}</div>
          <Drum style={{ fontSize: 16 }}>{now.toLocaleString(intlLocale ?? 'en-US', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' })}</Drum>
        </div>
      ))}
    </div>
  );
};

/* 9. Random Picker & Teams */
export const RandomPickerTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [itemsText, setItemsText] = useState('Alice\nBob\nCharlie\nDiana\nEvan\nFiona');
  const [teamsCount, setTeamsCount] = useState(2);
  const [winner, setWinner] = useState('');
  const [spin, setSpin] = useState(0);
  const [teams, setTeams] = useState<string[][]>([]);
  const items = itemsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

  const pickOne = () => {
    if (!items.length) return;
    setWinner(items[Math.floor(Math.random() * items.length)]);
    setSpin((n) => n + 1);
    setTeams([]);
  };
  const makeTeams = () => {
    if (!items.length) { setTeams([]); return; }
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
    const k = Math.min(Math.max(2, Math.trunc(teamsCount) || 2), shuffled.length);
    const groups: string[][] = Array.from({ length: k }, () => []);
    shuffled.forEach((it, idx) => groups[idx % k].push(it));
    setTeams(groups);
    setWinner('');
  };

  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea" rows={5} value={itemsText} onChange={(e) => setItemsText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={pickOne}>{t('student.pickOne')}</button>
        <input className="input" style={{ width: 70 }} type="number" min={2} max={10} aria-label={t('student.teamCount')} value={teamsCount} onChange={(e) => setTeamsCount(Number(e.target.value))} />
        <button type="button" className="btn-ye" onClick={makeTeams}>{t('student.splitTeams')}</button>
      </div>
      {winner && <div className="stat-card"><div className="stat-label">{t('student.winner')}</div><Reel names={items.length ? items : [winner]} winner={winner} spin={spin} /></div>}
      {teams.length > 0 && (
        <div className="grid-2">
          {teams.map((g, i) => (
            <div key={i} className="stat-card"><div className="stat-label">{t('student.team', { number: i + 1 })}</div><div>{g.join(', ')}</div></div>
          ))}
        </div>
      )}
    </div>
  );
};
