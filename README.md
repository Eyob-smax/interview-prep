# Interview prep

Study plan, a 30-minute interview script, notes on your CV, 56 spoken interview questions with model answers, a timed 30-minute mock interview and a multiple-choice quiz.
React 19 and TypeScript, bundled with esbuild. Progress is saved in your browser.

## Run it

The site is already built, so you only need Node 18 or later:

```
node server.mjs
```

Open http://localhost:4321. Stop it with Ctrl+C.

## Change it

```
npm install
npm run dev
```

`npm run dev` rebuilds and reloads on every save. `npm run build` updates `dist/`, and `npm run typecheck` checks the types.

- Last look page: `src/last-look.tsx` and `src/data/last-look.json`
- Prompt for Claude Code: `src/data/claude-code-prompt.md`
- Interview questions: `src/data/concepts.json`
- Quiz: `src/data/questions.json` (the first option is the correct one; the site shuffles them)
- Study plan and CV questions: `src/data/guide.json`
- 30-minute script: `src/data/interview.json`
- Views: `src/views.tsx`, `src/concepts.tsx` and `src/interview.tsx`, state and URL: `src/store.ts`
