import type { CSSProperties, Dispatch } from 'react';
import data from './data/interview.json';
import type { Action, State } from './store';

type Props = { state: State; dispatch: Dispatch<Action> };

export function Interview({ state, dispatch }: Props) {
  let start = 0;
  const timeline = data.timeline.map((step) => {
    const from = start;
    start += step.minutes;
    return { ...step, from, to: start };
  });

  return (
    <>
      <h1>Your 30 minutes</h1>
      <p>A likely shape for the call. They may change the order, but the time limits still help: answer in 60 to 90 seconds, then stop and let them ask.</p>
      <ol className="timeline">
        {timeline.map((s) => (
          <li key={s.title} style={{ '--c': s.color, '--m': s.minutes } as CSSProperties}>
            <b>{s.from}–{s.to} min</b>
            <div><h3>{s.title}</h3><p>{s.goal}</p></div>
          </li>
        ))}
      </ol>

      <h2>What you can say</h2>
      <p>Built from your CV. Edit each one until it sounds like you. Square brackets mark facts only you know, so replace all of them, and change anything that isn't exactly true.</p>
      {data.scripts.map((s) => {
        const key = `script:${s.id}`;
        const text = state.notes[key] ?? s.text;
        const blanks = text.match(/\[[^\]]+\]/g)?.length ?? 0;
        return (
          <section className="story" key={s.id}>
            <h3><label htmlFor={key}>{s.title}</label></h3>
            <p className="soft">{s.when} · {blanks ? `${blanks} to fill in` : 'Ready to rehearse'}</p>
            <textarea id={key} rows={9} value={text}
              onChange={(e) => dispatch({ type: 'noteChanged', question: key, text: e.target.value })} />
          </section>
        );
      })}

      <h2>What to show them</h2>
      <p>Every need in the job description, with your proof. Try to use at least four of these in the call.</p>
      {data.proof.map((p) => (
        <section className="proof" key={p.need}>
          <div><h3>{p.need}</h3><p>{p.proof}</p></div>
          <p className="say">“{p.say}”</p>
        </section>
      ))}

      <h2>When it gets difficult</h2>
      {data.gaps.map((g) => (
        <section className="proof" key={g.title}>
          <h3>{g.title}</h3>
          <p className="say">“{g.say}”</p>
        </section>
      ))}
    </>
  );
}
