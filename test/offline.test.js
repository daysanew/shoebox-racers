import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

test('the offline list in sw.js has every file the game loads', () => {
  const root = new URL('../', import.meta.url), list = readFileSync(new URL('sw.js', root), 'utf8').split('];')[0];
  const listed = new Set([...list.matchAll(/'([^'\s]+\.[a-z0-9]+)'/g)].map(m => m[1]));
  for (const f of listed) assert.ok(existsSync(new URL(f, root)), `${f} is listed but missing`);
  for (const d of ['js', 'css', 'fonts', 'vendor']) {
    for (const f of readdirSync(new URL(d, root))) if (!f.endsWith('.txt')) assert.ok(listed.has(`${d}/${f}`), `${d}/${f} is not in sw.js`);
  }
});
