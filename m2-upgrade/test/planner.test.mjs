import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const pkg = JSON.parse(read('../package.json'));
const city = read('../maps/city.txt');
const blocked = read('../maps/blocked.txt');
const load = () => import('../src/planner.js');

test('project is ESM and depends on gridkit 2', () => {
  assert.equal(pkg.type, 'module');
  assert.match(pkg.dependencies.gridkit, /gridkit-2/);
  const installed = createRequire(import.meta.url)('../node_modules/gridkit/package.json');
  assert.match(installed.version, /^2\./);
});

test('planRoute returns a promise with object steps', async () => {
  const { planRoute } = await load();
  const r = await planRoute(city, 'A', 'B');
  assert.deepEqual(r.steps[0], { x: 0, y: 0 });
  assert.deepEqual(r.steps.at(-1), { x: 12, y: 4 });
  assert.equal(r.moves, r.steps.length - 1);
  assert.equal(r.cost, r.moves * 1.5);
  assert.equal(r.label, `${r.cost.toFixed(2)} CR`);
});

test('every step is a single orthogonal move', async () => {
  const { planRoute } = await load();
  const { steps } = await planRoute(city, 'C', 'D');
  for (let i = 1; i < steps.length; i++) {
    assert.equal(Math.abs(steps[i].x - steps[i - 1].x) + Math.abs(steps[i].y - steps[i - 1].y), 1);
  }
});

test('error codes', async () => {
  const { planRoute } = await load();
  await assert.rejects(planRoute(city, 'A', 'Z'), { code: 'UNKNOWN_MARKER' });
  await assert.rejects(planRoute(blocked, 'A', 'B'), { code: 'NO_PATH' });
});
