/** Mermaid source and a text alternative for each diagram. The words are what a screen reader gets. */
export type DiagramId = 'click' | 'state' | 'query' | 'firstLoad' | 'rendering' | 'booking' | 'sse' | 'figma';

type Diagram = { title: string; code: string; words: string[] };

export const diagrams: Record<DiagramId, Diagram> = {
  click: {
    title: 'From a click to the screen changing',
    code: `flowchart TD
  A["Click: the handler runs"] --> B["Set state: the change is queued"]
  B --> C["Render: React calls the component again"]
  C --> D{"Compare with the last result. Anything different?"}
  D -- "No" --> E["Nothing is written to the DOM"]
  D -- "Yes" --> F["Update the DOM: only the differences"]
  F --> G["The browser paints"]
  G --> H["Effects run, to sync with outside systems"]`,
    words: [
      'Click: the event handler runs.',
      'Set state: the change is queued. The variable does not change on this line.',
      'Render: React calls the component again and gets a new description of the screen.',
      'Compare: React checks the new result against the last one. If nothing is different, nothing is written to the DOM.',
      'Update the DOM: only the differences are written.',
      'The browser paints. Then effects run, to sync with outside systems.',
    ],
  },
  state: {
    title: 'Where should this state live?',
    code: `flowchart TD
  Q1{"Can you calculate it from something else?"} -- "Yes" --> A["Don't store it. Calculate it while rendering"]
  Q1 -- "No" --> Q2{"Does the server own it?"}
  Q2 -- "Yes" --> B["Server: the query cache"]
  Q2 -- "No" --> Q3{"Should refresh, back or a shared link keep it?"}
  Q3 -- "Yes" --> C["The URL: filters, tabs, page number"]
  Q3 -- "No" --> Q4{"Does only one component need it?"}
  Q4 -- "Yes" --> D["Local state, as low as possible"]
  Q4 -- "No" --> Q5{"Only a few neighbours?"}
  Q5 -- "Yes" --> E["Lift it to their parent"]
  Q5 -- "No" --> F["A store. Context for rare changes, Zustand or Redux for frequent ones"]`,
    words: [
      'Can you calculate it from something else? Then don\'t store it.',
      'Does the server own it? Then it goes in the query cache.',
      'Should refresh, back or a shared link keep it? Then it goes in the URL.',
      'Does only one component need it? Then it is local state, as low as possible.',
      'Do only a few neighbours need it? Then lift it to their parent.',
      'Otherwise it is really shared client state: a store. Context for rare changes, Zustand or Redux for frequent ones.',
    ],
  },
  query: {
    title: 'TanStack Query: cached, stale, refetch, invalidate',
    code: `stateDiagram-v2
  direction TB
  [*] --> Loading: first use, nothing cached
  Loading --> Fresh: fetch succeeds
  Fresh --> Stale: stale time passes
  Fresh --> Stale: invalidated after a change
  Stale --> Refetching: used again, focus or reconnect
  Refetching --> Fresh: new data arrives
  Refetching --> Stale: fails, old data stays
  Stale --> Unused: no component uses it
  Unused --> Refetching: asked again, old data shown at once
  Unused --> [*]: cache time passes, data is forgotten`,
    words: [
      'First use, nothing cached: the component shows a loading state and fetches.',
      'When the fetch succeeds, the data is fresh. Fresh data is shown and not fetched again.',
      'When the stale time passes, or the key is invalidated after a change, the data becomes stale.',
      'Stale data is still shown at once, and refetched in the background when it is used again, on window focus or on reconnect.',
      'If the refetch fails, the old data stays on screen.',
      'When no component uses the data, a cache-time clock starts (gcTime). If someone asks again before it ends, the old data is shown at once while it refetches. When it ends, the data is forgotten.',
    ],
  },
  firstLoad: {
    title: 'Next.js first load: CDN, HTML, streaming, hydration',
    code: `sequenceDiagram
  participant B as Browser
  participant C as CDN
  participant S as Next.js server
  B->>C: Ask for the page
  alt Static page
    C-->>B: Pre-rendered HTML, at once
  else Personal page
    C->>S: Forward the request
    S-->>B: The page frame, streamed first
    S-->>B: Slow parts, streamed when their data is ready
  end
  Note over B: Reads the HTML. Hero image and fonts start
  Note over B: First content painted: the user can see it
  B->>C: Ask for the JavaScript
  C-->>B: JavaScript files
  Note over B: Hydration: React attaches to the HTML
  Note over B: Buttons work: the user can use it`,
    words: [
      'The browser asks the CDN for the page.',
      'A static page comes back at once as pre-rendered HTML. A personal page goes on to the Next.js server, which streams the page frame first and the slow parts when their data is ready.',
      'The browser reads the HTML and starts the hero image and fonts.',
      'The first content is painted: the user can see the page.',
      'The browser downloads the JavaScript.',
      'Hydration: React attaches to the HTML, and the buttons start to work. The gap between seeing and using is what a lot of JavaScript makes worse.',
    ],
  },
  rendering: {
    title: 'Static, incremental, per request or client rendering',
    code: `flowchart TD
  Q1{"Is the page the same for everyone?"} -- "Yes" --> Q2{"Does it change often?"}
  Q2 -- "Rarely" --> S["Static: built ahead, served from the CDN. Marketing, docs"]
  Q2 -- "Sometimes" --> I["Incremental: static, rebuilt by time or when an editor publishes. Product or blog pages"]
  Q1 -- "No" --> Q3{"Private and very interactive, behind a login?"}
  Q3 -- "No" --> R["Server, per request: personal or always fresh. Costs server time"]
  Q3 -- "Yes" --> CL["Client: dashboards. Slower first view, no SEO"]
  R -.-> M["One page can mix them: a static frame at once, personal parts stream in"]
  S -.-> M`,
    words: [
      'Is the page the same for everyone? If yes, how often does it change?',
      'Rarely: static, built ahead and served from the CDN. For marketing and docs.',
      'Sometimes: incremental, static but rebuilt by time or when an editor publishes. For product or blog pages.',
      'Different for each user and it must be right: render on the server for each request. It costs server time.',
      'Private and very interactive, behind a login: render in the browser. Slower first view, no SEO.',
      'One page can mix them: a static frame arrives at once while personal parts stream in.',
    ],
  },
  booking: {
    title: 'Two people book one slot: the database decides',
    code: `sequenceDiagram
  actor A as Agent A
  actor B as Agent B
  participant API as Server
  participant DB as PostgreSQL
  Note over A,B: Both see it free and click at once
  A->>API: Book the slot
  B->>API: Book the same slot
  Note over API: Check identity, agency and input. Set the tenant for the transaction
  API->>DB: Save booking A
  API->>DB: Save booking B
  DB-->>API: A is saved
  DB-->>API: B is refused: overlapping bookings can't exist
  API-->>A: Confirmed
  API-->>B: Conflict: this slot was just taken, here are other times
  API-)A: Server-Sent Event: refresh the calendar
  API-)B: Server-Sent Event: refresh the calendar
  Note over A,DB: Tested with 20 at once: 1 booking and 19 clean conflicts`,
    words: [
      'Agent A and agent B both see the slot free and click in the same second.',
      'The server checks identity, agency and input, and sets the tenant for the transaction.',
      'Both bookings reach PostgreSQL. A rule that overlapping bookings can\'t exist lets only one through.',
      'A gets a confirmation. B gets a clear conflict answer, "this slot was just taken", with other times, not a general error.',
      'A Server-Sent Event tells every open calendar to refresh.',
      'Tested with 20 bookings at the same moment: 1 booking and 19 clean conflicts.',
    ],
  },
  sse: {
    title: 'Server-Sent Events: change, event, refetch, reconnect',
    code: `sequenceDiagram
  participant B as Your browser
  participant S as Server
  participant O as Another user
  B->>S: Open the event stream (plain HTTP, stays open)
  O->>S: Move a viewing (normal request: validation, permissions)
  S-->>O: Saved
  S-)B: Event: the calendar changed
  B->>S: Refetch the calendar data
  S-->>B: Fresh data
  Note over B,S: The connection drops
  B->>S: The browser reconnects by itself, with Last-Event-ID
  B->>S: Refetch, to catch up on what was missed`,
    words: [
      'Your browser opens an event stream to the server. It is plain HTTP and stays open.',
      'Another user moves a viewing through a normal request, with validation and permissions. The server saves it.',
      'The server sends an event down the stream: the calendar changed.',
      'Your browser refetches the calendar data and gets fresh data.',
      'If the connection drops, the browser reconnects by itself and sends the ID of the last event it saw.',
      'It then refetches, to catch up on anything it missed.',
    ],
  },
  figma: {
    title: 'Figma to production, with QA, UAT and rollback',
    code: `flowchart TD
  A["Agree on the goal and what done means, with the product owner and QA"] --> B["Read the design for gaps: empty, error, loading, small screens, permissions"]
  B --> C["Agree on the data shape. Decide where each piece of state lives"]
  C --> D["Small pull requests: tests on risky parts, keyboard check, review"]
  D --> E{"CI passes?"}
  E -- "No" --> D
  E -- "Yes" --> F{"QA passes?"}
  F -- "No" --> D
  F -- "Yes" --> G{"UAT: users accept it?"}
  G -- "No" --> D
  G -- "Yes" --> H["Release, behind a flag if it is risky"]
  H --> I{"Errors, speed and usage look right?"}
  I -- "Yes" --> J["Done"]
  I -- "No" --> K["Roll back or turn the flag off"]
  K --> D`,
    words: [
      'Agree with the product owner and QA on the goal and what done means.',
      'Read the design for gaps: empty, error, loading, small screens and permissions.',
      'Agree on the data shape, and decide where each piece of state lives.',
      'Build in small pull requests, with tests on the risky parts, a keyboard check and review.',
      'It goes through CI, then QA, then user acceptance (UAT). A failure at any of them goes back to the pull request.',
      'Release, behind a flag if it is risky. Watch errors, speed and usage. If they look wrong, roll back or turn the flag off, and fix it.',
    ],
  },
};

/** Which diagram belongs to which interview question. */
export const diagramForQuestion: Record<string, DiagramId> = {
  'Explain what happens from a click to the screen changing.': 'click',
  'Is React fast because of the virtual DOM?': 'click',
  'How do you decide where a piece of state should live?': 'state',
  'What are your options for fetching data in React, and which do you choose?': 'query',
  'TanStack Query, SWR or RTK Query: why one and not another?': 'query',
  'An action succeeds on the server but the screen shows old data. How do you think about it?': 'query',
  'What happens between a user typing your URL and being able to use the page?': 'firstLoad',
  'Explain server rendering, static, incremental and client rendering. How do you choose?': 'rendering',
  'Two people book the same slot in the same second. What happens in your system?': 'booking',
  'Your calendar updates live. Why Server-Sent Events and not WebSockets?': 'sse',
  'Design a notification bell with an unread count.': 'sse',
  'Take me through a feature from Figma to production.': 'figma',
};

/** Which diagram belongs to each flow on the Last look page. */
export const diagramForFlow: Record<string, DiagramId> = {
  'Click to screen': 'click',
  'First page load': 'firstLoad',
  'Data with TanStack Query': 'query',
  'Two people, one slot': 'booking',
  'Figma to production': 'figma',
};
