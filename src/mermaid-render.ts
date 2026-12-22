// Loaded only when a diagram is opened, so Mermaid never slows the first page.
import mermaid from 'mermaid';

let theme = '';

export async function renderDiagram(id: string, code: string, dark: boolean) {
  const wanted = dark ? 'dark' : 'neutral';
  if (theme !== wanted) {
    mermaid.initialize({ theme: wanted });
    theme = wanted;
  }
  return mermaid.render(id, code);
}
