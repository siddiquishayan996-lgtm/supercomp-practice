import { readFileSync } from 'node:fs';
import { planRoute } from './planner.js';

const [file, from, to] = process.argv.slice(2);
if (!file || !from || !to) {
  console.error('usage: node src/cli.js <map> <from> <to>');
  process.exit(2);
}
try {
  const r = await planRoute(readFileSync(file, 'utf8'), from, to);
  console.log(`${from} -> ${to}: ${r.moves} moves, ${r.label}`);
} catch (err) {
  console.error(`${err.code ?? 'ERROR'}: ${err.message}`);
  process.exit(1);
}
