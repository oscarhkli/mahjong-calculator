import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build as bundle } from 'esbuild';

interface BuildOptions {
  base: string;
  outDir: string;
}

function page(script: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mahjong Calculator</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="${script}"></script>
  </body>
</html>
`;
}

export async function build({ base, outDir }: BuildOptions) {
  const prefix = base.replace(/\/+$/, '');
  const html = page(`${prefix}/assets/app.js`);
  await bundle({
    entryPoints: { app: 'src/ui/main.tsx' },
    outdir: join(outDir, 'assets'),
    bundle: true,
    format: 'esm',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'warning',
  });
  for (const dir of [outDir, join(outDir, 'calculator')]) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
  }
}

if (import.meta.main) {
  await build({ base: process.env.BASE_PATH ?? '/', outDir: 'dist' });
}
