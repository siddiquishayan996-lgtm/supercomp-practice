"""Contest-aware harvester.

Each turn:
  1. BFS distance maps from me and from the opponent.
  2. For each candidate first target, plan a short greedy tour (up to TOUR_LEN cells) and
     score it as a discounted sum, weighting each cell by whether I get there before the
     opponent can.
  3. Step along a shortest path to the best target, preferring steps that don't collide
     with the opponent.
Stdlib only, no network, well under the 200 ms turn limit.
"""
import json
import sys
from collections import deque

DIRS = {"N": (0, -1), "S": (0, 1), "E": (1, 0), "W": (-1, 0)}
TOUR_LEN = 4
DISCOUNT = 0.9
CANDIDATES = 10

W = H = 0
walls = set()
dist_cache = {}


def neighbors(p):
    for d, (dx, dy) in DIRS.items():
        n = (p[0] + dx, p[1] + dy)
        if 0 <= n[0] < W and 0 <= n[1] < H and n not in walls:
            yield d, n


def bfs(src):
    """Distances from src to every reachable square (walls are static, so cache)."""
    if src in dist_cache:
        return dist_cache[src]
    dist = {src: 0}
    q = deque([src])
    while q:
        cur = q.popleft()
        for _, n in neighbors(cur):
            if n not in dist:
                dist[n] = dist[cur] + 1
                q.append(n)
    dist_cache[src] = dist
    return dist


def predict_opponent(opp, cells, length=3):
    """Most bots chase their nearest cell: predict the opponent's next few pickups and ETAs."""
    claims = {}
    remaining = set(cells)
    cur, eta = opp, 0
    for _ in range(length):
        d = bfs(cur)
        options = [c for c in remaining if c in d]
        if not options:
            break
        nxt = min(options, key=lambda c: d[c])
        eta += d[nxt]
        claims[nxt] = eta
        remaining.discard(nxt)
        cur = nxt
    return claims


def ownership(my_eta, claim_eta, opp_dist):
    """How likely I am to collect a cell I reach at my_eta."""
    if claim_eta is not None:  # the opponent is probably heading there
        if my_eta < claim_eta:
            return 1.0
        return 0.4 if my_eta == claim_eta else 0.05
    return 1.0 if my_eta <= opp_dist else 0.75


def tour_value(me, first, cells, opp_dist, claims):
    def own(cell, eta):
        return ownership(eta, claims.get(cell), opp_dist.get(cell, 999))

    eta = bfs(me)[first]
    value = DISCOUNT ** eta * own(first, eta)
    remaining = set(cells) - {first}
    cur = first
    for _ in range(TOUR_LEN - 1):
        if not remaining:
            break
        d = bfs(cur)
        nxt = min(remaining, key=lambda c: d.get(c, 999))
        if nxt not in d:
            break
        eta += d[nxt]
        value += DISCOUNT ** eta * own(nxt, eta) * 0.8
        remaining.discard(nxt)
        cur = nxt
    return value


def choose(me, opp, cells):
    my_dist = bfs(me)
    opp_dist = bfs(opp)
    reachable = [c for c in cells if c in my_dist]
    if reachable:
        claims = predict_opponent(opp, cells)
        cands = sorted(reachable, key=lambda c: (my_dist[c], c))
        target = max(cands[:CANDIDATES], key=lambda c: (tour_value(me, c, reachable, opp_dist, claims), -my_dist[c]))
    else:
        # Nothing to grab: drift to the centre, where mirrored spawns are on average closest.
        centre = (W // 2, H // 2)
        target = min(my_dist, key=lambda p: (abs(p[0] - centre[0]) + abs(p[1] - centre[1]), p))
        if target == me:
            return "STAY"

    to_target = bfs(target)
    steps = [(d, n) for d, n in neighbors(me) if to_target.get(n, 999) == to_target[me] - 1]
    if not steps:
        return "STAY"
    # The opponent may move to any adjacent square; avoid those to dodge a bounce.
    opp_reach = {opp} | {n for _, n in neighbors(opp)}
    steps.sort(key=lambda s: (s[1] in opp_reach, s[0]))
    return steps[0][0]


def main():
    global W, H, walls
    for line in sys.stdin:
        msg = json.loads(line)
        if msg["type"] == "init":
            W, H = msg["width"], msg["height"]
            walls = {tuple(w) for w in msg["walls"]}
            dist_cache.clear()
            print("READY", flush=True)
        elif msg["type"] == "turn":
            me = (msg["you"]["x"], msg["you"]["y"])
            opp = (msg["opp"]["x"], msg["opp"]["y"])
            try:
                move = choose(me, opp, [tuple(c) for c in msg["cells"]])
            except Exception:  # never forfeit a turn to a bug
                move = "STAY"
            print(move, flush=True)


if __name__ == "__main__":
    main()
