// Neon Courier - rendering, input and audio for the browser.
(function () {
  'use strict';
  const L = window.CourierLogic;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const hud = {
    score: document.getElementById('score'),
    lives: document.getElementById('lives'),
    time: document.getElementById('time'),
    cargo: document.getElementById('cargo'),
    best: document.getElementById('best'),
  };

  const img = (src) => Object.assign(new Image(), { src });
  const sprites = { courier: img('assets/courier.svg'), pkg: img('assets/package.svg'), drone: img('assets/drone.svg') };

  const keys = {};
  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    if (e.code === 'KeyP' && !state.over) state.paused = !state.paused;
    if (e.code === 'KeyR' || (state.over && e.code === 'Enter')) restart();
    unlockAudio();
  });
  addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  // Tiny synth beeps; created on first key press to satisfy autoplay rules.
  let audio = null;
  function unlockAudio() { if (!audio) try { audio = new AudioContext(); } catch { audio = false; } }
  function beep(freq, dur = 0.08, type = 'square') {
    if (!audio) return;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  }

  const BEST_KEY = 'neon-courier-best';
  let best = Number(localStorage.getItem(BEST_KEY)) || 0;
  let state, floaters, shake;
  function restart() { state = L.createGame(); floaters = []; shake = 0; }
  restart();

  const zoneColor = (id) => L.ZONES.find((z) => z.id === id).color;

  function handle(events) {
    for (const e of events) {
      if (e.type === 'pickup') beep(660);
      if (e.type === 'deliver') {
        beep(880, 0.12); setTimeout(() => beep(1320, 0.12), 90);
        floaters.push({ x: state.player.x, y: state.player.y - 20, text: `+${100 + e.bonus}`, t: 1 });
      }
      if (e.type === 'hit') { beep(140, 0.25, 'sawtooth'); shake = 0.3; }
      if (e.type === 'over' && state.score > best) { best = state.score; localStorage.setItem(BEST_KEY, best); }
    }
  }

  function drawGrid() {
    ctx.fillStyle = '#070f24';
    ctx.fillRect(0, 0, L.W, L.H);
    ctx.strokeStyle = 'rgba(62,230,230,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= L.W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, L.H); ctx.stroke(); }
    for (let y = 0; y <= L.H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(L.W, y); ctx.stroke(); }
  }

  function drawZones(t) {
    for (const z of L.ZONES) {
      const target = state.carrying && state.carrying.zone === z.id;
      const pulse = target ? 1 + Math.sin(t * 6) * 0.08 : 1;
      ctx.save();
      ctx.shadowColor = z.color;
      ctx.shadowBlur = target ? 30 : 10;
      ctx.strokeStyle = z.color;
      ctx.lineWidth = target ? 4 : 2;
      ctx.setLineDash(target ? [] : [6, 6]);
      ctx.beginPath(); ctx.arc(z.x, z.y, L.ZONE_R * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = z.color;
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(z.id.toUpperCase(), z.x, z.y + 4);
    }
  }

  function drawSprite(image, x, y, size, ring) {
    if (ring) {
      ctx.save(); ctx.shadowColor = ring; ctx.shadowBlur = 15; ctx.strokeStyle = ring; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, size / 2 + 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  function drawOverlay(title, sub) {
    ctx.fillStyle = 'rgba(4,8,20,0.75)';
    ctx.fillRect(0, 0, L.W, L.H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3ee6e6';
    ctx.font = 'bold 42px ui-monospace, monospace';
    ctx.fillText(title, L.W / 2, L.H / 2 - 10);
    ctx.fillStyle = '#cfe';
    ctx.font = '16px ui-monospace, monospace';
    ctx.fillText(sub, L.W / 2, L.H / 2 + 26);
  }

  function render(t, dt) {
    ctx.save();
    if (shake > 0) { shake -= dt; ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10); }
    drawGrid();
    drawZones(t);
    if (state.pkg) drawSprite(sprites.pkg, state.pkg.x, state.pkg.y, 26, zoneColor(state.pkg.zone));
    for (const d of state.drones) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(t * 4);
      ctx.drawImage(sprites.drone, -L.DRONE_R - 2, -L.DRONE_R - 2, L.DRONE_R * 2 + 4, L.DRONE_R * 2 + 4);
      ctx.restore();
    }
    const blink = state.invuln > 0 && Math.floor(t * 12) % 2 === 0;
    if (!blink) drawSprite(sprites.courier, state.player.x, state.player.y, 32, state.carrying && zoneColor(state.carrying.zone));
    if (state.carrying) drawSprite(sprites.pkg, state.player.x + 14, state.player.y - 18, 16);

    ctx.textAlign = 'center';
    ctx.font = 'bold 18px ui-monospace, monospace';
    floaters = floaters.filter((f) => (f.t -= dt) > 0);
    for (const f of floaters) {
      ctx.globalAlpha = f.t; ctx.fillStyle = '#ffe680';
      ctx.fillText(f.text, f.x, f.y - (1 - f.t) * 30);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (state.paused) drawOverlay('PAUSED', 'Press P to resume');
    if (state.over) drawOverlay(state.lives <= 0 ? 'COURIER DOWN' : 'SHIFT OVER', `Score ${state.score}  ·  ${state.deliveries} deliveries  ·  Enter to run again`);

    hud.score.textContent = state.score;
    hud.lives.textContent = '♦'.repeat(Math.max(0, state.lives)) || '-';
    hud.time.textContent = Math.ceil(state.timeLeft);
    hud.time.classList.toggle('low', state.timeLeft < 15);
    hud.cargo.textContent = state.carrying ? `→ ${state.carrying.zone}` : 'empty';
    hud.cargo.style.color = state.carrying ? zoneColor(state.carrying.zone) : '';
    hud.best.textContent = best;
  }

  let last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000;
    last = now;
    handle(L.update(state, keys, dt));
    render(now / 1000, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
