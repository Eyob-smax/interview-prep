import { useEffect, useRef, useState, type Dispatch } from 'react';
import raw from './data/designs.json';
import { Diagram } from './diagram';
import type { DiagramId } from './diagrams';
import { href, type Action, type State } from './store';

export const STEPS = ['Ask', 'Data', 'API', 'Frontend', 'Problems', 'Scale'] as const;
type StepName = (typeof STEPS)[number];

type Decision = { choice: string; because: string; instead?: string };
type Step = { think: string; answer: string[]; decisions: Decision[] };
type Design = {
  id: string;
  title: string;
  prompt: string;
  why: string;
  steps: Record<StepName, Step>;
  say: string;
  traps: string[];
  followUps: { question: string; answer: string }[];
  diagram: DiagramId;
};
type Props = { state: State; dispatch: Dispatch<Action>; params: URLSearchParams };

export const designs: Design[] = raw as Design[];
const ratingKey = (id: string) => `design:${id}`;
const noteKey = (id: string, step: StepName) => `design:${id}:${step}`;

/** Which design to practise from a question on the Questions page. */
export const designForQuestion: Record<string, string> = {
  'Design a notification bell with an unread count.': 'notify',
  'Two people book the same slot in the same second. What happens in your system?': 'booking',
};

export function DesignPractice({ state, dispatch, params }: Props) {
  const design = designs.find((d) => d.id === params.get('p')) ?? designs[0]!;
  const mode = params.get('mode') === 'read' ? 'read' : 'practise';
  const go = (next: Record<string, string>) => {
    location.hash = href('design', { p: design.id, mode, ...next });
  };

  return (
    <>
      <h1>Practise five system designs</h1>
      <p>In a 30-minute interview a design is about 5 minutes of talking. Use the same six steps every time, one or two sentences each. Answer each step yourself first, then compare with the model answer and the reason behind every choice.</p>
      <ol className="design-order" aria-label="The six steps">
        {STEPS.map((s) => <li key={s}>{s}</li>)}
      </ol>
      <div className="say"><h3>Open with</h3><p>"Before I design it, can I ask two or three questions about the users and the size?"</p></div>

      <div className="toolbar sim-picker" role="navigation" aria-label="Design problems">
        {designs.map((d, i) => (
          <a key={d.id} className="button" href={href('design', { p: d.id, mode })} aria-current={d.id === design.id ? 'page' : undefined}>
            {i + 1}. {d.title}
            {state.ratings[ratingKey(d.id)] === 'good' && <span className="done-mark" aria-label=", confident"> ✓</span>}
          </a>
        ))}
      </div>
      <div className="toolbar" role="group" aria-label="Mode">
        <button aria-pressed={mode === 'practise'} onClick={() => go({ mode: 'practise' })}>Practise step by step</button>
        <button aria-pressed={mode === 'read'} onClick={() => go({ mode: 'read' })}>Read the full walkthrough</button>
      </div>

      <section className="sim" key={design.id + mode}>
        <p className="soft">{design.why}</p>
        <h2 className="design-prompt">"{design.prompt}"</h2>
        {mode === 'practise'
          ? <Practise design={design} state={state} dispatch={dispatch} params={params} />
          : <Walkthrough design={design} />}
      </section>

      <h2>What they are really checking</h2>
      <ul>
        <li><b>You ask first.</b> Don't start drawing at once.</li>
        <li><b>You start simple.</b> One app, one PostgreSQL database. No microservices or Kafka on day one.</li>
        <li><b>You explain trade-offs.</b> "I'd choose X because…, and change to Y if…"</li>
        <li><b>You think about failure.</b> What if it is slow, sent twice, or offline?</li>
      </ul>
    </>
  );
}

function Practise({ design, state, dispatch, params }: { design: Design } & Props) {
  const wanted = Number(params.get('step'));
  const index = Number.isInteger(wanted) && wanted >= 0 && wanted <= STEPS.length ? wanted : 0;
  const [shown, setShown] = useState<Set<StepName>>(new Set());
  const goStep = (i: number) => {
    location.hash = href('design', { p: design.id, mode: 'practise', step: String(i) });
  };
  const finished = index === STEPS.length;
  const name = STEPS[index];

  return (
    <>
      <Clock />
      <ol className="flow design-steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i === index ? 'now' : i < index ? 'past' : undefined}>
            <button onClick={() => goStep(i)} aria-current={i === index ? 'step' : undefined}>
              <small>Step {i + 1}</small>{s}
            </button>
          </li>
        ))}
      </ol>

      {name && (
        <StepPractice
          key={name}
          name={name}
          step={design.steps[name]}
          note={state.notes[noteKey(design.id, name)] ?? ''}
          onNote={(text) => dispatch({ type: 'noteChanged', question: noteKey(design.id, name), text })}
          shown={shown.has(name)}
          onShow={() => setShown(new Set(shown).add(name))}
          onNext={() => goStep(index + 1)}
          last={index === STEPS.length - 1}
        />
      )}

      {finished && (
        <Finish design={design} state={state}
          onRate={(rating) => dispatch({ type: 'rated', question: ratingKey(design.id), rating })}
          onRestart={() => { setShown(new Set()); goStep(0); }} />
      )}
    </>
  );
}

