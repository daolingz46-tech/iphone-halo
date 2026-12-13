import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';
import { compile } from '../scripts/build.mjs';
import { embedViews, angles, finishes, layers } from '../scripts/views.mjs';

const read = (p) =>
  readFileSync(new URL('../' + p, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const html = compile();

test('the checked-in page matches a new build', () => {
  assert.equal(
    html === read('docs/index.html'),
    true,
    'Rerun npm run build and commit docs/index.html',
  );
  const script = html.match(/<script>([\s\S]+?)<\/script>/)?.[1];
  assert.ok(script);
  assert.doesNotThrow(() => new Script(script));
  assert.doesNotMatch(
    html,
    /\{\{(?:script|licenses|style|apple)\}\}|__HALO_VIEWS__|url\(['"]?halo:/,
  );
});

test('the page has no external asset references', () => {
  const markup = html.split('<script>')[0];
  const refs = [...markup.matchAll(/\s(?:href|src)="([^"]+)"/gi)].map((m) => m[1]);
  for (const ref of refs) assert.match(ref, /^(?:#|data:)/);
  for (const m of markup.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) assert.match(m[1], /^data:/);
  assert.equal((markup.match(/data:font\/woff2;base64,/g) || []).length, 3);
  assert.doesNotMatch(markup, /@import\b/);
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of refs.filter((s) => s.startsWith('#'))) assert.ok(ids.includes(id.slice(1)), id);
  assert.equal((markup.match(/<button\b[^>]*\bdata-chapter=/g) || []).length, 3);
  assert.equal((markup.match(/<button\b[^>]*\bdata-color=/g) || []).length, finishes.length);
  assert.match(markup, /id="scrub"[^>]+max="24"/);
});

test('home and film ship with the same on-by-default sound preference', () => {
  const markup = html.split('<script>')[0];
  assert.equal(
    (markup.match(/class="sound" aria-label="关闭音效" aria-pressed="true"/g) || []).length,
    2,
  );
  assert.equal((markup.match(/class="sound-label">音效开</g) || []).length, 2);
});

test('all fallback renders are present, intact and embedded', () => {
  const dir = 'assets/fallback';
  const views = embedViews(dir);
  const expected = finishes.length * (angles.length + 1) + layers.length;
  assert.equal(readdirSync(dir).filter((f) => f.endsWith('.webp')).length, expected);
  const list = Object.values(views).flatMap((g) => Object.values(g));
  assert.equal(list.length, expected);
  for (const src of list) assert.ok(html.includes(src), 'Missing image in page');
});

test('the downloadable page carries the notices for all embedded components', () => {
  for (const text of [
    'ISC License',
    'three.js authors',
    'The Inter Project Authors',
    'The Instrument Serif Project Authors',
    'Reserved Font Name',
    'SIL OPEN FONT LICENSE',
    'Apple Inc.',
  ]) {
    assert.ok(html.includes(text), text);
  }
});
