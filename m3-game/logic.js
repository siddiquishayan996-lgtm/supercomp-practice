// Neon Courier - pure game rules (no DOM), shared by the browser and the tests.
(function (root) {
  'use strict';

  const W = 800;
  const H = 500;
  const SHIFT = 90; // seconds
  const PLAYER_R = 14;
  const PLAYER_SPEED = 230;
  const PACKAGE_R = 11;
  const DRONE_R = 14;
  const ZONE_R = 38;
  const INVULN = 1.5;
  const ZONES = [
    { id: 'cyan', color: '#3ee6e6', x: 90, y: 90 },
    { id: 'magenta', color: '#ff4dd2', x: W - 90, y: 90 },
    { id: 'amber', color: '#ffb84d', x: W / 2, y: H - 80 },
  ];

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function spawnPackage(s) {
    for (let tries = 0; tries < 100; tries++) {
      const p = {
        x: 40 + s.rng() * (W - 80),
        y: 40 + s.rng() * (H - 80),
        zone: ZONES[Math.floor(s.rng() * ZONES.length)].id,
        bornAt: s.time,
      };
      const clearOfZones = ZONES.every((z) => dist(p, z) > ZONE_R + 30);
      if (clearOfZones && dist(p, s.player) > 120) return p;
    }
    return { x: W / 2, y: H / 2, zone: ZONES[0].id, bornAt: s.time };
  }

  function spawnDrone(s) {
    const angle = s.rng() * Math.PI * 2;
    const speed = 110 + s.drones.length * 15;
    // Start on the side of the arena away from the player.
    const x = s.player.x < W / 2 ? W - 60 : 60;
    return { x, y: 60 + s.rng() * (H - 120), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
  }

  function createGame(rng = Math.random) {
    const s = {
      rng, time: 0, timeLeft: SHIFT, score: 0, lives: 3, deliveries: 0,
      player: { x: W / 2, y: H / 2 }, carrying: null, invuln: 0,
      drones: [], pkg: null, over: false, paused: false, events: [],
    };
    s.pkg = spawnPackage(s);
    s.drones.push(spawnDrone(s), spawnDrone(s));
    return s;
  }

  // input: { up, down, left, right } booleans. dt in seconds. Returns events this tick.
  function update(s, input, dt) {
    s.events = [];
    if (s.over || s.paused) return s.events;
    dt = Math.min(dt, 0.05); // avoid tunnelling after a tab switch
    s.time += dt;
    s.timeLeft = Math.max(0, s.timeLeft - dt);
    s.invuln = Math.max(0, s.invuln - dt);

    let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
    s.player.x = Math.min(W - PLAYER_R, Math.max(PLAYER_R, s.player.x + dx * PLAYER_SPEED * dt));
    s.player.y = Math.min(H - PLAYER_R, Math.max(PLAYER_R, s.player.y + dy * PLAYER_SPEED * dt));

    for (const d of s.drones) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < DRONE_R || d.x > W - DRONE_R) { d.vx = -d.vx; d.x = Math.min(W - DRONE_R, Math.max(DRONE_R, d.x)); }
      if (d.y < DRONE_R || d.y > H - DRONE_R) { d.vy = -d.vy; d.y = Math.min(H - DRONE_R, Math.max(DRONE_R, d.y)); }
      if (!s.invuln && dist(d, s.player) < DRONE_R + PLAYER_R) {
        s.lives -= 1;
        s.invuln = INVULN;
        if (s.carrying) {
          s.pkg = { ...s.carrying, x: s.player.x, y: s.player.y };
          s.carrying = null;
        }
        s.events.push({ type: 'hit' });
      }
    }

    // No pickups while invulnerable, otherwise a dropped package is instantly re-grabbed.
    if (!s.carrying && !s.invuln && s.pkg && dist(s.pkg, s.player) < PACKAGE_R + PLAYER_R) {
      s.carrying = s.pkg;
      s.pkg = null;
      s.events.push({ type: 'pickup', zone: s.carrying.zone });
    }

    if (s.carrying) {
      const zone = ZONES.find((z) => z.id === s.carrying.zone);
      if (dist(zone, s.player) < ZONE_R) {
        const bonus = Math.max(0, Math.round(50 - (s.time - s.carrying.bornAt) * 5));
        s.score += 100 + bonus;
        s.deliveries += 1;
        s.carrying = null;
        s.pkg = spawnPackage(s);
        if (s.deliveries % 3 === 0) s.drones.push(spawnDrone(s));
        s.events.push({ type: 'deliver', bonus });
      }
    }

    if (s.lives <= 0 || s.timeLeft <= 0) {
      s.over = true;
      s.events.push({ type: 'over', reason: s.lives <= 0 ? 'wrecked' : 'shift-ended' });
    }
    return s.events;
  }

  const api = { W, H, SHIFT, PLAYER_R, PACKAGE_R, DRONE_R, ZONE_R, ZONES, createGame, update, dist };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CourierLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
