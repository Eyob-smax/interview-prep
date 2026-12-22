// Loaded only when a diagram is opened, so Mermaid never slows the first page.
import mermaid from 'mermaid';

mermaid.initialize({ theme: 'neutral' });

export async function renderDiagram(id: string, code: string) {
  return mermaid.render(id, code);
}
