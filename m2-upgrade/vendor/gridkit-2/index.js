// gridkit 2.x - grid maps and routing (ESM only, Promise API)
export const VERSION = '2.0.0';

export class NoPathError extends Error {
  constructor(from, to) {
    super(`no path from (${from.x},${from.y}) to (${to.x},${to.y})`);
    this.name = 'NoPathError';
    this.code = 'NO_PATH';
  }
}

export class Grid {
  #cells;
  constructor({ width, height, fill = 0 }) {
    if (!Number.isInteger(width) || !Number.isInteger(height)) throw new TypeError('width/height must be integers');
    this.width = width;
    this.height = height;
    this.markers = new Map();
    this.#cells = Array.from({ length: height }, () => Array(width).fill(fill));
  }
  inBounds({ x, y }) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  at(p) { return this.inBounds(p) ? this.#cells[p.y][p.x] : undefined; }
  put(p, v) { this.#cells[p.y][p.x] = v; return this; }
  neighbors({ x, y }) {
    return [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }].filter((p) => this.inBounds(p));
  }
}

export async function loadMap(text) {
  const rows = text.trim().split(/\r?\n/);
  const grid = new Grid({ width: rows[0].length, height: rows.length });
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '#') grid.put({ x, y }, 1);
    else if (/[A-Z]/.test(ch)) grid.markers.set(ch, { x, y });
    else if (ch !== '.') throw new SyntaxError(`bad tile '${ch}' at ${x},${y}`);
  }));
  return grid;
}

export function shortestPath(grid, { from, to }) {
  const key = (p) => `${p.x},${p.y}`;
  const prev = new Map([[key(from), null]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur.x === to.x && cur.y === to.y) {
      const path = [];
      for (let c = cur; c; c = prev.get(key(c))) path.unshift(c);
      return { path, cost: path.length - 1 };
    }
    for (const n of grid.neighbors(cur)) {
      if (grid.at(n) !== 1 && !prev.has(key(n))) { prev.set(key(n), cur); queue.push(n); }
    }
  }
  throw new NoPathError(from, to);
}

export const format = {
  credits(n, { decimals = 2 } = {}) { return `${n.toFixed(decimals)} CR`; },
};