function StepPractice({ name, step, note, onNote, shown, onShow, onNext, last }: {
  name: StepName; step: Step; note: string; onNote: (t: string) => void;
  shown: boolean; onShow: () => void; onNext: () => void; last: boolean;
}) {
  const result = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (shown) result.current?.focus({ preventScroll: true });
  }, [shown]);
  return (
    <div className="design-step">
      <h3>{name}</h3>
      <p className="notice"><b>Think about:</b> {step.think}</p>
      <label className="design-note">
        <span>Your answer. Write it, or say it aloud and write a few words. It is saved in this browser.</span>
        <textarea value={note} onChange={(e) => onNote(e.target.value)} placeholder="One or two sentences" />
      </label>
      {!shown ? (
        <div className="toolbar"><button className="primary" onClick={onShow}>Compare with the model answer</button></div>
      ) : (
        <>
          <h3 ref={result} tabIndex={-1}>Model answer</h3>
          <StepAnswer step={step} />
          <div className="toolbar"><button className="primary" onClick={onNext}>{last ? 'Finish: the summary' : 'Next step'}</button></div>
        </>
      )}
    </div>
  );
}

function StepAnswer({ step }: { step: Step }) {
  return (
    <>
      <ul>{step.answer.map((a) => <li key={a}>{a}</li>)}</ul>
      <h4 className="design-why">Why this choice</h4>
      {step.decisions.map((d) => (
        <div className="decision" key={d.choice}>
          <p><b>{d.choice}</b></p>
          <p><span className="tag">Because</span> {d.because}</p>
          {d.instead && <p><span className="tag alt">Change it if</span> {d.instead}</p>}
        </div>
      ))}
    </>
  );
}

function Finish({ design, state, onRate, onRestart }: {
  design: Design; state: State; onRate: (r: 'good' | 'again') => void; onRestart: () => void;
}) {
  const rating = state.ratings[ratingKey(design.id)];
  return (
    <div className="design-step">
      <h3>Your answers, side by side</h3>
      <dl className="map">
        {STEPS.map((s) => (
          <div key={s}><dt>{s}</dt><dd>{state.notes[noteKey(design.id, s)]?.trim() || <span className="soft">Nothing written</span>}</dd></div>
        ))}
      </dl>
      <Ending design={design} />
      <h3>How did it go?</h3>
      {rating && <p className="soft">Last time: {rating === 'good' ? 'confident' : 'practise again'}.</p>}
      <div className="toolbar">
        <button onClick={() => onRate('good')} aria-pressed={rating === 'good'}>I'm confident</button>
        <button onClick={() => onRate('again')} aria-pressed={rating === 'again'}>Practise again</button>
        <button onClick={onRestart}>Start this one again</button>
      </div>
    </div>
  );
}

function Walkthrough({ design }: { design: Design }) {
  return (
    <>
      {STEPS.map((s, i) => (
        <div className="design-step" key={s}>
          <h3><span className="step-num">{i + 1}</span> {s}</h3>
          <p className="soft">{design.steps[s].think}</p>
          <StepAnswer step={design.steps[s]} />
        </div>
      ))}
      <Ending design={design} />
    </>
  );
}

function Ending({ design }: { design: Design }) {
  return (
    <>
      <div className="say"><h3>End with</h3><p>"{design.say}"</p></div>
      <Diagram id={design.diagram} />
      <h3>Traps to avoid</h3>
      <ul>{design.traps.map((t) => <li key={t}>{t}</li>)}</ul>
      {design.followUps.map((f) => (
        <div key={f.question}><h3>They may follow up: {f.question}</h3><p>{f.answer}</p></div>
      ))}
    </>
  );
}

/** Counts up to the 5 minutes a design gets in a 30-minute call. Started by the person, not automatically. */
function Clock() {
  const LIMIT = 300;
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (start === null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [start]);
  const seconds = start === null ? 0 : Math.floor((now - start) / 1000);
  const over = seconds > LIMIT;
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return (
    <div className="design-clock">
      <p className={over ? 'clock over' : 'clock'} role="timer" aria-live="off">{time} <small>of 5:00</small></p>
      <div className="track" aria-hidden="true"><i className="time" style={{ width: `${Math.min(1, seconds / LIMIT) * 100}%` }} /></div>
      <div className="toolbar">
        {start === null
          ? <button onClick={() => { setStart(Date.now()); setNow(Date.now()); }}>Start the 5-minute clock</button>
          : <button onClick={() => setStart(null)}>Reset the clock</button>}
        {over && <p className="sim-result bad" role="status">Over 5 minutes: shorten each step to one sentence.</p>}
      </div>
    </div>
  );
}
