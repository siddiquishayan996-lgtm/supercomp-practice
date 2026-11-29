'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

// Deterministic RNG so tests are repeatable.
function seeded(seed = 42) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
const idle = { up: false, down: false, left: false, right: false };
const noDrones = (s) => { s.drones = []; return s; };

test('new game follows the spec', () => {
  const s = L.createGame(seeded());
  assert.equal(s.lives, 3);
  assert.equal(s.timeLeft, 90);
  assert.equal(s.drones.length, 2);
  assert.ok(s.pkg && L.ZONES.some((z) => z.id === s.pkg.zone));
});

test('player stays inside the arena', () => {
  const s = noDrones(L.createGame(seeded()));
  for (let i = 0; i < 200; i++) L.update(s, { ...idle, left: true, up: true }, 0.05);
  assert.equal(s.player.x, L.PLAYER_R);
  assert.equal(s.player.y, L.PLAYER_R);
});

test('pick up then deliver scores 100 + bonus and spawns a new package', () => {
  const s = noDrones(L.createGame(seeded()));
  s.player = { x: s.pkg.x, y: s.pkg.y };
  const ev = L.update(s, idle, 0.01);
  assert.equal(ev[0].type, 'pickup');
  const zone = L.ZONES.find((z) => z.id === s.carrying.zone);
  s.player = { x: zone.x, y: zone.y };
  const ev2 = L.update(s, idle, 0.01);
  assert.equal(ev2[0].type, 'deliver');
  assert.ok(s.score >= 100 && s.score <= 150);
  assert.equal(s.carrying, null);
  assert.ok(s.pkg);
});

test('wrong zone does not deliver', () => {
  const s = noDrones(L.createGame(seeded()));
  s.carrying = { zone: 'cyan', bornAt: 0 };
  s.pkg = null;
  const wrong = L.ZONES.find((z) => z.id !== 'cyan');
  s.player = { x: wrong.x, y: wrong.y };
  L.update(s, idle, 0.01);
  assert.equal(s.score, 0);
  assert.ok(s.carrying);
});

test('drone hit costs a life, drops cargo, grants invulnerability', () => {
  const s = L.createGame(seeded());
  s.carrying = { zone: 'amber', bornAt: 0 };
  s.pkg = null;
  s.drones = [{ x: s.player.x, y: s.player.y, vx: 0, vy: 0 }];
  L.update(s, idle, 0.01);
  assert.equal(s.lives, 2);
  assert.equal(s.carrying, null);
  assert.equal(s.pkg.zone, 'amber');
  L.update(s, idle, 0.01);
  assert.equal(s.lives, 2, 'no double hit while invulnerable');
});

test('a new drone joins every 3 deliveries', () => {
  const s = noDrones(L.createGame(seeded()));
  for (let i = 0; i < 3; i++) {
    s.player = { x: s.pkg.x, y: s.pkg.y };
    L.update(s, idle, 0.01);
    const z = L.ZONES.find((zz) => zz.id === s.carrying.zone);
    s.player = { x: z.x, y: z.y };
    L.update(s, idle, 0.01);
  }
  assert.equal(s.deliveries, 3);
  assert.equal(s.drones.length, 1);
});

test('game ends when the shift runs out, and pause freezes time', () => {
  const s = noDrones(L.createGame(seeded()));
  s.paused = true;
  L.update(s, idle, 0.05);
  assert.equal(s.timeLeft, 90);
  s.paused = false;
  for (let i = 0; i < 2000 && !s.over; i++) L.update(s, idle, 0.05);
  assert.equal(s.over, true);
  assert.equal(s.timeLeft, 0);
});
