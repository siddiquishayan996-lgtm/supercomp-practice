# Mission 2 (practice): The Upgrade

The route planner uses `gridkit` 1.x. Move it to `gridkit` 2.0 (in `vendor/gridkit-2`).
The only documentation is `vendor/gridkit-2/docs/MIGRATION.md`.

Required after the upgrade:
1. `package.json` depends on gridkit 2 and the project is an ES module.
2. `planRoute(mapText, from, to)` returns a Promise (no callback).
3. Result: `{ steps: [{x,y}...], moves, cost, label }`; `cost = moves * 1.5`, `label` uses gridkit 2 formatting.
4. Unknown marker rejects with `err.code === 'UNKNOWN_MARKER'`; no route rejects with `err.code === 'NO_PATH'`.
5. `npm run route -- A B` still prints the route.
