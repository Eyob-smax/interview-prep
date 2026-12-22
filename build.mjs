// npm run build makes dist/; npm run dev also serves it and reloads on every save.
import * as esbuild from 'esbuild';
import { cp, rm } from 'node:fs/promises';

const watch = process.argv.includes('--watch');
// Chunk names change with their content, so start clean.
await rm('dist', { recursive: true, force: true });
await cp('index.html', 'dist/index.html');

const options = {
  entryPoints: { app: 'src/main.tsx' },
  outdir: 'dist',
  bundle: true,
  // Splitting keeps Mermaid in its own files, downloaded only when a diagram is opened.
  splitting: true,
  chunkNames: 'chunks/[name]-[hash]',
  format: 'esm',
  jsx: 'automatic',
  loader: { '.md': 'text' },
  target: 'es2022',
  minify: !watch,
  sourcemap: watch,
  define: { 'process.env.NODE_ENV': JSON.stringify(watch ? 'development' : 'production') },
  banner: watch
    ? { js: "new EventSource('/esbuild').addEventListener('change', () => location.reload());" }
    : {},
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: 'dist', host: '127.0.0.1', port: 4321 });
  console.log(`Dev server: http://localhost:${port}`);
} else {
  await esbuild.build(options);
  console.log('Built dist/');
}
