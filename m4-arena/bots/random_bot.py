"""Baseline: random legal-looking moves."""
import json
import random
import sys

for line in sys.stdin:
    msg = json.loads(line)
    if msg["type"] == "init":
        print("READY", flush=True)
    elif msg["type"] == "turn":
        print(random.choice("NSEW"), flush=True)
