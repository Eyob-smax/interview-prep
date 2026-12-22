import { useState, type CSSProperties, type Dispatch } from 'react';
import { SpokenMock, sections } from './concepts';
import { filterQuestions, guide, pickRandom, questions, topics, type Answers, type Question, type Show } from './lib';
import { href, type Action, type State } from './store';
import { Timed } from './timed';
import { QuestionCard, Text, TopicBars } from './ui';

type Props = { state: State; dispatch: Dispatch<Action>; params: URLSearchParams };

/** The part of the interview questions that belongs to each stop of the plan. */
const planSections = [1, 3, 4, 4, 7, 7, 6, 8];

export function Plan({ state, dispatch }: Props) {
  const left = guide.plan.filter((s) => !state.planDone.includes(s.title)).reduce((sum, s) => sum + s.minutes, 0);
  return (
    <>
      <h1>{left ? `${left} minutes of focused prep to go` : 'Plan finished. Run a mock interview'}</h1>
      <p>Most valuable first. Tick a stop when you can explain its points aloud without reading them.</p>
      <ol className="line">
        {guide.plan.map((stop, i) => (
          <li key={stop.title} style={{ '--c': stop.color } as CSSProperties}>
            <label className="stop">
              <input type="checkbox" checked={state.planDone.includes(stop.title)}
                onChange={() => dispatch({ type: 'planToggled', title: stop.title })} />
              <span>{stop.title}</span> <small>{stop.minutes} min</small>
            </label>
            <p>{stop.why}</p>
            <ul>{stop.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <details><summary>What to look up</summary><ul>{stop.lookUp.map((l) => <li key={l}>{l}</li>)}</ul></details>
            <a className="button" href={href('questions', { section: sections[planSections[i]!]! })}>Practise this topic</a>
          </li>
        ))}
      </ol>
      <h2>Your quiz score by topic</h2>
      <TopicBars answers={state.answers} />
      <h2>Translate your backend knowledge</h2>
      <dl className="map">
        {guide.map.map(([term, meaning]) => (
          <div key={term}><dt><Text>{term!}</Text></dt><dd><Text>{meaning!}</Text></dd></div>
        ))}
      </dl>
      <h2>A shape for every design answer</h2>
      <ol>{guide.shape.map(([step, detail]) => <li key={step}><b>{step}:</b> {detail}</li>)}</ol>
    </>
  );
}

export function Stories({ state, dispatch }: Props) {
  return (
    <>
      <h1>Your answers, in your words</h1>
      <p>These are the questions your CV invites. Write short notes with the real facts. They stay in this browser.</p>
      {guide.cv.map(({ question, advice }, i) => (
        <section className="story" key={question}>
          <h2><label htmlFor={`note-${i}`}>{question}</label></h2>
          <p id={`advice-${i}`}>{advice}</p>
          <textarea id={`note-${i}`} aria-describedby={`advice-${i}`} rows={3} placeholder="My notes"
            value={state.notes[question] ?? ''}
            onChange={(e) => dispatch({ type: 'noteChanged', question, text: e.target.value })} />
        </section>
      ))}
      <h2>Questions to ask them</h2>
      <ul>{guide.ask.map((q) => <li key={q}>{q}</li>)}</ul>
    </>
  );
}

export function Quiz({ state, dispatch, params }: Props) {
  // The URL is user input, so check it before using it.
  const topic = topics.includes(params.get('topic') ?? '') ? params.get('topic')! : 'All';
  const show = (['new', 'wrong'] as string[]).includes(params.get('show') ?? '') ? (params.get('show') as Show) : 'all';
  const code = params.get('code') === '1';
  const list = filterQuestions(state.answers, topic, show).filter((q) => code || !q.code);
  const asked = questions.find((q) => q.id === Number(params.get('q')));
  // Keep showing the open question even when answering it removes it from the filter.
  const current = asked ?? list[0];
  const go = (next: { topic?: string; show?: string; q?: number; code?: boolean }) => {
    const p: Record<string, string> = { topic: next.topic ?? topic, show: next.show ?? show };
    if (next.code ?? code) p.code = '1';
    if (next.q) p.q = String(next.q);
    location.hash = href('quiz', p);
  };
  const before = current && list.filter((q) => q.id < current.id).at(-1);
  const after = current && list.find((q) => q.id > current.id);

  return (
    <>
      <h1>Multiple-choice quiz</h1>
      <div className="toolbar">
        <label>Topic{' '}
          <select id="topic" value={topic} onChange={(e) => go({ topic: e.target.value })}>
            {['All', ...topics].map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Show{' '}
          <select id="show" value={show} onChange={(e) => go({ show: e.target.value })}>
            <option value="all">All</option><option value="new">Unanswered</option><option value="wrong">Wrong answers</option>
          </select>
        </label>
        <label className="check"><input id="code" type="checkbox" checked={code} onChange={(e) => go({ code: e.target.checked })} /> Include code questions</label>
      </div>
      {current ? (
        <QuestionCard key={current.id} question={current} answer={state.answers[current.id]}
          label={`Question ${current.id} of ${questions.length}`}
          onAnswer={(option) => {
            go({ q: current.id });
            dispatch({ type: 'answered', answers: { [current.id]: option } });
          }} />
      ) : (
        <p className="empty">{show === 'wrong' ? 'No wrong answers here. Try another topic or a mock interview.' : 'You have answered everything in this topic.'}</p>
      )}
      <div className="toolbar">
        <button disabled={!before} onClick={() => before && go({ q: before.id })}>Previous</button>
        <button className="primary" disabled={!after} onClick={() => after && go({ q: after.id })}>Next</button>
        <ClearButton onClear={() => dispatch({ type: 'answersCleared' })} />
      </div>
      <p className="soft">Press 1 to 4 to answer.</p>
      <div className="grid">
        {list.map((q) => {
          const a = state.answers[q.id];
          return (
            <button key={q.id} onClick={() => go({ q: q.id })} aria-current={q.id === current?.id || undefined}
              aria-label={`Question ${q.id}${a === undefined ? '' : a === 0 ? ', right' : ', wrong'}`}
              className={a === undefined ? undefined : a === 0 ? 'right' : 'wrong'}>{q.id}</button>
          );
        })}
      </div>
    </>
  );
}

function ClearButton({ onClear }: { onClear: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button onBlur={() => setArmed(false)} onClick={() => { if (armed) onClear(); setArmed(!armed); }}>
      {armed ? 'Press again to clear' : 'Clear my answers'}
    </button>
  );
}

// One status field, so "running" and "finished" can never both be true.
type Mock =
  | { status: 'setup' }
  | { status: 'running'; list: Question[]; index: number; answers: Answers }
  | { status: 'done'; list: Question[]; answers: Answers };

const SECONDS = 75;

export function MockInterview(props: Props) {
  const [mode, setMode] = useState<'spoken' | 'choice'>('spoken');
  return (
    <>
      <div className="toolbar" role="group" aria-label="Kind of mock interview">
        <button aria-pressed={mode === 'spoken'} onClick={() => setMode('spoken')}>Spoken</button>
        <button aria-pressed={mode === 'choice'} onClick={() => setMode('choice')}>Multiple choice</button>
      </div>
      {mode === 'spoken' ? <SpokenMock dispatch={props.dispatch} /> : <ChoiceMock dispatch={props.dispatch} />}
    </>
  );
}

function ChoiceMock({ dispatch }: { dispatch: Dispatch<Action> }) {
  const [mock, setMock] = useState<Mock>({ status: 'setup' });

  if (mock.status === 'setup') {
    return (
      <>
        <h2>Multiple choice</h2>
        <p>Random conceptual questions, {SECONDS} seconds each, and no feedback until the end. Anything you miss goes into your wrong answers.</p>
        <div className="toolbar">
          {[10, 20, 30].map((n) => (
            <button key={n} onClick={() => setMock({ status: 'running', list: pickRandom(questions.filter((q) => !q.code), n), index: 0, answers: {} })}>
              {n} questions
            </button>
          ))}
        </div>
      </>
    );
  }

  if (mock.status === 'running') {
    const question = mock.list[mock.index]!;
    const answer = (option: number) => {
      const answers = { ...mock.answers, [question.id]: option };
      if (mock.index + 1 < mock.list.length) {
        setMock({ ...mock, index: mock.index + 1, answers });
      } else {
        dispatch({ type: 'answered', answers });
        setMock({ status: 'done', list: mock.list, answers });
      }
    };
    return (
      <Timed key={question.id} seconds={SECONDS} onTimeout={() => answer(-1)}>
        <QuestionCard question={question} onAnswer={answer} label={`Question ${mock.index + 1} of ${mock.list.length}`} />
      </Timed>
    );
  }

  const right = mock.list.filter((q) => mock.answers[q.id] === 0);
  const missed = mock.list.filter((q) => mock.answers[q.id] !== 0);
  return (
    <>
      <h1>{right.length} right of {mock.list.length}</h1>
      <p>{missed.length ? 'Go through these before the next round. Each one opens its explanation.' : 'A clean round. Try 30 questions next.'}</p>
      <ul className="missed">
        {missed.map((q) => (
          <li key={q.id}>
            <a href={href('quiz', { topic: q.topic, q: String(q.id) })}><Text>{q.question}</Text></a>
            <small>{q.topic}{mock.answers[q.id] === -1 && ', ran out of time'}</small>
          </li>
        ))}
      </ul>
      <button className="primary" onClick={() => setMock({ status: 'setup' })}>New round</button>
    </>
  );
}
