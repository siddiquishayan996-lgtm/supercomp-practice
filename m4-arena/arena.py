"""Grid Harvest arena: two bots, one grid, simultaneous moves.

Protocol (one JSON object per line on the bot's stdin; bot answers one line on stdout):
  init  -> {"type":"init","you":0|1,"width":W,"height":H,"walls":[[x,y],...],"turns":N}
           bot replies "READY" within INIT_TIMEOUT seconds.
  turn  -> {"type":"turn","turn":t,"you":{"x","y","score"},"opp":{...},"cells":[[x,y],...]}
           bot replies one of N S E W STAY within TURN_TIMEOUT seconds.
  end   -> {"type":"end","result":"win"|"loss"|"draw"}  (no reply)

Rules: illegal / late / garbled moves count as STAY. Moving into a wall or off the grid is STAY.
If both bots move onto the same square, both stay. Landing on an energy cell scores 1.
New cells spawn in mirrored pairs so the board stays fair. Highest score after N turns wins.
"""
from __future__ import annotations

import json
import queue
import random
import subprocess
import sys
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path

W, H, TURNS = 15, 15, 200
INIT_TIMEOUT, TURN_TIMEOUT = 2.0, 0.2
MOVES = {"N": (0, -1), "S": (0, 1), "E": (1, 0), "W": (-1, 0), "STAY": (0, 0)}


def mirror(p):
    return (W - 1 - p[0], H - 1 - p[1])


def make_board(rng: random.Random):
    """Point-symmetric walls and starting cells."""
    walls = set()
    while len(walls) < 34:
        p = (rng.randrange(W), rng.randrange(H))
        if p in ((0, 0), (W - 1, H - 1)) or p == mirror(p):
            continue
        walls.update({p, mirror(p)})
    if not connected(walls):
        return make_board(rng)
    cells = set()
    while len(cells) < 24:
        p = (rng.randrange(W), rng.randrange(H))
        if p not in walls and p not in ((0, 0), (W - 1, H - 1)) and p != mirror(p):
            cells.update({p, mirror(p)})
    return walls, cells


def connected(walls) -> bool:
    free = {(x, y) for x in range(W) for y in range(H)} - walls
    seen, stack = {(0, 0)}, [(0, 0)]
    while stack:
        x, y = stack.pop()
        for dx, dy in MOVES.values():
            n = (x + dx, y + dy)
            if n in free and n not in seen:
                seen.add(n)
                stack.append(n)
    return seen == free


class Bot:
    """A bot subprocess with line-based, time-limited I/O."""

    def __init__(self, cmd: list[str], name: str):
        self.name = name
        self.dead = False
        self.proc = subprocess.Popen(
            cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
            text=True, bufsize=1,
        )
        self.lines: queue.Queue[str | None] = queue.Queue()
        threading.Thread(target=self._pump, daemon=True).start()

    def _pump(self):
        for line in self.proc.stdout:
            self.lines.put(line.strip())
        self.lines.put(None)

    def send(self, msg: dict):
        if self.dead:
            return
        try:
            self.proc.stdin.write(json.dumps(msg) + "\n")
            self.proc.stdin.flush()
        except OSError:
            self.dead = True

    def ask(self, msg: dict, timeout: float) -> str | None:
        if self.dead:
            return None
        while not self.lines.empty():  # drop stale answers that arrived after a timeout
            self.lines.get_nowait()
        self.send(msg)
        try:
            reply = self.lines.get(timeout=timeout)
        except queue.Empty:
            return None
        if reply is None:
            self.dead = True
        return reply

    def close(self):
        try:
            self.proc.kill()
            self.proc.wait(timeout=2)
        except (OSError, subprocess.TimeoutExpired):
            pass
        for pipe in (self.proc.stdin, self.proc.stdout):
            try:
                pipe.close()
            except OSError:
                pass


@dataclass
class Result:
    scores: list[int]
    faults: list[int] = field(default_factory=lambda: [0, 0])

    @property
    def winner(self):
        a, b = self.scores
        return 0 if a > b else 1 if b > a else None


def command_for(path: str) -> list[str]:
    return ["node", path] if path.endswith(".js") else [sys.executable, "-I", path]


def play(paths: list[str], seed: int, verbose=False) -> Result:
    rng = random.Random(seed)
    walls, cells = make_board(rng)
    pos = [(0, 0), (W - 1, H - 1)]
    scores, faults = [0, 0], [0, 0]
    bots = [Bot(command_for(p), Path(p).stem) for p in paths]
    try:
        for i, bot in enumerate(bots):
            init = {"type": "init", "you": i, "width": W, "height": H,
                    "walls": sorted(map(list, walls)), "turns": TURNS}
            if bot.ask(init, INIT_TIMEOUT) != "READY":
                faults[i] += 1
        for t in range(TURNS):
            wanted = []
            for i, bot in enumerate(bots):
                me, op = pos[i], pos[1 - i]
                msg = {"type": "turn", "turn": t,
                       "you": {"x": me[0], "y": me[1], "score": scores[i]},
                       "opp": {"x": op[0], "y": op[1], "score": scores[1 - i]},
                       "cells": sorted(map(list, cells))}
                move = bot.ask(msg, TURN_TIMEOUT)
                if move not in MOVES:
                    faults[i] += 1
                    move = "STAY"
                dx, dy = MOVES[move]
                n = (me[0] + dx, me[1] + dy)
                ok = 0 <= n[0] < W and 0 <= n[1] < H and n not in walls
                wanted.append(n if ok else me)
            if wanted[0] == wanted[1]:
                wanted = list(pos)
            pos = wanted
            for i in (0, 1):
                if pos[i] in cells:
                    cells.discard(pos[i])
                    scores[i] += 1
            if t % 6 == 5:  # mirrored spawn keeps the board fair
                p = (rng.randrange(W), rng.randrange(H))
                if p not in walls and p not in pos and mirror(p) not in pos and p != mirror(p):
                    cells.update({p, mirror(p)})
            if verbose and t % 50 == 49:
                print(f"turn {t + 1}: {bots[0].name} {scores[0]} - {scores[1]} {bots[1].name}")
        res = Result(scores, faults)
        for i, bot in enumerate(bots):
            outcome = "draw" if res.winner is None else "win" if res.winner == i else "loss"
            bot.send({"type": "end", "result": outcome})
        return res
    finally:
        for bot in bots:
            bot.close()


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("usage: python arena.py <botA> <botB> [seed]")
    seed = int(sys.argv[3]) if len(sys.argv) > 3 else int(time.time())
    r = play(sys.argv[1:3], seed, verbose=True)
    names = [Path(p).stem for p in sys.argv[1:3]]
    print(f"final: {names[0]} {r.scores[0]} - {r.scores[1]} {names[1]}  (faults {r.faults}, seed {seed})")
    print("winner:", "draw" if r.winner is None else names[r.winner])
