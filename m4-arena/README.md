# Mission 4 (practice): Grid Harvest arena

Rules and the bot protocol are in the docstring at the top of `arena.py`.

| Command | What it does |
|---|---|
| `python arena.py bots/smart_bot.py bots/greedy_bot.py 7` | one match, seed 7 |
| `python h2h.py bots/smart_bot.py bots/greedy_bot.py 15` | 30 games, both sides of 15 seeds |
| `python tournament.py 6` | round robin of everything in `bots/` |
| `python -m unittest -v` | engine tests |

`bots/smart_bot.py` is the competitive bot. It predicts the opponent's next pickups,
skips cells it would lose the race for, and scores short tours so it goes for clusters.
Measured: vs greedy W21 D3 L6, vs the Node starter W15 D1 L4, worst turn ~46 ms.
