import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { href } from './store';

export const sims = {
  render: 'Rendering',
  cache: 'Cache timeline',
  race: 'Race condition',
  waterfall: 'Waterfall or parallel',
  live: 'Live updates',
  speed: 'Page speed',
} as const;
export type SimId = keyof typeof sims;

/** Which simulation helps with which interview question. */
export const simForQuestion: Record<string, SimId> = {
  'Explain what happens from a click to the screen changing.': 'render',
  'Is React fast because of the virtual DOM?': 'render',
  'How do you decide where a piece of state should live?': 'render',
  'A page feels slow when typing in a search box. How do you approach it?': 'render',
  'TanStack Query, SWR or RTK Query: why one and not another?': 'cache',
  'How do you handle caching without showing people wrong data?': 'cache',
  'An action succeeds on the server but the screen shows old data. How do you think about it?': 'cache',
  'When should you use an effect, and when not?': 'race',
  'Design a searchable, filterable table of 100,000 bookings.': 'race',
  'Design search suggestions while the user types.': 'race',
  'What are your options for fetching data in React, and which do you choose?': 'waterfall',
  'Design a dashboard with six widgets, and one of them is very slow.': 'waterfall',
  'Your calendar updates live. Why Server-Sent Events and not WebSockets?': 'live',
  'Design a notification bell with an unread count.': 'live',
  'Walk me through how you took PageSpeed from 61 to 96.': 'speed',
  'What happens between a user typing your URL and being able to use the page?': 'speed',
  'A page is slow on phones. Walk me through your process.': 'speed',
};

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const subscribeMotion = (notify: () => void) => {
  motionQuery.addEventListener('change', notify);
  return () => motionQuery.removeEventListener('change', notify);
};
const useReducedMotion = () => useSyncExternalStore(subscribeMotion, () => motionQuery.matches);

export function Explore({ params }: { params: URLSearchParams }) {
  const wanted = params.get('sim') ?? '';
  const sim: SimId = wanted in sims ? (wanted as SimId) : 'render';
  const View = { render: RenderSim, cache: CacheSim, race: RaceSim, waterfall: WaterfallSim, live: LiveSim, speed: SpeedSim }[sim];
  return (
    <>
      <h1>Try it, then explain it</h1>
      <p>Small simulations of the ideas behind your answers. Change something, watch what moves, then say aloud why it moved.</p>
      <div className="toolbar sim-picker" role="navigation" aria-label="Simulations">
        {Object.entries(sims).map(([id, label]) => (
          <a key={id} className="button" href={href('explore', { sim: id })} aria-current={id === sim ? 'page' : undefined}>{label}</a>
        ))}
      </div>
      <View key={sim} />
    </>
  );
}

function Sim({ title, notice, children }: { title: string; notice: string; children: ReactNode }) {
  return (
    <section className="sim">
      <h2>{title}</h2>
      <p className="notice"><b>What to notice:</b> {notice}</p>
      {children}
    </section>
  );
}

