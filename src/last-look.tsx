import { useState } from 'react';
import prompt from './data/claude-code-prompt.md';
import data from './data/last-look.json';
import { Diagram } from './diagram';
import { diagramForFlow } from './diagrams';
import { href } from './store';

const performance = [
  ['Images', 'WebP in fixed sizes. One high-priority hero, the rest lazy.'],
  ['Fonts', 'Self-hosted. Only the two on the first mobile screen are preloaded.'],
  ['JavaScript', 'No React Query on the landing page. Sections start near scroll. YouTube on click.'],
  ['Static', 'Pre-rendered. A fixed security header keeps it that way.'],
  ['Tests', 'The build fails if someone adds a second priority image or forgets lazy loading.'],
];

const proof = [
  ['Tricky bug', 'The login guard redirected robots.txt to the login page. SEO went from 83 to 100.'],
  ['Live calendar', 'Server-Sent Events, because updates go one way. A separate agenda view for phones.'],
  ['Booking conflict', '20 at the same moment: 1 booking, 19 clear conflicts. The database decides.'],
  ['Data isolation', 'Row-level security, plus tests that act like an attacker.'],
  ['Migration', 'PHP to Bun, 40% faster. Say how you measured it.'],
];

export function LastLook() {
  return (
    <>
      <h1>Read this just before the call</h1>
      <p className="say"><b>Your opening:</b> I'm a full-stack engineer with more than five years in TypeScript, React, Next.js and Node. I own the Next.js frontend of a US talent platform, and took it from 61 to 96 on mobile. My roots are backend, so I can follow a feature from the screen to the query. I like stepping into existing code and finishing things.</p>
      <p className="say"><b>Why you are the best fit:</b> Because I own features end to end, from the design to Docker and deployment. I turn a Figma design into clean, reusable components with libraries like shadcn and MUI, connect them to the API, and test them at each level: unit, component, integration and end to end, mostly with Vitest. I also understand what happens after the merge: CI/CD, infrastructure and deployment. So you don't get someone who builds the screen and hands it off. You get someone who takes it to production and checks that it works there.</p>
      <h2>61 to 96: the first screen loads only what it needs</h2>
      <Pairs rows={performance} />
      <h2>Your other proof</h2>
      <Pairs rows={proof} />
      <h2>Flows to explain</h2>
      <p>Go through each one step by step, and say the step before you reveal it.</p>
      <Flows />
      <h2>Where should this state live?</h2>
      <StateGuide />
      <Diagram id="state" />
      <h2>Short answers</h2>
      <Pairs rows={data.answers} />
      <h2>If you get stuck, and at the end</h2>
      <p className="say">“I haven't met that one in production. Let me reason it through: I'd start by checking...”</p>
      <p><b>Ask them:</b> What would you want me to stabilise first? What slows work down between pull request and production?</p>
      <p>Longer answers are in <a href={href('questions')}>Questions</a> and <a href={href('interview')}>30 minutes</a>.</p>
      <h2>Take this app further with Claude Code</h2>
      <p>Open this project folder in Claude Code and paste the prompt. It asks for Mermaid diagrams, animation and interactive explanations, using only your real facts.</p>
      <CopyPrompt />
    </>
  );
}

function Pairs({ rows }: { rows: string[][] }) {
  return <dl className="map">{rows.map(([term, detail]) => <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}</dl>;
}

function Flows() {
  const [selected, setSelected] = useState(0);
  const flow = data.flows[selected]!;
  return (
    <div className="flow-box">
      <div className="toolbar" role="group" aria-label="Choose a flow">
        {data.flows.map((f, i) => (
          <button key={f.title} aria-pressed={i === selected} onClick={() => setSelected(i)}>{f.title}</button>
        ))}
      </div>
      {/* The key gives every flow its own step counter. */}
      <Flow key={flow.title} steps={flow.steps} say={flow.say} />
      {diagramForFlow[flow.title] && <Diagram key={`d-${flow.title}`} id={diagramForFlow[flow.title]!} />}
    </div>
  );
}

function Flow({ steps, say }: { steps: string[][]; say: string }) {
  const [step, setStep] = useState(0);
  const last = step === steps.length - 1;
  return (
    <>
      <ol className="flow">
        {steps.map(([where, title], i) => (
          <li key={title} className={i < step ? 'past' : i === step ? 'now' : undefined}>
            <button onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}>
              <small>{where}</small>{title}
            </button>
          </li>
        ))}
      </ol>
      <p className="flow-detail" aria-live="polite"><b>{step + 1}. {steps[step]![1]}.</b> {steps[step]![2]}</p>
      <div className="toolbar">
        <button disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        <button className="primary" onClick={() => setStep(last ? 0 : step + 1)}>{last ? 'Start again' : 'Next step'}</button>
      </div>
      <p className="say">“{say}”</p>
    </>
  );
}

const stateQuestions = [
  ['Can you calculate it from something else?', "Don't store it", 'Calculate it while rendering. A copy can go out of date.'],
  ['Does the server own it?', 'Query cache', 'TanStack Query. It is a cache, so it needs a key, a stale time and invalidation.'],
  ['Should refresh, back or a shared link keep it?', 'The URL', 'Filters, tabs, page number, selected item.'],
  ['Does only one component need it?', 'Local state', 'Keep it as low as possible. Lift it only when a neighbour needs it.'],
];

function StateGuide() {
  const [asked, setAsked] = useState(0);
  const [found, setFound] = useState(false);
  const question = stateQuestions[asked];
  const result = found && question
    ? question
    : question ? null : ['', 'Context or a store', 'Context for rare changes such as theme or language. Zustand or Redux when it changes often.'];
  return (
    <div className="flow-box" aria-live="polite">
      {result ? (
        <>
          <h3>{result[1]}</h3>
          <p>{result[2]}</p>
          <button onClick={() => { setAsked(0); setFound(false); }}>Start again</button>
        </>
      ) : (
        <>
          <h3>{question![0]}</h3>
          <div className="toolbar">
            <button onClick={() => setFound(true)}>Yes</button>
            <button onClick={() => setAsked(asked + 1)}>No</button>
          </div>
        </>
      )}
    </div>
  );
}

function CopyPrompt() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };
  return (
    <>
      <button className="primary" onClick={copy}>{status === 'copied' ? 'Copied' : 'Copy the prompt'}</button>
      {status === 'failed' && <p role="alert">Copying was blocked. Open the prompt below and select the text.</p>}
      <details><summary>Read the prompt</summary><pre className="prompt" tabIndex={0}>{prompt}</pre></details>
    </>
  );
}
