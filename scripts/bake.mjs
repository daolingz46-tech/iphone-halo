import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { launch } from './browser.cjs';
import { angles, finishes, layers, filename } from './views.mjs';

const out = resolve(process.argv[2] || 'assets/fallback');
const js = buildSync({
  entryPoints: [fileURLToPath(new URL('./scene.js', import.meta.url))],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  define: { __HALO_VIEWS__: 'null' },
}).outputFiles[0].text;
const browser = await launch(['--enable-webgl', '--enable-gpu']);
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1250 }, offline: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 800));
  });
  await page.setContent('<canvas id="scene"></canvas>');
  await page.addScriptTag({ content: js });
  if (errors.length) throw Error(errors.join('\n'));
  const results = new Map();
  async function render(group, key, ...args) {
    const src = await page.evaluate((params) => window.render(...params), args);
    if (errors.length) throw Error(errors.join('\n'));
    const id = filename(group, key);
    if (!src.startsWith('data:image/webp;base64,')) throw Error('WebP encoding failed: ' + id);
    const raw = Buffer.from(src.split(',')[1], 'base64');
    if (raw.length < 950 || raw.toString('ascii', 8, 12) !== 'WEBP')
      throw Error('Empty view: ' + id);
    results.set(id, raw);
  }
  for (const i of finishes) {
    for (const angle of angles) await render(i, angle, 'view', angle, i, angle === 31);
    await render(i, 'macro', 'macro', 0, i);
  }
  for (const [i, z] of layers.entries()) await render('elements', i, 'pieces', z, 0);
  mkdirSync(out, { recursive: true });
  for (const [file, bytes] of results) writeFileSync(join(out, file), bytes);
  console.log(results.size + ' WebP views written to ' + out);
} finally {
  await browser.close();
}
