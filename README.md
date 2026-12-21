[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/duborui117-jpg/ballast-lanterns-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/duborui117-jpg/ballast-lanterns-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

# Ballast & Lanterns

**720 sorties · 8 aircraft · 48 refits · 60 feats · 12 cargo kinds**

Night mail-and-cargo flights over terraced river valleys lit by paper-lantern gate lines. **The plane you load is the plane you fly:** before every sortie you lash cargo crates into visible left, center, and right airframe bays—every kilogram immediately shifts wing loading, stall speed, climb ceiling, turn authority, trim pull, fuel burn, gear sag, and visible wing flex. Mid-flight you can press **`X`** at any instant to jettison the heaviest crate (or take the mid-route Dispatch Card choice to drop heavy ballast vs. press on heavy through `×1.6` bonus gates), watching stall speed drop and climb surge as the crate tumbles away into the valley below at the cost of delivery pay.

## How to Fly

- **Atlas & Loading**: Pick any of **720 deterministic sorties** (30 valley routes × 6 seasons × 4 contracts), open the Cargo Apron (`Enter`), load crates into Left / Center / Right bays while watching the aircraft sag, wings flex, and stall/climb gauges update live, then launch.
- **Pitch & Bank**: `W` / `S` (or `↑` / `↓`) pitch, `A` / `D` (or `←` / `→`) bank, or **click-and-drag** on the canvas as a flight yoke.
- **Throttle**: `Shift` increase, `Ctrl` decrease, or **mouse wheel**.
- **Airframe Systems**: `F` cycle flaps (`0 / 1 / 2`), `G` toggle landing gear, `Space` hold airbrake / wheel brakes, `L` toggle landing lamps.
- **Ballast & Decisions**: `X` drop heaviest crate immediately; `1` / `2` choose on the mid-route Dispatch Card (`1` drop heavy crates for safe margin vs. `2` press on heavy for `×1.6` bonus gates).
- **Menus & Session**: `H` Hangar & Refits, `B` Feats Ledger, `P` Pause, `M` Mute soft WebAudio, `R` Retry, `Esc` Back / Atlas.

## Systems

- **720 Deterministic Sorties**: 30 distinct terraced valley routes × 6 seasonal air-density & weather regimes (Early Mist, Autumn Lanterns, Monsoon Squall, Frost Moon, Dry Thermal, Winter Gale) × 4 cargo charters, each generating seeded river splines, lantern gates, crosswinds, villages, arrival strip length, and cargo manifests.
- **Load-Coupled Flight & Damage Model**: Stall speed scales with mass, wing area, air density, flaps, and wing damage; sustained stall with bank or asymmetric wing damage enters a recoverable spin; clipping gate frames or terraces tears wing fabric (visible listing + dark smoke) and degrades thrust.
- **8 Aircraft & 48 Refits**: Unlock 8 bespoke airframes from the *Wren-IV Postplane* biplane to the *Ironclad-18 Twin* (5–9 cargo bays), each customizable across 8 refit slots × 6 tiers (`WING`, `FRAME`, `ENGINE`, `TRIM`, `TANK`, `GEAR`, `LAMP`, `RIGGING`) that directly reshape mass, lift, power, drag, trim authority, tank size, gear strength, and fragile-cargo damping.
- **12 Cargo Kinds & 5-Part Touchdown Grading**: Haul Imperial Mail Sacks, Silk Bolts, Pressed Tea, Royal Ledgers, fragile Apothecary Vials & Porcelain Kilnware, Brass Astrolabes, Lantern Oil Casks, Cedar Spars, Salt Bricks, Clockwork Press Plates, and Iron Ballast Pigs. Land on the lantern-lined strip target ring for graded touchdowns (Sink Rate, Alignment, Gear/Flaps, Centerline/Ring, Cargo Intact) and unlock **60 career feats**.
- **Artisanal Canvas 2D & Soft WebAudio**: Zero external assets or libraries—deep teal night skies, shimmering river lantern reflections, riveted copper/brass dials, stitched rice-paper panels, and procedural low-pass prop hum with warm bronze gate chimes.

## Run It

Play locally on Node 22 (zero dependencies):

```bash
node serve.ts
```

Then open `http://localhost:8080` in desktop Chrome. Deterministic screenshot states are available via `?shot=play&seed=1`, `?shot=decision&seed=1`, `?shot=load&seed=1`, and `?shot=land&seed=1`.

Build the submission dossier locally:

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```
