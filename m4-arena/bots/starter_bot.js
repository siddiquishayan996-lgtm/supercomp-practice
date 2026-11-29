// Node 20 starter bot: same protocol, greedy nearest-cell strategy.
const readline = require('node:readline');

const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
let W = 0;
let H = 0;
let walls = new Set();
const key = (x, y) => `${x},${y}`;

function firstStep(sx, sy, targets) {
  const prev = new Map([[key(sx, sy), null]]);
  const queue = [[sx, sy]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    if (targets.has(key(x, y)) && i > 0) {
      let k = key(x, y);
      while (prev.get(k).from !== key(sx, sy)) k = prev.get(k).from;
      return prev.get(k).dir;
    }
    for (const [d, [dx, dy]] of Object.entries(DIRS)) {
      const nx = x + dx;
      const ny = y + dy;
      const nk = key(nx, ny);
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && !walls.has(nk) && !prev.has(nk)) {
        prev.set(nk, { from: key(x, y), dir: d });
        queue.push([nx, ny]);
      }
    }
  }
  return 'STAY';
}

readline.createInterface({ input: process.stdin }).on('line', (line) => {
  const msg = JSON.parse(line);
  if (msg.type === 'init') {
    ({ width: W, height: H } = msg);
    walls = new Set(msg.walls.map(([x, y]) => key(x, y)));
    console.log('READY');
  } else if (msg.type === 'turn') {
    const targets = new Set(msg.cells.map(([x, y]) => key(x, y)));
    console.log(firstStep(msg.you.x, msg.you.y, targets));
  }
});
