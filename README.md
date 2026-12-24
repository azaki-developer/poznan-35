# Poznań 35°

A small 3D puzzle game about heat, on real streets in Poznań, Poland. Free, in the browser, on a phone or a computer. No account and no ads.

**Play: https://azaki-developer.github.io/poznan-35/**

![Poznań 35°: people walk home on a winding path behind a dormitory, partly in the sun and partly in the shade](docs/share.jpg)

It is 35 °C (95 °F). People walk to the bus, to the tram and home. In the sun they get hotter, in the shade they recover. You have a few coins for trees and benches, sometimes a drinking fountain, a shade sail or a mist spray, and one cloud that you can move. Five levels, one to three minutes each.

The sun moves while people walk, and the shade moves with it. A tree that helps at 13:00 can miss the pavement at 15:00.

## What is real
- Streets, houses, stairs, tunnels, the trees that are already there and the tram line around the Słowiańska stop. Heights come from airborne laser scans, paths and roads from OpenStreetMap.
- The sun. It moves like it did on 27 June 2026, and so do the shadows.
- The heat on the display. At 16:00 on that day it felt like 42 °C (107 °F) in the sun and 33 °C (91 °F) in the shade. I calculated this with the SOLWEIG model (UTCI scale).
- The 58 facts after the levels. The list with sources and pages is in [SOURCES.md](SOURCES.md).

## What is made up
- The cloud, and trees that stand there in a second.
- The walks. People take detours, so that there is something to plan.
- The numbers on the cards, and how fast people get tired and recover. These are game rules, not medical advice.
- The people, the traffic, the timetable, and the colours and windows of the houses.

## Checks
| Check | Result |
|---|---|
| Shade in the game against a separate calculation on the original 1 m heights, 2,400 places on the walks | same result for 91% |
| Position of the sun against the same calculation | no difference |
| Every quote behind a fact against the page of the source | 86 of 86 found |
| Computer players, 40 games per level | see below |

Levels won by computer players (gold cups in brackets):

| Player | Level 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Does nothing | 0% | 0% | 0% | 0% | 0% |
| Plants anywhere | 25% (0) | 10% (1) | 0% | 0% | 0% |
| First-time player | 100% (33) | 75% (19) | 45% (3) | 50% (9) | 23% (1) |
| Big trees everywhere, then benches | 100% (38) | 95% (28) | 88% (13) | 68% (15) | 60% (7) |
| Shade where it helps right now, no planning | 100% (40) | 95% (31) | 78% (11) | 85% (21) | 65% (8) |
| Plans ahead, builds avenues, picks the right card | 100% (40) | 100% (40) | 100% (23) | 85% (23) | 100% (36) |

Nobody has checked the shade in the street yet. Both calculations are models.

## Run it
`python -m http.server 8767 --directory docs`, then open http://localhost:8767. Add `?l=3&all` to start at level 3 with all levels open.

## Files
| Where | What |
|---|---|
| `docs/` | The game. Plain JavaScript, no build step. The `?v=` in the addresses changes with every new version, so that a browser never mixes old and new files |
| `docs/js/sim.js` | All rules, prices, people and the five levels |
| `docs/js/field.js` | Position of the sun, heights, shade |
| `docs/js/main.js` | Screens, touch, camera, the main loop |
| `docs/js/audio.js` | The sounds. They are made in code, there are no sound files |
| `docs/data/` | The city, and the felt temperature by hour |
| `pipeline/` | Makes the city. Ask Overpass with `osm_query.txt` and save the answer as `osm.json`, then run `ground.py`, `export.py <docs/data>` (it packs the city with `pack.py`) and `walks.mjs --write`. `POZNAN_DATA` is the folder with the laser scans |
| `tests/bots.mjs <level> <games>` | The computer players |
| `tests/dump.mjs`, `check_shadows.py` | The separate shade check. It uses the sun calculation of [Shady Way Poznań](https://github.com/azaki-developer/shady-way-poznan) |

## Who did what
Abdurrahman Zaki, PhD researcher in urban climate: the idea, the research data and the heat model, play tests, decisions. An AI assistant (Claude) wrote the code and collected the facts.

## Licence
The code is here to read. Please ask before you reuse it (see [LICENSE](LICENSE)).

Map data: © OpenStreetMap contributors, ODbL. Heights: airborne laser scanning, GUGiK (geoportal.gov.pl). 3D: three.js (MIT). Font: Barlow (OFL).

A real walk in the shade: [Shady Way Poznań](https://azaki-developer.github.io/shady-way-poznan/)
