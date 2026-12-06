import { watch } from 'node:fs';
import { resolve } from 'node:path';
import { build } from './build.mjs';
import { serve } from './server.mjs';

const root = resolve(import.meta.dirname, '..');
const outdir = await build({ minify:false });
serve(outdir, Number(process.env.PORT) || 5173);
let timer;
for (const path of [resolve(root, 'src'), resolve(root, 'index.html')]) {
  watch(path, { recursive:true }, () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try { await build({ minify:false }); console.log('Rebuilt SYNC'); }
      catch (error) { console.error('Build failed:', error); }
    }, 150);
  });
}
