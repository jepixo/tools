import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { copyToClipboard, triggerDownload } from '../../utils/format';
import type { ToolContextProps } from '../../types/tool';

/* 1. CGPA to Percentage */
export const CgpaTool: React.FC<ToolContextProps> = () => {
  const [cgpa, setCgpa] = useState(8.5);
  const [scale, setScale] = useState(9.5);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">CGPA</span><input className="input" type="number" step={0.01} value={cgpa} onChange={(e) => setCgpa(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">Multiplier (CBSE=9.5, VTU=10)</span><input className="input" type="number" step={0.1} value={scale} onChange={(e) => setScale(Number(e.target.value))} /></label>
      </div>
      <div className="stat-card"><div className="stat-label">Equivalent Percentage</div><div className="stat-val">{(cgpa * scale).toFixed(2)}%</div></div>
    </div>
  );
};

/* 2. Attendance Calculator */
export const AttendanceTool: React.FC<ToolContextProps> = () => {
  const [attended, setAttended] = useState(42);
  const [total, setTotal] = useState(55);
  const [target, setTarget] = useState(75);
  const current = total ? (attended / total) * 100 : 0;
  const need = current < target ? Math.ceil((target * total - 100 * attended) / (100 - target)) : 0;
  const canSkip = current >= target ? Math.floor((100 * attended - target * total) / target) : 0;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">Classes Attended</span><input className="input" type="number" value={attended} onChange={(e) => setAttended(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">Total Classes</span><input className="input" type="number" value={total} onChange={(e) => setTotal(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">Target %</span><input className="input" type="number" value={target} onChange={(e) => setTarget(Number(e.target.value))} /></label>
      </div>
      <div className="grid-2">
        <div className="stat-card"><div className="stat-label">Current Attendance</div><div className="stat-val">{current.toFixed(1)}%</div></div>
        <div className="stat-card"><div className="stat-label">{current < target ? 'Must Attend Next' : 'Can Safely Skip'}</div><div className="stat-val">{current < target ? `${need} classes` : `${canSkip} classes`}</div></div>
      </div>
    </div>
  );
};

/* 3. Citation Generator */
export const CitationTool: React.FC<ToolContextProps> = () => {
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
        <input className="input" placeholder="Author" value={author} onChange={(e) => setAuthor(e.target.value)} />
        <input className="input" placeholder="Year" value={year} onChange={(e) => setYear(e.target.value)} />
        <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input" placeholder="Journal / Website" value={source} onChange={(e) => setSource(e.target.value)} />
      </div>
      <div className="row">
        <select className="select" style={{ maxWidth: 160 }} value={style} onChange={(e) => setStyle(e.target.value as any)}>
          <option value="APA">APA</option><option value="MLA">MLA</option><option value="Chicago">Chicago</option>
        </select>
        <button type="button" className="btn" onClick={() => copyToClipboard(out)}>Copy Citation</button>
      </div>
      <div className="notice">{out}</div>
    </div>
  );
};

/* 4. Pomodoro Timer */
export const PomodoroTool: React.FC<ToolContextProps> = () => {
  const [sec, setSec] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [running]);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return (
    <div className="field" style={{ gap: 12, alignItems: 'center', textAlign: 'center' }}>
      <div style={{ fontFamily: 'Archivo Black, sans-serif', fontSize: 56 }}>{mm}:{ss}</div>
      <div className="row">
        <button type="button" className="btn" onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Start'}</button>
        <button type="button" className="btn-ghost" onClick={() => { setRunning(false); setSec(25 * 60); }}>25m Focus</button>
        <button type="button" className="btn-ghost" onClick={() => { setRunning(false); setSec(5 * 60); }}>5m Break</button>
      </div>
    </div>
  );
};

/* 5. QR Code Generator */
export const QrCodeTool: React.FC<ToolContextProps> = ({ preset, initialQuery }) => {
  const [text, setText] = useState((preset?.text as string) || (initialQuery?.startsWith('http') ? initialQuery : 'https://jepixo.com'));
  const [dataUrl, setDataUrl] = useState('');
  useEffect(() => {
    if (!text.trim()) { setDataUrl(''); return; }
    QRCode.toDataURL(text, { width: 320, margin: 2 }).then(setDataUrl).catch(() => setDataUrl(''));
  }, [text]);
  return (
    <div className="field" style={{ gap: 12 }}>
      <input className="input" placeholder="URL or text for QR code…" value={text} onChange={(e) => setText(e.target.value)} />
      {dataUrl && (
        <div className="row" style={{ gap: 16 }}>
          <img src={dataUrl} alt="QR Code" style={{ width: 180, height: 180, border: '2px solid var(--k)' }} />
          <button type="button" className="dl-link" onClick={async () => triggerDownload(await (await fetch(dataUrl)).blob(), 'qrcode.png')}>
            <Download size={16} /> Download QR PNG
          </button>
        </div>
      )}
    </div>
  );
};

