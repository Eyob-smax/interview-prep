import { useEffect, useReducer, useSyncExternalStore } from 'react';
import type { Answers } from './lib';

export type Rating = 'good' | 'again';

export type State = {
  answers: Answers;
  planDone: string[];
  notes: Record<string, string>;
  ratings: Record<string, Rating>;
};

export type Action =
  | { type: 'answered'; answers: Answers }
  | { type: 'planToggled'; title: string }
  | { type: 'noteChanged'; question: string; text: string }
  | { type: 'rated'; question: string; rating: Rating }
  | { type: 'answersCleared' };

const KEY = 'interview-prep-v1';
const empty: State = { answers: {}, planDone: [], notes: {}, ratings: {} };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'answered':
      return { ...state, answers: { ...state.answers, ...action.answers } };
    case 'planToggled':
      return {
        ...state,
        planDone: state.planDone.includes(action.title)
          ? state.planDone.filter((t) => t !== action.title)
          : [...state.planDone, action.title],
      };
    case 'noteChanged':
      return { ...state, notes: { ...state.notes, [action.question]: action.text } };
    case 'rated':
      return { ...state, ratings: { ...state.ratings, [action.question]: action.rating } };
    case 'answersCleared':
      return { ...state, answers: {} };
  }
}

function load(): State {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return empty;
  }
}

/** Client state, kept in this browser. */
export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Private mode or full storage: the site still works, it just won't remember.
    }
  }, [state]);
  return [state, dispatch] as const;
}

/** The view and its filters live in the URL: #/quiz?topic=React&show=wrong&q=3 */
const subscribe = (notify: () => void) => {
  addEventListener('hashchange', notify);
  return () => removeEventListener('hashchange', notify);
};

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  return { view: path || 'last', params: new URLSearchParams(query) };
}

export function href(view: string, params: Record<string, string> = {}) {
  const query = new URLSearchParams(params).toString();
  return `#/${view}${query ? `?${query}` : ''}`;
}
