import rawGuide from './data/guide.json';
import rawQuestions from './data/questions.json';

export type Question = {
  id: number;
  topic: string;
  level: number;
  question: string;
  code: string | null;
  /** The first option is the correct one. Use `order` to display them. */
  options: string[];
  explanation: string;
  say: string;
  order: number[];
};

/** Option index per question id. 0 is correct, -1 means time ran out. */
export type Answers = Record<number, number>;

export const LEVELS = ['', 'Often overlooked', 'Hard', 'Very hard'];
export const guide = rawGuide;

/** Shuffles with a fixed seed, so a question looks the same on every visit. */
function shuffled(seed: number): number[] {
  const order = [0, 1, 2, 3];
  let r = seed * 7919;
  for (let k = 3; k > 0; k--) {
    r = (r * 48271) % 2147483647;
    const j = r % (k + 1);
    [order[k], order[j]] = [order[j]!, order[k]!];
  }
  return order;
}

export const questions: Question[] = rawQuestions.map((q) => ({ ...q, order: shuffled(q.id) }));
export const topics = [...new Set(questions.map((q) => q.topic))];

export type Show = 'all' | 'new' | 'wrong';

export function filterQuestions(answers: Answers, topic: string, show: Show) {
  return questions.filter((q) => {
    const answer = answers[q.id];
    if (topic !== 'All' && q.topic !== topic) return false;
    if (show === 'new') return answer === undefined;
    if (show === 'wrong') return answer !== undefined && answer !== 0;
    return true;
  });
}

export function scoreByTopic(answers: Answers) {
  return topics.map((topic) => {
    const all = questions.filter((q) => q.topic === topic);
    const answered = all.filter((q) => answers[q.id] !== undefined);
    return {
      topic,
      total: all.length,
      answered: answered.length,
      right: answered.filter((q) => answers[q.id] === 0).length,
    };
  });
}

export function pickRandom<T>(pool: T[], count: number): T[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy.slice(0, count);
}