/* 6. Password Generator */
export const PasswordGenTool: React.FC<ToolContextProps> = () => {
  const [len, setLen] = useState(16);
  const [symbols, setSymbols] = useState(true);
  const gen = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' + (symbols ? '!@#$%^&*_-+=' : '');
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => chars[n % chars.length]).join('');
  };
  const [pw, setPw] = useState(gen);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="row">
        <label className="row" style={{ gap: 6 }}><span>Length ({len})</span><input type="range" min={8} max={48} value={len} onChange={(e) => setLen(Number(e.target.value))} /></label>
        <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} /><span>Symbols</span></label>
        <button type="button" className="btn" onClick={() => setPw(gen())}>Regenerate</button>
        <button type="button" className="btn-ye" onClick={() => copyToClipboard(pw)}>Copy</button>
      </div>
      <div className="stat-card"><div className="stat-val" style={{ fontFamily: 'var(--mono)', fontSize: 18 }}>{pw}</div></div>
    </div>
  );
};

/* 7. Color Converter */
export const ColorConverterTool: React.FC<ToolContextProps> = ({ preset }) => {
  const [hex, setHex] = useState((preset?.text as string)?.startsWith('#') ? (preset?.text as string) : '#1f3dff');
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="row">
        <input type="color" value={`#${full}`} onChange={(e) => setHex(e.target.value)} />
        <input className="input mono" style={{ maxWidth: 160 }} value={hex} onChange={(e) => setHex(e.target.value)} />
      </div>
      <div className="grid-2">
        <div className="stat-card"><div className="stat-label">HEX</div><div className="stat-val" style={{ fontFamily: 'var(--mono)', fontSize: 18 }}>#{full.toUpperCase()}</div></div>
        <div className="stat-card"><div className="stat-label">RGB</div><div className="stat-val" style={{ fontFamily: 'var(--mono)', fontSize: 18 }}>rgb({r}, {g}, {b})</div></div>
      </div>
    </div>
  );
};

/* 8. Time Zone Converter */
export const TimeZoneTool: React.FC<ToolContextProps> = () => {
  const zones = ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney'];
  const [now] = useState(() => new Date());
  return (
    <div className="grid-2">
      {zones.map((tz) => (
        <div key={tz} className="stat-card">
          <div className="stat-label">{tz}</div>
          <div className="stat-val" style={{ fontSize: 16 }}>{now.toLocaleString('en-US', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' })}</div>
        </div>
      ))}
    </div>
  );
};

/* 9. Random Picker & Teams */
export const RandomPickerTool: React.FC<ToolContextProps> = () => {
  const [itemsText, setItemsText] = useState('Alice\nBob\nCharlie\nDiana\nEvan\nFiona');
  const [teamsCount, setTeamsCount] = useState(2);
  const [winner, setWinner] = useState('');
  const [teams, setTeams] = useState<string[][]>([]);
  const items = itemsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

  const pickOne = () => {
    if (!items.length) return;
    setWinner(items[Math.floor(Math.random() * items.length)]);
    setTeams([]);
  };
  const makeTeams = () => {
    const shuffled = [...items].sort(() => Math.random() - 0.5);
    const k = Math.max(2, Math.min(teamsCount, shuffled.length));
    const groups: string[][] = Array.from({ length: k }, () => []);
    shuffled.forEach((it, idx) => groups[idx % k].push(it));
    setTeams(groups);
    setWinner('');
  };

  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea" rows={5} value={itemsText} onChange={(e) => setItemsText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={pickOne}>Pick 1 Random</button>
        <input className="input" style={{ width: 70 }} type="number" min={2} max={10} value={teamsCount} onChange={(e) => setTeamsCount(Number(e.target.value))} />
        <button type="button" className="btn-ye" onClick={makeTeams}>Split into Teams</button>
      </div>
      {winner && <div className="stat-card"><div className="stat-label">Winner</div><div className="stat-val">{winner}</div></div>}
      {teams.length > 0 && (
        <div className="grid-2">
          {teams.map((g, i) => (
            <div key={i} className="stat-card"><div className="stat-label">Team {i + 1}</div><div>{g.join(', ')}</div></div>
          ))}
        </div>
      )}
    </div>
  );
};