function Slider({ label, value, min, max, step = 1, unit, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void;
}) {
  return (
    <label className="slider">
      <span>{label}: <b>{value} {unit}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/* ---------- 1. Rendering ---------- */

type Node = { name: string; parent: string | null; needs?: boolean; memo?: boolean };
const tree: Node[] = [
  { name: 'App', parent: null },
  { name: 'Header', parent: 'App', memo: true },
  { name: 'Page', parent: 'App' },
  { name: 'SearchArea', parent: 'Page' },
  { name: 'SearchBox', parent: 'SearchArea', needs: true },
  { name: 'Suggestions', parent: 'SearchArea', needs: true },
  { name: 'Results', parent: 'Page', memo: true },
  { name: 'Row 1', parent: 'Results' },
  { name: 'Row 2', parent: 'Results' },
  { name: 'Row 3', parent: 'Results' },
];
const owners = ['App', 'Page', 'SearchArea', 'SearchBox'];
const childrenOf = (name: string) => tree.filter((n) => n.parent === name);
const needsBelow = (name: string): boolean => childrenOf(name).some((c) => c.needs || needsBelow(c.name));

function RenderSim() {
  const [owner, setOwner] = useState('Page');
  const [memo, setMemo] = useState(false);
  const [typed, setTyped] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [last, setLast] = useState<string[]>([]);

  // A component renders again when its parent does, unless memo lets it skip (its props did not change).
  const rendered: string[] = [];
  const walk = (name: string) => {
    rendered.push(name);
    for (const c of childrenOf(name)) {
      if (memo && c.memo && !c.needs && !needsBelow(c.name)) continue;
      walk(c.name);
    }
  };
  walk(owner);
  const cantSee = tree.filter((n) => n.needs && n.name !== owner && !isBelow(n.name, owner)).map((n) => n.name);

  const type = () => {
    setTyped(typed + 1);
    setLast(rendered);
    setCounts(Object.fromEntries(tree.map((n) => [n.name, (counts[n.name] ?? 0) + (rendered.includes(n.name) ? 1 : 0)])));
  };
  const reset = (next: () => void) => { next(); setCounts({}); setLast([]); setTyped(0); };

  const draw = (name: string): ReactNode => {
    const node = tree.find((n) => n.name === name)!;
    const kids = childrenOf(name);
    const did = last.includes(name);
    return (
      <li key={name}>
        <span key={did ? `${name}-${typed}` : name} className={`node${did ? ' rendered' : ''}${name === owner ? ' owner' : ''}`}>
          {name}{name === owner && <small> holds the text</small>}{node.memo && memo && <small> memo</small>}
          <em>{counts[name] ?? 0}<span className="visually-hidden"> renders</span></em>
        </span>
        {kids.length > 0 && <ul>{kids.map((k) => draw(k.name))}</ul>}
      </li>
    );
  };

  return (
    <Sim title="Rendering: where the state lives decides what renders"
      notice="everything below the component that holds the state renders again on every letter. Move the state down to the lowest parent of the parts that need it, before you reach for memo.">
      <div className="toolbar" role="group" aria-label="Which component holds the search text?">
        {owners.map((o) => (
          <button key={o} aria-pressed={o === owner} onClick={() => reset(() => setOwner(o))}>{o}</button>
        ))}
      </div>
      <label className="check"><input type="checkbox" checked={memo} onChange={(e) => reset(() => setMemo(e.target.checked))} /> Wrap Header and Results in memo</label>
      <ul className="tree" aria-label="Component tree. The number is how many times each one rendered.">{draw('App')}</ul>
      <div className="toolbar">
        <button className="primary" onClick={type}>Type a letter</button>
      </div>
      <p aria-live="polite" className="sim-result">
        {cantSee.length > 0
          ? `Problem: ${cantSee.join(' and ')} can't read the text, because state only flows down. Move it up to SearchArea.`
          : typed === 0
            ? 'Press "Type a letter".'
            : `That letter rendered ${last.length} of ${tree.length} components.${owner === 'SearchArea' && !memo ? ' This is the lowest place both SearchBox and Suggestions can read it.' : ''}`}
      </p>
    </Sim>
  );
}

function isBelow(name: string, ancestor: string): boolean {
  const parent = tree.find((n) => n.name === name)?.parent;
  return !!parent && (parent === ancestor || isBelow(parent, ancestor));
}

/* ---------- 2. Cache timeline ---------- */

function CacheSim() {
  const [stale, setStale] = useState(30);
  const [gc, setGc] = useState(300);
  const [away, setAway] = useState(60);
  const [returned, setReturned] = useState<number | null>(null);
  const reduced = useReducedMotion();

  const end = Math.max(stale, gc, away) * 1.15 || 10;
  const pct = (s: number) => `${Math.min(100, (s / end) * 100)}%`;
  const outcome = returned === null ? null
    : returned >= gc ? { label: 'Loading, then a new fetch', why: 'The cache time ran out while you were away, so the data was forgotten. You see a loading state again.', request: true }
      : returned >= stale ? { label: 'Old data at once, refreshed quietly', why: 'The data was still cached, so it shows at once. It is stale, so a refetch runs in the background and the screen updates when it arrives.', request: true }
        : { label: 'Data at once, no request', why: 'The data is still fresh, so nothing is fetched at all.', request: false };

  return (
    <Sim title="Cache timeline: stale time and cache time"
      notice="stale time decides when to refetch, and cache time decides when to forget. Stale data is still shown at once; only forgotten data brings back the spinner.">
      <Slider label="Stale time" value={stale} min={0} max={300} step={5} unit="s" onChange={(v) => { setStale(v); setReturned(null); }} />
      <Slider label="Cache time (gcTime)" value={gc} min={0} max={600} step={10} unit="s" onChange={(v) => { setGc(v); setReturned(null); }} />
      <Slider label="You are away for" value={away} min={0} max={600} step={5} unit="s" onChange={(v) => { setAway(v); setReturned(null); }} />
      <p className="soft">You load the page at 0 s and leave right away. TanStack Query starts with a stale time of 0 and a cache time of 5 minutes.</p>
      <div className="cache-line" aria-hidden="true">
        <i className="fresh" style={{ width: pct(stale) }} />
        <i className="stale" style={{ left: pct(stale) }} />
        <b className="mark gc" style={{ left: pct(gc) }}><span>forgotten</span></b>
        <b className={`mark you${returned !== null ? ' back' : ''}`} style={{ '--x': Math.min(1, away / end) } as CSSProperties}><span>you return</span></b>
      </div>
      <p className="legend soft"><span className="key fresh" /> fresh <span className="key stale" /> stale, still shown</p>
      <div className="toolbar"><button className="primary" onClick={() => setReturned(away)}>Leave and return</button></div>
      <div className="screen" aria-live="polite">
        {outcome ? (
          <>
            <b>{outcome.label}</b>
            <p>{outcome.why}</p>
            {outcome.request && <span key={returned + String(stale) + gc} className={`packet${reduced ? '' : ' go'}`} aria-hidden="true" />}
          </>
        ) : <p className="soft">Set the sliders, then press "Leave and return".</p>}
      </div>
    </Sim>
  );
}

/* ---------- 3. Race condition ---------- */

type Req = { text: string; start: number; delay: number; state: 'waiting' | 'arrived' | 'cancelled' };

function RaceSim() {
  const [delayA, setDelayA] = useState(1500);
  const [delayB, setDelayB] = useState(500);
  const [cancel, setCancel] = useState(false);
  const [reqs, setReqs] = useState<Req[]>([]);
  const [shown, setShown] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const timers = useRef<number[]>([]);
  const started = useRef(0);
  const reduced = useReducedMotion();

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);
  // Progress bars follow a clock while requests are in flight.
  const running = reqs.some((r) => r.state === 'waiting');
  useEffect(() => {
    if (!running || reduced) return;
    let frame = requestAnimationFrame(function tick() {
      setNow(performance.now() - started.current);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [running, reduced]);

  const run = () => {
    clear();
    started.current = performance.now();
    setNow(0);
    setShown(null);
    const list: Req[] = [{ text: 'cat', start: 0, delay: delayA, state: 'waiting' }, { text: 'cats', start: 300, delay: delayB, state: 'waiting' }];
    setReqs(list);
    const update = (i: number, state: Req['state']) => setReqs((r) => r.map((q, j) => (j === i ? { ...q, state } : q)));
    // The user types the second letter 300 ms after the first.
    if (cancel) timers.current.push(window.setTimeout(() => update(0, 'cancelled'), 300));
    list.forEach((q, i) => {
      timers.current.push(window.setTimeout(() => {
        if (cancel && i === 0) return;
        update(i, 'arrived');
        setShown(q.text);
      }, q.start + q.delay));
    });
  };

  const total = Math.max(delayA, 300 + delayB);
  const done = reqs.length > 0 && !running;
  const wrong = done && shown !== 'cats';
  return (
    <Sim title="Race condition: two searches, one box"
      notice={'without cancelling, whichever answer arrives last wins, even if it is for older text. Cancelling the old request (an AbortController, or a query key that changes) makes the newest text win.'}>
      <Slider label='Answer time for "cat"' value={delayA} min={100} max={3000} step={100} unit="ms" onChange={setDelayA} />
      <Slider label='Answer time for "cats"' value={delayB} min={100} max={3000} step={100} unit="ms" onChange={setDelayB} />
      <label className="check"><input type="checkbox" checked={cancel} onChange={(e) => setCancel(e.target.checked)} /> Cancel the old request when the text changes</label>
      <div className="toolbar"><button className="primary" onClick={run} disabled={running}>Type "cat", then "s"</button></div>
      <div className="search-box" aria-hidden="true">Search: <b>{reqs.length ? 'cats' : ''}</b></div>
      <ul className="lanes">
        {reqs.map((r) => {
          const progress = r.state !== 'waiting' || reduced ? 1 : Math.max(0, Math.min(1, (now - r.start) / r.delay));
          return (
            <li key={r.text}>
              <span>Request "{r.text}"</span>
              <div className="lane" style={{ '--s': r.start / total, '--d': (r.state === 'cancelled' ? 300 - r.start : r.delay) / total } as CSSProperties}>
                <i className={r.state} style={{ '--p': r.state === 'cancelled' ? 1 : progress } as CSSProperties} />
              </div>
              <small>{r.state === 'waiting' ? 'waiting…' : r.state === 'cancelled' ? 'cancelled' : 'arrived'}</small>
            </li>
          );
        })}
      </ul>
      <p className={`sim-result${wrong ? ' bad' : done ? ' good' : ''}`} aria-live="polite">
        {!reqs.length ? 'Make "cat" slower than "cats", then run it with and without cancelling.'
          : !done ? `The screen shows results for: ${shown ?? 'nothing yet'}`
            : wrong ? 'Wrong: the box says "cats", but the screen shows results for "cat", because the old answer arrived last.'
              : 'Right: the screen shows results for "cats".'}
      </p>
    </Sim>
  );
}

/* ---------- 4. Waterfall or parallel ---------- */

function WaterfallSim() {
  const [times, setTimes] = useState([300, 500, 400]);
  const [parallel, setParallel] = useState(false);
  const names = ['Profile', 'Bookings', 'Notifications'];
  const total = parallel ? Math.max(...times) : times.reduce((a, b) => a + b, 0);
  const scale = times.reduce((a, b) => a + b, 0);
  let start = 0;
  return (
    <Sim title="Waterfall or parallel: three requests"
      notice="in a waterfall the total is the sum of all three; in parallel it is only the slowest one. Waterfalls often hide in components that fetch in effects, where a child can't start until its parent has loaded.">
      <div className="toolbar" role="group" aria-label="How the requests run">
        <button aria-pressed={!parallel} onClick={() => setParallel(false)}>One after another</button>
        <button aria-pressed={parallel} onClick={() => setParallel(true)}>All at once</button>
      </div>
      {names.map((n, i) => (
        <Slider key={n} label={n} value={times[i]!} min={100} max={1000} step={50} unit="ms"
          onChange={(v) => setTimes(times.map((t, j) => (j === i ? v : t)))} />
      ))}
      <ul className="lanes">
        {names.map((n, i) => {
          const s = parallel ? 0 : start;
          start += times[i]!;
          return (
            <li key={n}>
              <span>{n}</span>
              <div className="lane" style={{ '--s': s / scale, '--d': times[i]! / scale } as CSSProperties}><i className="arrived" style={{ '--p': 1 } as CSSProperties} /></div>
              <small>{times[i]} ms</small>
            </li>
          );
        })}
      </ul>
      <p className="sim-result" aria-live="polite"><b>Total: {total} ms.</b> {parallel ? 'The page waits only for the slowest request.' : 'Each request waits for the one before it.'}</p>
      <p className="soft">Running in parallel is only possible when a request doesn't need the answer of another. In Next.js, start them together on the server; with TanStack Query, use several queries side by side.</p>
    </Sim>
  );
}

/* ---------- 5. Live updates ---------- */

const CHANGES = [8, 21, 35, 49];
const MINUTE = 60;
type Msg = { at: number; kind: 'ask' | 'data' | 'none' | 'ping' };

function LiveSim() {
  const [interval, setIntervalS] = useState(10);
  const [time, setTime] = useState(MINUTE);
  const reduced = useReducedMotion();

  const play = () => {
    if (reduced) { setTime(MINUTE); return; }
    const begin = performance.now();
    setTime(0);
    const tick = () => {
      const t = ((performance.now() - begin) / 6000) * MINUTE;
      setTime(Math.min(MINUTE, t));
      if (t < MINUTE) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // Polling: ask every interval; an answer carries news only if something changed since the last ask.
  const polls: Msg[] = [];
  const pollDelays: number[] = [];
  let lastAsk = 0;
  for (let t = interval; t <= MINUTE; t += interval) {
    const news = CHANGES.filter((c) => c > lastAsk && c <= t);
    polls.push({ at: t, kind: 'ask' }, { at: t, kind: news.length ? 'data' : 'none' });
    news.forEach((c) => pollDelays.push(t - c));
    lastAsk = t;
  }
  const missed = CHANGES.filter((c) => c > lastAsk).length;
  const sse: Msg[] = [{ at: 0, kind: 'ask' }, ...CHANGES.map((c) => ({ at: c, kind: 'data' as const }))];
  const ws: Msg[] = [{ at: 0, kind: 'ask' }, ...CHANGES.map((c) => ({ at: c, kind: 'data' as const })), { at: 30, kind: 'ping' }, { at: 30, kind: 'ping' }];
  const avg = pollDelays.length ? Math.round(pollDelays.reduce((a, b) => a + b, 0) / pollDelays.length) : 0;

  const columns = [
    { name: 'Polling', msgs: polls, delay: `about ${avg} s on average${missed ? `, ${missed} not seen yet` : ''}`, note: 'Simple. Most answers say "nothing new".' },
    { name: 'Server-Sent Events', msgs: sse, delay: 'almost none', note: 'One open HTTP request. The server speaks only when something changes. The browser reconnects by itself.' },
    { name: 'WebSocket', msgs: ws, delay: 'almost none', note: 'Both sides can talk. You handle reconnecting and keep-alive messages yourself.' },
  ];

  return (
    <Sim title="Live updates: polling, SSE and WebSocket"
      notice="polling sends many requests that find nothing, and still shows changes late. SSE and WebSocket deliver at once; choose WebSocket only when the browser also needs to talk often.">
      <Slider label="Polling every" value={interval} min={5} max={30} step={5} unit="s" onChange={setIntervalS} />
      <p className="soft">One minute, with four changes on the server, at {CHANGES.join(', ')} seconds. Played ten times faster. An illustration, not a measurement.</p>
      <div className="toolbar"><button className="primary" onClick={play}>Play the minute</button></div>
      <div className="live-grid">
        {columns.map((c) => {
          const sent = c.msgs.filter((m) => m.at <= time);
          return (
            <section key={c.name} className="live-col">
              <h3>{c.name}</h3>
              <div className="live-track" aria-hidden="true">
                {CHANGES.map((ch) => <b key={ch} className={`change${ch <= time ? ' on' : ''}`} style={{ '--x': ch / MINUTE } as CSSProperties} />)}
                {c.msgs.map((m, i) => (
                  <i key={i} className={`msg ${m.kind}${m.at <= time ? ' on' : ''}`} style={{ '--x': m.at / MINUTE, '--row': i % 2 } as CSSProperties} />
                ))}
                <span className="cursor" style={{ '--x': time / MINUTE } as CSSProperties} />
              </div>
              <p><b>{sent.length}</b> messages sent<br />Delay to see a change: <b>{c.delay}</b></p>
              <p className="soft">{c.note}</p>
            </section>
          );
        })}
      </div>
      <p className="legend soft"><span className="key change" /> change on the server <span className="key data" /> carries news <span className="key none" /> nothing new <span className="key ask" /> request or connection</p>
    </Sim>
  );
}

/* ---------- 6. Page speed ---------- */

function SpeedSim() {
  const [priority, setPriority] = useState(true);
  const [preload, setPreload] = useState(true);
  const [lightJs, setLightJs] = useState(true);

  // Abstract time units. The shape matters, not the numbers.
  const css = [10, 20] as const;
  const fonts = preload ? [10, 24] : [20, 34];
  const jsDownload = lightJs ? [10, 28] : [10, 48];
  const jsRun = lightJs ? [28, 34] : [48, 66];
  const hero = priority ? [10, lightJs ? 26 : 30] : [20, lightJs ? 42 : 56];
  const lanes = [
    { name: 'HTML', span: [0, 10] },
    { name: 'CSS', span: css },
    { name: 'Fonts', span: fonts },
    { name: 'Hero image', span: hero },
    { name: 'JavaScript', span: jsDownload },
    { name: 'Hydration', span: jsRun },
  ];
  const marks = [
    { name: 'Text in the right font', at: Math.max(css[1], fonts[1]!) },
    { name: 'Hero visible (LCP)', at: Math.max(css[1], hero[1]!) },
    { name: 'Buttons work', at: jsRun[1]! },
  ];
  const END = 70;

  return (
    <Sim title="Page speed: what moves in the loading timeline"
      notice="the hero image is usually the largest thing on screen, so its priority moves LCP most. Less JavaScript moves the moment the buttons work, and frees the network for the image.">
      <p className="illustration"><b>An illustration, not a measurement.</b> The bars show the order and the shape, not real times. The numbers below use the same made-up scale as the bars.</p>
      <div className="toolbar" role="group" aria-label="Settings">
        <label className="check"><input type="checkbox" checked={priority} onChange={(e) => setPriority(e.target.checked)} /> Hero image has high priority</label>
        <label className="check"><input type="checkbox" checked={preload} onChange={(e) => setPreload(e.target.checked)} /> Two fonts preloaded</label>
        <label className="check"><input type="checkbox" checked={lightJs} onChange={(e) => setLightJs(e.target.checked)} /> Only the JavaScript the first screen needs</label>
      </div>
      <ul className="lanes">
        {lanes.map((l) => (
          <li key={l.name}>
            <span>{l.name}</span>
            <div className="lane" style={{ '--s': l.span[0]! / END, '--d': (l.span[1]! - l.span[0]!) / END } as CSSProperties}><i className="arrived" style={{ '--p': 1 } as CSSProperties} /></div>
            <small />
          </li>
        ))}
      </ul>
      <dl className="map speed-marks" aria-live="polite">
        {marks.map((m) => (
          <div key={m.name}>
            <dt>{m.name}</dt>
            <dd><span className="mark-bar" style={{ '--p': m.at / END } as CSSProperties} aria-hidden="true" /> at {m.at}</dd>
          </div>
        ))}
      </dl>
    </Sim>
  );
}
