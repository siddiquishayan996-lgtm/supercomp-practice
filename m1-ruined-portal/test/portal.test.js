'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { JobStore } = require('../src/store');
const { createServer } = require('../src/server');

const seed = () => new JobStore([
  { title: 'A', reward: 10, district: 'Foundry' },
  { title: 'B', reward: 20, district: 'Grid' },
  { title: 'C', reward: 30, district: 'Foundry' },
]);

test('ids stay unique after a delete', () => {
  const s = seed();
  s.remove(2);
  const d = s.add({ title: 'D', reward: 5, district: 'Grid' });
  assert.equal(new Set(s.jobs.map((j) => j.id)).size, s.jobs.length);
  assert.equal(d.id, 4);
});

test('get accepts string ids from the URL', () => {
  assert.equal(seed().get('2').title, 'B');
});

test('page 1 is the first page', () => {
  const r = seed().list({ page: 1, size: 2 });
  assert.deepEqual(r.items.map((j) => j.title), ['A', 'B']);
});

test('district filter does not modify jobs', () => {
  const s = seed();
  const r = s.list({ district: 'Foundry' });
  assert.equal(r.total, 2);
  assert.equal(s.get(2).district, 'Grid');
});

test('rewards from forms are summed as numbers', () => {
  const s = new JobStore();
  s.add({ title: 'X', reward: '15', district: 'Grid' });
  s.add({ title: 'Y', reward: '5', district: 'Grid' });
  assert.equal(s.stats().totalReward, 20);
});

test('invalid jobs are rejected', () => {
  const s = new JobStore();
  assert.throws(() => s.add({ title: '  ', reward: 5, district: 'Grid' }));
  assert.throws(() => s.add({ title: 'Z', reward: -1, district: 'Grid' }));
  assert.throws(() => s.add({ title: 'Z', reward: 'abc', district: 'Grid' }));
});

test('HTTP API status codes', async (t) => {
  const server = createServer(seed()).listen(0);
  t.after(() => server.close());
  const base = `http://localhost:${server.address().port}`;

  const list = await fetch(`${base}/api/jobs?page=1&size=2`);
  assert.equal(list.status, 200);
  assert.equal((await list.json()).items.length, 2);

  const created = await fetch(`${base}/api/jobs`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'New', reward: 7, district: 'Grid' }),
  });
  assert.equal(created.status, 201);

  const bad = await fetch(`${base}/api/jobs`, { method: 'POST', body: '{nope' });
  assert.equal(bad.status, 400);

  const invalid = await fetch(`${base}/api/jobs`, { method: 'POST', body: JSON.stringify({ title: '' }) });
  assert.equal(invalid.status, 400);

  assert.equal((await fetch(`${base}/api/jobs/999`)).status, 404);
  assert.equal((await fetch(`${base}/api/jobs/999/complete`, { method: 'POST' })).status, 404);

  const done = await fetch(`${base}/api/jobs/1/complete`, { method: 'POST' });
  assert.equal(done.status, 200);
  assert.equal((await done.json()).done, true);
});
