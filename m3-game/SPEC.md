# Mission 3 (practice): Neon Courier

You are a courier in the Neural Grid. Build a browser game (open index.html, no build step).

- Arena 800x500. Player moves with Arrow keys or WASD.
- Three drop zones (cyan, magenta, amber) sit at fixed spots.
- A package spawns at a random free spot, tagged with one zone colour. Walk over it to pick it up (carry one at a time).
- Deliver it to the matching zone: +100 points, plus a speed bonus (up to +50) for fast delivery.
- Security drones patrol and bounce off walls. Touching one costs a life, drops your package, and gives 1.5 s of invulnerability.
- Every 3 deliveries a new drone joins.
- 3 lives, 90-second shift. Game ends when time or lives run out.
- HUD: score, lives, time, carried package. P pauses, R restarts. Best score saved in the browser.
- Use the assets in `assets/`.
