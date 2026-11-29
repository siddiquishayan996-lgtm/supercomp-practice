import { loadMap, shortestPath, format } from 'gridkit';

const RATE = 1.5; // credits per move

function fail(code, message) {
  return Object.assign(new Error(message), { code });
}

export async function planRoute(mapText, fromName, toName) {
  const grid = await loadMap(mapText);
  const from = grid.markers.get(fromName);
  const to = grid.markers.get(toName);
  if (!from || !to) throw fail('UNKNOWN_MARKER', `unknown marker: ${!from ? fromName : toName}`);

  // gridkit 2 throws NoPathError (code NO_PATH) itself; let it propagate.
  const { path, cost: moves } = shortestPath(grid, { from, to });
  const cost = moves * RATE;
  return { steps: path, moves, cost, label: format.credits(cost) };
}
