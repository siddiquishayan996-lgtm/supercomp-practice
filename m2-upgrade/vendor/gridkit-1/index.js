'use strict';
// gridkit 1.x - grid maps and routing (CommonJS, callback API)
const VERSION = '1.4.2';

function createGrid(w, h, fill = 0) {
  const cells = Array.from({ length: h }, () => Array(w).fill(fill));
  return {
    w, h, cells, markers: {},
    inBounds(x, y) { return x >= 0 && y >= 0 && x < w && y < h; },
    get(x, y) { return this.inBounds(x, y) ? cells[y][x] : undefined; },
    set(x, y, v) { cells[y][x] = v; },
    neighbors(x, y) {
      return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => this.inBounds(a, b));
    },
  };
}

// Map text: '#' wall, '.' road, capital letter = named marker on a road tile.
function loadMap(text, cb) {
  setImmediate(() => {
    try {
      const rows = text.trim().split(/\r?\n/);
      const grid = createGrid(rows[0].length, rows.length);
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '#') grid.set(x, y, 1);
        else if (/[A-Z]/.test(ch)) grid.markers[ch] = [x, y];
        else if (ch !== '.') throw new Error(`bad tile '${ch}' at ${x},${y}`);
      }));
      cb(null, grid);
    } catch (err) { cb(err); }
  });
}

// BFS. Returns [[x,y], ...] including both ends, or null.
function shortestPath(grid, from, to) {
  const key = ([x, y]) => `${x},${y}`;
  const prev = new Map([[key(from), null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur[0] === to[0] && cur[1] === to[1]) {
      const path = [];
      for (let c = cur; c; c = prev.get(key(c))) path.unshift(c);
      return path;
    }
    for (const n of grid.neighbors(cur[0], cur[1])) {
      if (grid.get(n[0], n[1]) !== 1 && !prev.has(key(n))) { prev.set(key(n), cur); queue.push(n); }
    }
  }
  return null;
}

function formatCredits(n) { return `${n.toFixed(2)} cr`; }

module.exports = { VERSION, createGrid, loadMap, shortestPath, formatCredits };
