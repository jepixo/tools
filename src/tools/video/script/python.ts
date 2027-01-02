import type { Args } from '../mesh/commands';
import { COMMANDS } from '../mesh/commands';
import type { Session } from './session';

/** Real Python, the usual one, which runs in the page. It is only fetched when somebody runs a script in it: about 6 MB, kept by the browser afterwards. Libraries such as numpy come from the Pyodide project when a script asks for them. */
interface Py { runPython: (code: string, o?: { globals?: unknown; filename?: string }) => unknown; runPythonAsync: (code: string) => Promise<unknown>; loadPackagesFromImports: (code: string, o?: { messageCallback?: (m: string) => void }) => Promise<unknown>; registerJsModule: (name: string, m: object) => void; setStdout: (o: { batched: (s: string) => void }) => void; setStderr: (o: { batched: (s: string) => void }) => void; setInterruptBuffer: (b: unknown) => void; globals: { get: (k: string) => unknown }; version: string }
const VERSION = '314.0.8', HOME = new URL(`python-${VERSION}/`, new URL(import.meta.env.BASE_URL, location.origin)).href;
let py: Promise<Py> | undefined, now: Session | undefined, until = 0;
/** The first few lines of every script: the studio as a module, with every command under its own name and everything in the scene as a thing with a place, a turn and points. */
const STUDIO = `
import sys, types, json, _studio
class Wrong(Exception):
    "Something the studio could not do."
def _plain(v):
    if hasattr(v, 'tolist'): v = v.tolist()
    if isinstance(v, (list, tuple)): return [_plain(x) for x in v]
    return v
def _ask(name, *a):
    r = json.loads(getattr(_studio, name)(*[json.dumps(_plain(x)) for x in a]))
    if 'wrong' in r: raise Wrong(r['wrong'])
    return r.get('is')
def run(command, **settings):
    "Runs a command of the studio. Gives back the thing that is active afterwards."
    n = _ask('run', command, settings)
    return Thing(n) if n else None
class Thing:
    "Something in the scene, by its name."
    def __init__(self, name): object.__setattr__(self, 'name', name)
    def _now(self): return _ask('thing', self.name)
    def __repr__(self): return f"<{self._now()['type']} {self.name}>"
    def __eq__(self, o): return isinstance(o, Thing) and o.name == self.name
    def __hash__(self): return hash(self.name)
    type = property(lambda s: s._now()['type'])
    parent = property(lambda s: Thing(s._now()['parent']) if s._now().get('parent') else None)
    location = property(lambda s: tuple(s._now()['at']), lambda s, v: s.set('location', v))
    rotation = property(lambda s: tuple(s._now()['turn']), lambda s, v: s.set('rotation', v))
    scale = property(lambda s: tuple(s._now()['scale']), lambda s, v: s.set('scale', v))
    @property
    def points(self):
        "The points of the mesh, before its modifiers: a numpy array if numpy is there, and otherwise a list of (x, y, z)."
        b = _studio.points(self.name)
        if isinstance(b, str): raise Wrong(b)
        np = sys.modules.get('numpy')
        if np: return np.frombuffer(b.to_bytes(), dtype='float64').reshape(-1, 3).copy()
        l = b.to_py().tolist(); return [tuple(l[i:i + 3]) for i in range(0, len(l), 3)]
    @points.setter
    def points(self, v):
        np = sys.modules.get('numpy')
        if np: a = np.ascontiguousarray(v, dtype='float64').ravel()
        else:
            import array
            a = array.array('d', [x for p in v for x in p])
        from pyodide.ffi import to_js
        r = _studio.set_points(self.name, to_js(memoryview(a)))
        if r: raise Wrong(r)
    faces = property(lambda s: _ask('faces', s.name))
    def select(self, extend=False): run('select.object', names=[self.name], add=extend); return self
    def set(self, setting, value): run('object.set', name=self.name, socket=setting, to=value); return self
    def __setattr__(self, k, v):
        if isinstance(getattr(type(self), k, None), property): object.__setattr__(self, k, v)
        else: raise AttributeError(f"{k} is not something of a thing. Use .set('{k}', ...) for its settings.")
class _Group:
    def __init__(self, at): self._at = at
    def __getattr__(self, k):
        i = f'{self._at}.{k}'
        if i not in _about: raise AttributeError(f'There is no command {i}. ' + _ask('near', i))
        def go(**settings): return run(i, **settings)
        go.__name__ = k; go.__doc__ = _about[i]; return go
    def __dir__(self): return [k.split('.', 1)[1] for k in _about if k.startswith(self._at + '.')]
_about = json.loads(_studio.about())
class _Studio(types.ModuleType):
    Thing = Thing; Wrong = Wrong; run = staticmethod(run)
    frame = property(lambda s: _ask('frame'), lambda s, n: _ask('go', n))
    fps = property(lambda s: _ask('fps'))
    things = property(lambda s: [Thing(n) for n in _ask('names')])
    chosen = property(lambda s: [Thing(n) for n in _ask('chosen')])
    active = property(lambda s: (s.chosen or [None])[-1])
    def __getitem__(self, name): _ask('thing', name); return Thing(name)
    def __contains__(self, name): return name in _ask('names')
    @staticmethod
    def make(name, points, faces, smooth=False): return run('mesh.from_data', name=name, points=points, faces=faces, smooth=smooth, at=(0, 0, 0))
    @staticmethod
    def commands(find=''): return {k: v for k, v in _about.items() if find.lower() in (k + v).lower()}
_m = _Studio('studio', 'The scene and every command of the 3D Studio.')
for _g in {k.split('.')[0] for k in _about}: setattr(_m, _g, _Group(_g))
sys.modules['studio'] = _m
`;
const near = (id: string) => { const [g, k = ''] = id.split('.'), l = COMMANDS.filter((c) => c.id.startsWith(`${g}.`) && k.split('_').some((w) => w.length > 2 && c.id.includes(w))).slice(0, 6).map((c) => c.id); return l.length ? `Close to it: ${l.join(', ')}.` : ''; };
const bridge = () => {
  const s = () => { if (!now) throw new Error('The scene can only be reached while a script runs.'); return now; }, say = (f: () => unknown) => { try { return JSON.stringify({ is: f() }); } catch (e) { return JSON.stringify({ wrong: (e as Error).message }); } }, one = (a: string) => JSON.parse(a) as never;
  return { about: () => JSON.stringify(Object.fromEntries(COMMANDS.map((c) => [c.id, `${c.about}${c.args.length ? ` Settings: ${c.args.map((p) => `${p.id}${p.names ? ` (${p.names.join(', ')})` : ''}`).join(', ')}.` : ''}`]))), near: (id: string) => say(() => near(one(id))),
    run: (id: string, a: string) => say(() => s().run(one(id), one(a) as Args)), thing: (n: string) => say(() => s().thing(one(n))), names: () => say(() => s().names()), chosen: () => say(() => s().chosen()), frame: () => say(() => s().frame), go: (n: string) => say(() => { s().frame = one(n); }), fps: () => say(() => s().rate), faces: (n: string) => say(() => s().faces(one(n))),
    points: (n: string) => { try { return s().points(n); } catch (e) { return (e as Error).message; } }, set_points: (n: string, p: Float64Array) => { try { s().setPoints(n, p); return ''; } catch (e) { return (e as Error).message; } } };
};
export const pythonThere = () => !!py;
export const python = (tell?: (m: string) => void, home = HOME): Promise<Py> => (py ??= (async () => { tell?.('Getting Python, about 6 MB the first time'); const m = (await import(/* @vite-ignore */ `${home}pyodide.mjs`)) as { loadPyodide: (o: object) => Promise<Py> }, p = await m.loadPyodide({ indexURL: home, packageBaseUrl: `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/` }); p.registerJsModule('_studio', bridge()); p.runPython(STUDIO);
  /* A script without an end holds up the page, so Python looks at the clock now and then. */
  p.setInterruptBuffer({ get 0() { return performance.now() > until ? 2 : 0; }, set 0(_: number) { /* it is read again */ } }); return p; })().catch((e) => { py = undefined; throw e; }));
