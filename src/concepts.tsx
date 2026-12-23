import { useState, type Dispatch } from 'react';
import raw from './data/concepts.json';
import { pickRandom } from './lib';
import { href, type Action, type State } from './store';
import { Diagram } from './diagram';
import { diagramForQuestion } from './diagrams';
import { designForQuestion, designs } from './design';
import { simForQuestion, sims } from './explore';
import { canRecord, useRecorder } from './recorder';
import { Timed } from './timed';

type Concept = {
  section: string;
  question: string;
  answer: string;
  options: string[][];
  steps: string[];
  followUp: { question: string; answer: string };
  /** Only some questions have more than one likely follow-up. */
  moreFollowUps?: { question: string; answer: string }[];
  /** The three things a good answer must include. */
  points: string[];
};
type Props = { state: State; dispatch: Dispatch<Action>; params: URLSearchParams };

const concepts: Concept[] = raw;
export const sections = [...new Set(concepts.map((c) => c.section))];

export function Concepts({ state, dispatch, params }: Props) {
  const wanted = params.get('section') ?? '';
  const section = sections.includes(wanted) ? wanted : 'All';
  const again = params.get('show') === 'again';
  const go = (next: { section?: string; show?: string }) => {
    location.hash = href('questions', { section, show: again ? 'again' : 'all', ...next });
  };
  const list = concepts.filter(
    (c) => (section === 'All' || c.section === section) && (!again || state.ratings[c.question] === 'again'),
  );
  const good = concepts.filter((c) => state.ratings[c.question] === 'good').length;

  return (
    <>
      <h1>{concepts.length} questions they may ask</h1>
      <p>In the order of a 30-minute call. Say your answer aloud first, then open it and compare. You are confident on {good} so far.</p>
      <div className="toolbar">
        <label>Part{' '}
          <select id="section" value={section} onChange={(e) => go({ section: e.target.value })}>
            {['All', ...sections].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Show{' '}
          <select id="rated" value={again ? 'again' : 'all'} onChange={(e) => go({ show: e.target.value })}>
            <option value="all">All</option><option value="again">Practise again</option>
          </select>
        </label>
      </div>
      {list.length === 0 && <p className="empty">Nothing marked "Practise again" here.</p>}
      {sections.map((s) => {
        const inSection = list.filter((c) => c.section === s);
        return inSection.length > 0 && (
          <section key={s}>
            <h2>{s}</h2>
            {inSection.map((c) => (
              <details className="concept" key={c.question}>
                <summary>{c.question}{state.ratings[c.question] && <small>{state.ratings[c.question] === 'good' ? 'Confident' : 'Practise again'}</small>}</summary>
                <Answer concept={c} />
                <Rate onRate={(rating) => dispatch({ type: 'rated', question: c.question, rating })} />
              </details>
            ))}
          </section>
        );
      })}
    </>
  );
}

function Answer({ concept: c }: { concept: Concept }) {
  return (
    <>
      <div className="say"><h3>Say it like this</h3><p>{c.answer}</p></div>
      {c.options.length > 0 && (
        <><h3>Why this and not the other</h3>
          <dl className="map">{c.options.map(([name, why]) => <div key={name}><dt>{name}</dt><dd>{why}</dd></div>)}</dl></>
      )}
      {c.steps.length > 0 && <><h3>The flow</h3><ol>{c.steps.map((s) => <li key={s}>{s}</li>)}</ol></>}
      {diagramForQuestion[c.question] && <Diagram id={diagramForQuestion[c.question]!} />}
      {simForQuestion[c.question] && (
        <p><a className="button" href={href('explore', { sim: simForQuestion[c.question]! })}>Try it: {sims[simForQuestion[c.question]!]}</a></p>
      )}
      {designForQuestion[c.question] && (
        <p><a className="button" href={href('design', { p: designForQuestion[c.question]! })}>Practise step by step: {designs.find((d) => d.id === designForQuestion[c.question])!.title}</a></p>
      )}
      {[c.followUp, ...(c.moreFollowUps ?? [])].map((f) => (
        <div key={f.question}><h3>They may follow up: {f.question}</h3><p>{f.answer}</p></div>
      ))}
    </>
  );
}

function Rate({ onRate }: { onRate: (rating: 'good' | 'again') => void }) {
  return (
    <div className="toolbar">
      <button onClick={() => onRate('good')}>I'm confident</button>
      <button onClick={() => onRate('again')}>Practise again</button>
    </div>
  );
}

/** How many questions to take from each section, in interview order. */
const ROUNDS = {
  full: { label: '30 minutes, 14 questions', counts: [2, 2, 1, 2, 2, 2, 1, 1, 1] },
  short: { label: '12 minutes, 6 questions', counts: [1, 1, 0, 1, 1, 1, 1, 0, 0] },
};
const SECONDS = 90;

type Round =
  | { status: 'setup' }
  | { status: 'answering' | 'comparing'; list: Concept[]; index: number; again: Concept[] }
  | { status: 'done'; list: Concept[]; again: Concept[] };

export function SpokenMock({ dispatch }: { dispatch: Dispatch<Action> }) {
  const [round, setRound] = useState<Round>({ status: 'setup' });
  const [record, setRecord] = useState(false);
  const mic = useRecorder();

  if (round.status === 'setup') {
    const start = async (counts: number[]) => {
      const list = sections.flatMap((s, i) => {
        const pool = concepts.filter((c) => c.section === s);
        // A real call always opens with "Tell me about yourself".
        return i === 0 ? [pool[0]!, ...pickRandom(pool.slice(1), counts[0]! - 1)] : pickRandom(pool, counts[i]!);
      });
      if (record && await mic.open()) mic.start();
      setRound({ status: 'answering', list, index: 0, again: [] });
    };
    return (
      <>
        <h2>Spoken interview</h2>
        <p>Open questions in the order of a real call: you, your CV, a tricky one, React, data, system design, backend, accessibility. You get {SECONDS} seconds for each answer, then compare.</p>
        <div className="toolbar">
          {Object.values(ROUNDS).map((r, i) => (
            <button key={r.label} className={i === 0 ? 'primary' : undefined} onClick={() => start(r.counts)}>{r.label}</button>
          ))}
        </div>
        {canRecord && (
          <label className="check"><input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} /> Record my answers, so I can listen to them</label>
        )}
        <p className="soft">Recording is optional. The sound stays in this browser tab and is never uploaded or saved. Each clip is deleted when you go to the next question.</p>
      </>
    );
  }

  if (round.status === 'done') {
    return (
      <>
        <h1>{round.list.length - round.again.length} confident answers of {round.list.length}</h1>
        {round.again.length > 0 && <><p>Practise these again:</p><ul>{round.again.map((c) => <li key={c.question}>{c.question}</li>)}</ul></>}
        <button className="primary" onClick={() => setRound({ status: 'setup' })}>New round</button>
      </>
    );
  }

  const concept = round.list[round.index]!;
  const compare = () => {
    mic.stop();
    setRound({ ...round, status: 'comparing' });
  };
  const rate = (rating: 'good' | 'again') => {
    dispatch({ type: 'rated', question: concept.question, rating });
    const again = rating === 'again' ? [...round.again, concept] : round.again;
    const more = round.index + 1 < round.list.length;
    if (more) mic.start();
    else mic.close();
    setRound(more
      ? { status: 'answering', list: round.list, index: round.index + 1, again }
      : { status: 'done', list: round.list, again });
    scrollTo(0, 0);
  };
  const heading = (
    <>
      <p className="soft">Question {round.index + 1} of {round.list.length} · {concept.section}</p>
      <h1>{concept.question}</h1>
    </>
  );
  return round.status === 'answering' ? (
    <Timed key={concept.question} seconds={SECONDS} onTimeout={compare}>
      {heading}
      {mic.error && <p role="alert">{mic.error}</p>}
      {mic.recording && <p className="recording" role="status">Recording your answer</p>}
      <button className="primary" onClick={compare}>I've answered, compare</button>
    </Timed>
  ) : (
    <>
      {heading}
      {mic.clip && (
        <div className="listen"><h3>Listen to your answer</h3><audio controls src={mic.clip} /></div>
      )}
      <Checklist key={concept.question} points={concept.points} />
      <Answer concept={concept} />
      <h3>How was your answer?</h3>
      <Rate onRate={rate} />
    </>
  );
}

/** The three things a good answer must include, ticked by the person after they answer. */
function Checklist({ points }: { points: string[] }) {
  const [said, setSaid] = useState<boolean[]>(points.map(() => false));
  const count = said.filter(Boolean).length;
  return (
    <fieldset className="checklist">
      <legend>Did you say these three things?</legend>
      {points.map((p, i) => (
        <label key={p} className="check">
          <input type="checkbox" checked={said[i]} onChange={() => setSaid(said.map((v, j) => (j === i ? !v : v)))} />
          <span>{p}</span>
        </label>
      ))}
      <p aria-live="polite"><b>{count} of {points.length}.</b> {count === points.length ? 'All three. Now check the wording below.' : 'Read the model answer below, then say the missing ones aloud.'}</p>
    </fieldset>
  );
}
