import { useEffect, useRef } from 'react';
import { LEVELS, scoreByTopic, type Answers, type Question } from './lib';
import { href } from './store';

/** Renders ~text~ as inline code. */
export function Text({ children }: { children: string }) {
  return children
    .split('~')
    .map((part, i) => (i % 2 ? <code key={i}>{part}</code> : <span key={i}>{part}</span>));
}

type CardProps = {
  question: Question;
  /** undefined until the user has answered. */
  answer?: number;
  onAnswer: (option: number) => void;
  label: string;
};

export function QuestionCard({ question: q, answer, onAnswer, label }: CardProps) {
  const answered = answer !== undefined;

  useEffect(() => {
    if (answered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).matches('select,textarea')) return;
      const option = q.order[Number(e.key) - 1];
      if (option !== undefined) onAnswer(option);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [answered, onAnswer, q]);

  return (
    <article>
      <p className="soft">{label} · {q.topic} · {LEVELS[q.level]}</p>
      <h2 className="question"><Text>{q.question}</Text></h2>
      {q.code && <pre tabIndex={0}>{q.code}</pre>}
      <div className="options">
        {q.order.map((option, i) => {
          const right = answered && option === 0;
          const wrong = answered && option === answer && option !== 0;
          return (
            <button key={option} disabled={answered} onClick={() => onAnswer(option)}
              className={right ? 'right' : wrong ? 'wrong' : undefined}>
              <b>{i + 1}</b>
              <span>
                <Text>{q.options[option]!}</Text>
                {right && <em>Correct answer</em>}
                {wrong && <em>Your answer</em>}
              </span>
            </button>
          );
        })}
      </div>
      {answered && <Explanation question={q} right={answer === 0} />}
    </article>
  );
}

function Explanation({ question: q, right }: { question: Question; right: boolean }) {
  // Keyboard and screen reader users should land on the result, not on a disabled button.
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <>
      <h3 ref={ref} tabIndex={-1}>{right ? 'Right. Here is why' : 'Not this one. Here is why'}</h3>
      <p><Text>{q.explanation}</Text></p>
      <div className="say"><h3>Say it like this</h3><p><Text>{q.say}</Text></p></div>
    </>
  );
}

export function TopicBars({ answers }: { answers: Answers }) {
  return (
    <ul className="bars">
      {scoreByTopic(answers).map((t) => (
        <li key={t.topic}>
          <a href={href('quiz', { topic: t.topic })}>{t.topic}</a>
          <div className="track" aria-hidden="true">
            <i className="right" style={{ width: `${(t.right / t.total) * 100}%` }} />
            <i className="wrong" style={{ width: `${((t.answered - t.right) / t.total) * 100}%` }} />
          </div>
          <span>{t.answered ? `${t.right} right of ${t.answered}` : 'Not started'}</span>
        </li>
      ))}
    </ul>
  );
}
