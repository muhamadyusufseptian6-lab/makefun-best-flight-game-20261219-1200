# ASHFALL POST — 9 sorties, 3 volcano isles, 18 refits, 6-part damage, 3 storm fronts, 20 feats

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/muhamadyusufseptian6-lab/makefun-best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/muhamadyusufseptian6-lab/makefun-best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Fly a bush plane on floats between volcano-island strips at golden dusk,
carrying medicine and mail before the ash plume closes the sky. Chase view
and a lit six-gauge cockpit, altitude / speed / heading always on the HUD,
glowing target rings and a lit runway ahead.

## The six systems

1. **9 sorties** — ring runs, clinic drops, night medevac, ash-plume run,
   dead-stick glide, typhoon-edge divert-or-push, the Last Lantern finale.
2. **18 refits** — draft 1 of 3 at every turnaround; they stack all season
   (ash filter, STOL wing, long-range tank, storm radar, cargo winch…).
3. **6-part damage** — engine, wing, tail, floats, fuel, radio; each fails
   differently (ash chokes the engine, gusts worry the tail).
4. **Fuel planner** — burn climbs with throttle squared; low fuel forces the
   divert-or-push call, an empty tank turns the sortie into a glide.
5. **3 storm fronts + ash plume** — gust bands shove you sideways, the plume
   east of Krakatau Kecil eats unfiltered engines.
6. **Flight recorder** — every landing graded by sink rate, 20 feats to earn,
   season grade S/A/B/C at the Last Lantern.

## Controls

| Key | Action |
|---|---|
| W / S or mouse wheel | throttle |
| ← → / A D | bank & turn |
| ↑ ↓ | climb / dive |
| Hold mouse | steer with the stick |
| F / G | flaps / gear |
| X | drop cargo |
| C | chase ⇄ cockpit |
| 1–9 | pick a sortie |
| P / R | pause / restart |

## Run it

Static files, no build step, no network: serve `game/` with any static
server, or `node serve.ts` then open http://localhost:8080.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` + `screenshots/` and writes `dossier.json`.

Built for the make.fun bounty "Make the best flight game"
(`best-flight-game-20261219-1200`). Referral: 515temp1
