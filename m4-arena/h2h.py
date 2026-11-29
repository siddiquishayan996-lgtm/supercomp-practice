"""Head-to-head over many seeds, both sides: python h2h.py botA botB [seeds]"""
import sys
from arena import play

a, b = sys.argv[1], sys.argv[2]
n = int(sys.argv[3]) if len(sys.argv) > 3 else 15
w = d = l = diff = 0
for seed in range(n):
    for flip in (False, True):
        r = play([b, a] if flip else [a, b], seed)
        me = 1 if flip else 0
        diff += r.scores[me] - r.scores[1 - me]
        if r.winner is None: d += 1
        elif r.winner == me: w += 1
        else: l += 1
print(f"{a} vs {b}: W{w} D{d} L{l}  avg margin {diff / (2 * n):+.2f}")
