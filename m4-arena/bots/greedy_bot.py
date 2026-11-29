"""Baseline: walk the shortest path to the nearest energy cell."""
import json
import sys
from collections import deque

DIRS = {"N": (0, -1), "S": (0, 1), "E": (1, 0), "W": (-1, 0)}
W = H = 0
walls = set()


def first_step(start, targets):
    seen = {start: None}
    q = deque([start])
    while q:
        cur = q.popleft()
        if cur in targets:
            while seen[cur] and seen[cur][0] != start:
                cur = seen[cur][0]
            return seen[cur][1] if seen[cur] else "STAY"
        for d, (dx, dy) in DIRS.items():
            n = (cur[0] + dx, cur[1] + dy)
            if 0 <= n[0] < W and 0 <= n[1] < H and n not in walls and n not in seen:
                seen[n] = (cur, d)
                q.append(n)
    return "STAY"


for line in sys.stdin:
    msg = json.loads(line)
    if msg["type"] == "init":
        W, H = msg["width"], msg["height"]
        walls = {tuple(w) for w in msg["walls"]}
        print("READY", flush=True)
    elif msg["type"] == "turn":
        me = (msg["you"]["x"], msg["you"]["y"])
        print(first_step(me, {tuple(c) for c in msg["cells"]}), flush=True)
