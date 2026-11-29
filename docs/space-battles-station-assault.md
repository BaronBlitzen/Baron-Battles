# Space Battles — Station Assault

One team (the **defenders**) has a huge, immovable station. The other team (the **attackers**) must
destroy it. Decided with the user on 2026-11-28. This replaces the "one station each" idea in
`space-battles-rules.md` §10. Numbers live in `STATION_RULES` and `SHIPS.station_*` in `data.js`.

## Winning
- **Attackers win** by destroying the station. Kill points don't matter.
- **Defenders win** if the station survives round 9, or every attacking ship is destroyed.
- Both on the same round (station destroyed and no attacking ships left) is a draw.
- Surrender works as usual.

## Sides
- Any faction can defend. The TV picks which side defends (tap to swap).
- One defending player commands the station. It's the first defender to join; another defender can
  take it over from their phone during setup.
- With several defenders, the commander gets half as many ship points as each of the others.
  The commander doesn't have to buy any ships.

## By battle size

| | Small | Medium | Large |
|---|---|---|---|
| Attacker points | 90 | 180 | 270 |
| Defender points (the station is free) | 40 | 80 | 120 |
| Station hull | 40 | 75 | 110 |
| Shields per side (never regained) | 6 | 8 | 10 |
| Power | 12 | 18 | 24 |
| Particle Lances | 2 | 3 | 4 |
| Large Laser Batteries | 4 | 6 | 8 |
| Small Laser Batteries | 4 | 6 | 8 |
| Hangar (squadron slots) | 4 | 4 | 4 |
| Point-defense shots | 6 | 6 | 6 |

## The station
- Never moves. It can **rotate up to 30°** (2 clicks) a round, chosen in Plan Movement.
- Agility 0. About 1½ battleships long in each direction. Starts near the defenders' edge.
- **Particle Lances** point straight ahead (30°).
- **Lasers** are mounted on the four sides, spread evenly. Each covers 180°, facing out from its side.
- **Hangar squadrons** are the defending faction's, bought from the commander's points.
- **Criticals:** Hull Fire, Weapons, Bridge, Shield Generator, Thrusters (can't rotate). No Engines.
- Grapples and hooks can't pull it.

## Station stances (one per round)
- **No stance.**
- **Reinforce:** pick a side: +2 temporary shields there for this round only. (Temporary, because
  station shields are never regained.)
- **Overcharge:** +3 Power this round.
- **Critical Repairs:** as for ships. A damaged Bridge allows only this.

## Setup on the map
- Defender ships start on their edge, above and below the station.
- The usual random asteroids, kept clear of the station. No extra rocks or mines.

## Not in this version
Station Captains, captains for hangar squadrons, faction-specific station looks and weapon names.

## Balance (untested)
All numbers are first guesses for playtesting.
