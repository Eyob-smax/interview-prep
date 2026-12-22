You are working in my interview-prep app (React 19, TypeScript, esbuild, no router library). Read README.md and everything in src/ first. Then tell me your plan in ten lines or fewer, and start.

## Why this exists

I have a 30-minute interview for a full-stack role with a strong frontend focus. There is no live coding. I am a backend-leaning engineer, so I need to explain frontend ideas clearly, aloud, in 60 to 90 seconds. The interviewer will probably go in this order: about me, my CV, tricky questions, React, data fetching and Next.js, a mini system design, backend performance, accessibility.

Everything you add must help me answer "what would you use, why, and why not the other one?" or "walk me through the flow". Do not add code puzzles.

## What to build, in this order

Finish and check one step before the next. The app must work after every step, because I may stop at any time.

1. Diagrams. Add Mermaid from npm, bundled so that it works offline, and load it only when a diagram is opened. Make one diagram for each of these, next to the matching question or flow:
   - click, state update, render, compare, DOM, paint (flowchart)
   - where state should live: server, URL, local, store (decision tree)
   - TanStack Query: cached, stale, refetch, invalidate (state diagram)
   - Next.js first load: CDN, HTML, streaming, hydration (sequence diagram)
   - static, incremental, per request or client rendering (decision tree)
   - two people booking one slot, with the database deciding (sequence diagram)
   - Server-Sent Events: change, event, refetch, reconnect (sequence diagram)
   - Figma to production, including QA, UAT and rollback (flowchart)
2. Interactive explanations. Small simulations with controls, each with one sentence on what to notice:
   - Rendering: a component tree where I move state up or down and see which parts re-render
   - Cache timeline: sliders for stale time and cache time, and a "leave and return" button that shows what happens
   - Race condition: two searches with adjustable delays, with and without cancelling the old request
   - Waterfall or parallel: three requests as bars, with the total time
   - Live updates: polling, SSE and WebSocket side by side, showing messages sent and delay
   - Page speed: switch the hero image priority, fonts and JavaScript on and off, and see what moves in the loading timeline. Label it as an illustration, not as a measurement
3. Animation. Animate a change only when it shows cause and effect: a request travelling, a component re-rendering, an item moving. Use CSS transforms and opacity, 150 to 400 ms. No decoration.
4. Rehearsal. In the spoken mock, add an optional recording with the browser's MediaRecorder so that I can listen to my answer. Keep it on my device. After each answer, show the three points that I should have said as a checklist.

## My real facts

Use only these and what is already in src/data. Never invent numbers, causes or experience. Where a fact is missing, keep the [square brackets] so that I fill it in.

- Rem: I own the Next.js and TanStack frontend. Mobile PageSpeed 61 to 96, SEO 83 to 100, accessibility and best practices to 100
- How: WebP images in fixed sizes, one high-priority hero, the rest lazy; self-hosted fonts with two preloaded; no React Query on the landing page; sections start near scroll; YouTube loads on click; static pre-rendering; a fixed security header; tests that fail the build if this gets worse
- SEO bug: the login guard redirected robots.txt to the login page
- Propily: viewing scheduler with a live drag-and-drop calendar over Server-Sent Events, a 375px mobile agenda, PostgreSQL row-level security, and 20 simultaneous bookings giving 1 booking and 19 clean conflicts
- Certa: led a PHP-to-Bun migration of an AI service, 40% faster

## Rules

- Keep the existing look, the hash URLs and the localStorage key interview-prep-v1. My saved notes and ratings must still load.
- Everything works with only a keyboard, has a text alternative for each diagram, and respects prefers-reduced-motion.
- It must work at 360px wide without sideways scrolling of the page. Wide diagrams scroll inside their own box.
- Use simple, spoken English in all text.
- Keep dependencies few, and say why you add each one.
- After each step run npm run typecheck and npm run build, open the app in a browser, and check the new page yourself. Fix what you find before you go on.
- `node server.mjs` must still run the built app with nothing installed.

When you finish, tell me what you built, what you could not check, and the three things in the app I should practise first.
