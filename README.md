# SuperComp 2026 Vibe Coding: practice kit

Practice drills that mirror the four missions in the rulebook. Stdlib only, no installs except `npm install` in m2.
**Do not submit any of this code at the event.** Rule 05 disqualifies code written before the event.
This kit is for rehearsing the workflow only.

| Folder | Mission drill | Run | Test |
|---|---|---|---|
| `m1-ruined-portal` | find & fix bugs in a web app | `npm start` → http://localhost:3000 | `npm test` |
| `m2-upgrade` | migrate to a library version documented only in `vendor/gridkit-2/docs` | `npm install && npm run route -- A B` | `npm test` |
| `m3-game` | build a game from `SPEC.md` + `assets/` | open `index.html` | `npm test` |
| `m4-arena` | write a bot for a stdin/stdout arena | `python tournament.py` | `python -m unittest -v` |

`git log` shows each mission's broken/starting state followed by the fix, so you can diff them to study the workflow.
