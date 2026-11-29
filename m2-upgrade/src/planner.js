'use strict';
const gk = require('gridkit');

const RATE = 1.5; // credits per move

function planRoute(mapText, fromName, toName, cb) {
  gk.loadMap(mapText, (err, grid) => {
    if (err) return cb(err);
    const from = grid.markers[fromName];
    const to = grid.markers[toName];
    if (!from || !to) return cb(new Error('unknown marker'));
    const path = gk.shortestPath(grid, from, to);
    if (!path) return cb(new Error('no path'));
    const cost = (path.length - 1) * RATE;
    cb(null, { steps: path, cost, label: gk.formatCredits(cost) });
  });
}

module.exports = { planRoute };
