# Interview prep

Study plan, a 30-minute interview script, notes on your CV, 57 spoken interview questions with model answers and diagrams, five system designs to practise step by step, six interactive simulations, a timed 30-minute mock interview with optional recording, and a multiple-choice quiz.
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
- Interview questions: `src/data/concepts.json` (`points` is the three-point checklist in the spoken mock)
- Diagrams: `src/diagrams.ts` (Mermaid source and the same diagram in words). Mermaid loads only when a diagram is opened, from `src/mermaid-render.ts`
- System design practice (five problems, six steps each, with the reason for every choice): `src/design.tsx` and `src/data/designs.json`
- Simulations (Try it page): `src/explore.tsx`
- Recording in the spoken mock: `src/recorder.ts`. Sound stays in the browser tab
- Quiz: `src/data/questions.json` (the first option is the correct one; the site shuffles them)
- Study plan and CV questions: `src/data/guide.json`
- 30-minute script: `src/data/interview.json`
- Views: `src/views.tsx`, `src/concepts.tsx` and `src/interview.tsx`, state and URL: `src/store.ts`

## Dependencies

- React and React DOM: the interface.
- Mermaid: draws the diagrams. It is bundled into `dist/chunks`, so diagrams work offline, and is only downloaded when a diagram is opened.

## Published

Every push to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/pages.yml`).
