# gridkit 2.0 migration guide

gridkit 2 is a breaking release. Read every section.

## 1. ESM only
`require('gridkit')` throws `ERR_REQUIRE_ESM`. Use `import { ... } from 'gridkit'`.
Your package must be an ES module (`"type": "module"`) or use `.mjs` files.

## 2. Points are objects
Every coordinate is `{ x, y }`. Arrays `[x, y]` are no longer accepted anywhere.

## 3. Grids
| 1.x                     | 2.x                                      |
|-------------------------|------------------------------------------|
| `createGrid(w, h, fill)`| `new Grid({ width, height, fill })`      |
| `grid.w`, `grid.h`      | `grid.width`, `grid.height`              |
| `grid.get(x, y)`        | `grid.at({ x, y })`                      |
| `grid.set(x, y, v)`     | `grid.put({ x, y }, v)` (chainable)      |
| `grid.markers.A`        | `grid.markers.get('A')` (now a `Map`)    |
| `grid.cells`            | removed (private)                        |

## 4. loadMap returns a Promise
`loadMap(text, (err, grid) => ...)` becomes `const grid = await loadMap(text)`.
Invalid tiles now reject with `SyntaxError`.

## 5. shortestPath
`shortestPath(grid, from, to)` → `shortestPath(grid, { from, to })`.
Returns `{ path: [{x,y}...], cost }` where `cost` is the number of moves.
When no route exists it **throws `NoPathError`** (`err.code === 'NO_PATH'`) instead of returning `null`.

## 6. Formatting
`formatCredits(n)` is removed. Use `format.credits(n, { decimals })`.
Output changed from `"12.00 cr"` to `"12.00 CR"`.
