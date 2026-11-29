"""Round-robin: every pair plays GAMES matches, swapping sides each game."""
import itertools
import sys
from pathlib import Path

from arena import play

GAMES = int(sys.argv[1]) if len(sys.argv) > 1 else 6
bots = sorted(str(p) for p in Path(__file__).parent.joinpath("bots").glob("*_bot.*"))
table = {Path(b).stem: {"W": 0, "D": 0, "L": 0, "pts": 0, "faults": 0} for b in bots}

for a, b in itertools.combinations(bots, 2):
    na, nb = Path(a).stem, Path(b).stem
    wins = {na: 0, nb: 0}
    for g in range(GAMES):
        pair = [a, b] if g % 2 == 0 else [b, a]
        names = [Path(p).stem for p in pair]
        r = play(pair, seed=1000 + g // 2)  # both sides of each seed
        for i, n in enumerate(names):
            table[n]["pts"] += r.scores[i]
            table[n]["faults"] += r.faults[i]
        if r.winner is None:
            table[na]["D"] += 1
            table[nb]["D"] += 1
        else:
            w, l = names[r.winner], names[1 - r.winner]
            table[w]["W"] += 1
            table[l]["L"] += 1
            wins[w] += 1
    print(f"{na:>12} {wins[na]} - {wins[nb]} {nb}")

print(f"\n{'bot':>12}  W  D  L  cells faults")
for name, s in sorted(table.items(), key=lambda kv: (-kv[1]["W"], -kv[1]["pts"])):
    print(f"{name:>12} {s['W']:2} {s['D']:2} {s['L']:2} {s['pts']:6} {s['faults']:6}")
