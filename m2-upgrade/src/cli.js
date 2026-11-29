'use strict';
const fs = require('fs');
const { planRoute } = require('./planner');

const [file, from, to] = process.argv.slice(2);
planRoute(fs.readFileSync(file, 'utf8'), from, to, (err, r) => {
  if (err) { console.error(err.message); process.exit(1); }
  console.log(`${from} -> ${to}: ${r.steps.length - 1} moves, ${r.label}`);
});
