import { useEffect, useId, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { diagrams, type DiagramId } from './diagrams';

const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const subscribeDark = (notify: () => void) => {
  darkQuery.addEventListener('change', notify);
  return () => darkQuery.removeEventListener('change', notify);
};

type Drawn = { svg: string; width: number } | { error: string } | null;

/** A closed box with the diagram in words. Mermaid is downloaded only when it is opened. */
export function Diagram({ id }: { id: DiagramId }) {
  const d = diagrams[id];
  const [open, setOpen] = useState(false);
  return (
    <details className="diagram" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Diagram: {d.title}</summary>
      {open && <Drawing id={id} />}
      <h4>The same, in words</h4>
      <ol>{d.words.map((w) => <li key={w}>{w}</li>)}</ol>
    </details>
  );
}

function Drawing({ id }: { id: DiagramId }) {
  const d = diagrams[id];
  const dark = useSyncExternalStore(subscribeDark, () => darkQuery.matches);
  // Mermaid uses the id in its CSS, so it must be a valid, unique selector.
  const domId = `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [drawn, setDrawn] = useState<Drawn>(null);

  useEffect(() => {
    let current = true;
    import('./mermaid-render')
      .then(({ renderDiagram }) => renderDiagram(domId, d.code, dark))
      .then((r) => current && setDrawn({ svg: r.svg, width: r.width }))
      .catch((e: unknown) => current && setDrawn({ error: String(e) }));
    return () => { current = false; };
  }, [d.code, dark, domId]);

  if (!drawn) return <p className="soft" role="status">Drawing the diagram…</p>;
  if ('error' in drawn) return <p role="alert">The diagram could not be drawn. The steps below say the same thing.</p>;
  return (
    // Wide diagrams scroll inside this box, never the page. Focusable so the keyboard can scroll it.
    <div className="diagram-scroll" tabIndex={0} role="group" aria-label={`${d.title}. Scrolls sideways if wide. The same diagram is described in words below.`}>
      <div className="diagram-svg" aria-hidden="true" style={{ '--w': `${Math.ceil(drawn.width)}px` } as CSSProperties}
        dangerouslySetInnerHTML={{ __html: drawn.svg }} />
    </div>
  );
}
