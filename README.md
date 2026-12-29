# Rebound

A trivia practice game. Every clue you miss teaches the facts around its answer, then comes back later as a different clue.

Play: https://mlstarr.github.io/rebound/

- Solo games and a daily ten
- Buzzer board, trivia night, clue by clue (guess early for more points) or survivor (three strikes and you're out), on one device or in an online room
- Sixty seconds: as many bar trivia questions as you can in a minute
- Little kids: ages 2 to 5 hear a question and tap a picture. No reading, no clock, no losing, and leaving takes a long press
- Challenge links: send friends the same ten clues you just played
- Practice by subject, and a note on what your wrong answer really was
- Can be added to a phone's home screen, and works without a connection
- Big screen: open the page on a TV or a laptop plugged into one, choose Big screen, and play from phones
- Special rounds: true or false, closest number, name three, flags and picture puzzles
- If the host's device locks or drops, another player's device takes over
- Optional read-aloud, gentler clues and pick-from-four answers
- High scores, streaks, badges and head-to-head records
- Over 1,250 answers, half quiz show style and half bar trivia, plus nearly 190 special round questions
- Not affiliated with any TV quiz show, studio or publisher

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole game, including the original clue bank and the special rounds |
| `clues.txt` | Categories added since launch. The game reads it each time it opens |
| `check-clues.mjs` | Checks `clues.txt` for format errors, duplicates and clues that give away the answer |
| `checked.txt` | Which original categories have been checked against sources |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Let the game be installed and work offline. The network copy is always used first, so updates show right away |
| `leaderboard.gs` | Google Apps Script for the shared leaderboard and clue reports. Setup steps are at the top of the file |

## Adding clues

Add categories to the bottom of `clues.txt` in the format described there, then run:

    node check-clues.mjs

## Shared leaderboard

After `leaderboard.gs` changes, paste it into Apps Script again and use Deploy > Manage deployments > Edit > New version. Until then, scores from newer modes and clue reports wait on each player's device.

Shared scores go to a Google Sheet through the Apps Script web app set as `LEADERBOARD_URL`, near the top of `index.html`. To remove a score, delete its row in the Sheet's Scores tab.

Players can report a clue from its lesson card. Reports land in the Sheet's Reports tab.