/** What Python says when something goes wrong: the reason first, then the lines of the script that led there. Parts that are ours are left out. */
const told = (e: Error, most: number) => { if (/KeyboardInterrupt/.test(e.message)) return `The script ran for more than ${most / 1000} seconds and was stopped.`; const l = e.message.trimEnd().split('\n'), at = l.findIndex((x) => x.includes('File "script"')), last = l.reduce((n, x, i) => (/^\S/.test(x) ? i : n), 0), why = l.slice(last).join('\n').replace(/^(?:[\w.]*\.)?Wrong: /, '').replace('.. Did', '. Did'), way = at < 0 ? [] : l.slice(at, last).filter((x, i, a) => !/File "(?!script")/.test(x) && !(/File "\/lib/.test(a[i - 1] ?? '') && /^ {4}/.test(x))); return [why, ...way.map((x) => x.replace(/^ {2}/, '').replace('File "script", line', 'Line').replace(', in <module>', ''))].join('\n'); };
export const lineOf = (m: string) => Number([...m.matchAll(/Line (\d+)/g)].at(-1)?.[1] ?? 0);
export const runPython = async (code: string, session: () => Session, print: (t: string) => void, most = 30_000): Promise<void> => {
  const p = await python(print); until = Infinity; await p.loadPackagesFromImports(code, { messageCallback: (m) => { if (/^Loading/.test(m)) print(m); } }); p.setStdout({ batched: print }); p.setStderr({ batched: print });
  const all = p.runPython('{"__name__": "__main__"}'); now = session(); until = performance.now() + most; try { p.runPython(code, { globals: all, filename: 'script' }); } catch (e) { throw new Error(told(e as Error, most), { cause: e }); } finally { until = Infinity; now = undefined; (all as { destroy?: () => void }).destroy?.(); }
};
