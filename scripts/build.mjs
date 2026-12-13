import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { logoBody } from '../src/emblem.js';
import { embedViews } from './views.mjs';

const here = fileURLToPath(import.meta.url);
const root = dirname(dirname(here));
const read = (file) => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n');
const fonts = {
  Tight: 'node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2',
  Serif: 'node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2',
  cn: 'assets/HaloCN.woff2',
};

function font(name) {
  const data = readFileSync(join(root, fonts[name]));
  if (data.toString('ascii', 0, 4) !== 'wOF2') throw Error('Invalid WOFF2: ' + name);
  return 'url(data:font/woff2;base64,' + data.toString('base64') + ') format("woff2")';
}

function notices() {
  const notices = [
    ['iPhone Halo', 'LICENSE'],
    ['Three.js', 'node_modules/three/LICENSE'],
    ['Inter Tight', 'node_modules/@fontsource-variable/inter-tight/LICENSE'],
    ['Instrument Serif', 'node_modules/@fontsource/instrument-serif/LICENSE'],
    ['Noto Sans SC (subset)', 'licenses/NotoSansSC-OFL.txt'],
  ];
  // Preserve the text verbatim, including the ASCII separators in the OFL.
  return (
    notices.map(([name, file]) => name + '\n' + read(file).trim()).join('\n\n') +
    '\n\nThis independent concept is not affiliated with or endorsed by Apple Inc.\n' +
    'Apple, the Apple logo and iPhone are excluded from the project license.'
  );
}

export function compile({ minify = true } = {}) {
  const views = embedViews(join(root, 'assets/fallback'));
  const output = buildSync({
    absWorkingDir: root,
    entryPoints: ['src/app.js'],
    bundle: true,
    write: false,
    format: 'iife',
    target: ['safari15', 'chrome93', 'firefox93'],
    charset: 'utf8',
    minify,
    legalComments: 'inline',
    define: { __HALO_VIEWS__: JSON.stringify(views) },
  });
  const script = output.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const css = read('src/style.css').replace(/url\(['"]?halo:(\w+)['"]?\)/g, (_, name) =>
    font(name),
  );
  return read('src/site.html')
    .replace('{{apple}}', () => logoBody)
    .replace('{{style}}', () => css)
    .replace('{{script}}', () => script)
    .replace('{{licenses}}', () => notices().replaceAll('</script', '<\\/script'));
}

if (process.argv[1] && resolve(process.argv[1]) === here) {
  const html = compile();
  mkdirSync(join(root, 'docs'), { recursive: true });
  writeFileSync(join(root, 'docs/index.html'), html);
  console.log('docs/index.html · ' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB');
}
