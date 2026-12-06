import * as esbuild from 'esbuild-wasm';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outdir = resolve(root, 'dist');
let initialized = false;

export async function build({ minify = true } = {}) {
  if (!initialized) {
    await esbuild.initialize({});
    initialized = true;
  }
  await mkdir(outdir, { recursive: true });
  await esbuild.build({
    entryPoints: [resolve(root, 'src/main.tsx')],
    bundle: true,
    outdir,
    entryNames: 'assets/app',
    assetNames: 'assets/[name]',
    loader: { '.png': 'file' },
    format: 'esm',
    platform: 'browser',
    target: ['es2020'],
    minify,
    sourcemap: !minify,
    logLevel: 'warning',
  });
  const source = await readFile(resolve(root, 'index.html'), 'utf8');
  const html = source.replace('<script type="module" src="/src/main.tsx"></script>',
    '<link rel="stylesheet" href="/assets/app.css" />\n    <script type="module" src="/assets/app.js"></script>');
  await writeFile(resolve(outdir, 'index.html'), html);
  return outdir;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const path = await build();
  console.log(`Built SYNC in ${path}`);
}
