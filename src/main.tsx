import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { LastLook } from './last-look';
import { href, useRoute, useStore } from './store';
import { Concepts } from './concepts';
import { DesignPractice } from './design';
import { Explore } from './explore';
import { Interview } from './interview';
import { MockInterview, Plan, Quiz, Stories } from './views';
import './styles.css';

const views = {
  last: { label: 'Last look', View: LastLook },
  plan: { label: 'Study plan', View: Plan },
  interview: { label: '30 minutes', View: Interview },
  questions: { label: 'Questions', View: Concepts },
  design: { label: 'System design', View: DesignPractice },
  stories: { label: 'Your CV', View: Stories },
  explore: { label: 'Try it', View: Explore },
  mock: { label: 'Mock interview', View: MockInterview },
  quiz: { label: 'Quiz', View: Quiz },
};

function App() {
  const [state, dispatch] = useStore();
  const { view, params } = useRoute();
  const name = (view in views ? view : 'last') as keyof typeof views;
  const { View } = views[name];
  const question = params.get('q');
  const sim = params.get('sim');
  const design = params.get('p');

  // Braces matter: recent browsers return a promise from scrollTo, and React would call it as a cleanup.
  useEffect(() => {
    scrollTo(0, 0);
  }, [name, question, sim, design]);

  return (
    <>
      <header className="top">
        <div className="top-inner">
          <a className="brand" href={href('last')}><span aria-hidden="true" className="brand-mark" />Interview prep</a>
          <nav aria-label="Main">
            {Object.entries(views).map(([id, v]) => (
              <a key={id} href={href(id)} aria-current={id === name ? 'page' : undefined}>{v.label}</a>
            ))}
          </nav>
        </div>
      </header>
      <main><View state={state} dispatch={dispatch} params={params} /></main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
