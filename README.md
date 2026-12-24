# Wheelwright's Tide — the town that turns

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/geeldorus/wheelwrights-tide/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/geeldorus/wheelwrights-tide/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An entry for the make.fun bounty
[best-open-world-game-20261224-0000](https://make.fun/bounty/best-open-world-game-20261224-0000):
make the best open world game.

Six quarters — Bellmarket, Salt Harbour, Orchard Steps, Kilnworks, Chapel
Hill and the Netlofts — sit on one great turning disc around the lighthouse
axle. You are **Juno Pell, tide-warden**, and your job is the parcel rounds:
carry 12 named parcels between 18 named townsfolk. **Every hand-over rings
the chapel bell and the whole town turns 60°** — streets, stalls, landmarks
and neighbours all move with the disc, while the causeway and the mainland
dock never turn. The route you just walked is never the route back.

## The two state variables

- **WHEEL NOTCH (0–5)** — which turn the town sits at. Ring the bell yourself
  (B, 0.4 L of winch oil) to rotate a shortcut into place; the forecast table
  prices the route before and after the turn, in exact units.
- **TIDE (metres)** — a slow cycle from 0.4 m to 2.6 m. The outer ring road
  floods first, with the depth painted on the water to the centimetre. Moth
  the cargo trike fords 0.25 m and no more; wading slows Juno by a priced
  percentage; the causeway drowns under 0.70 m at high water.

Lamp oil has two exact uses and you must choose: 0.5 L lights one of the
nine town lamps, 0.4 L rings the bell for a shortcut.

## The almanac: weather, parcel kinds, the chain

- **Nine named weather fronts** roll over the harbour on a town-clock
  timetable — dawn fair, harbour breeze, kiln haze, the harbour squall,
  clearing, slack water, dusk calm, night rain, night calm. Each front
  carries a wind speed and pushes the tide by an exact offset (the squall
  stands the sea +0.18 m higher than the table; the dusk calm lets it
  fall −0.10 m early). Rain slants with the wind, cloud shadows drift
  over the quarters, gulls work the breeze and sit out the rain, and the
  forecast table's fifth row prices the front you are standing in and
  the one coming next.
- **Parcel kinds**: the twelve links are standard, fragile, timed or
  heavy. Fragile cargo (the glazed tiles, the 1887 tide table) loses
  condition in ford water and at a run — 90% or better pays +6. Timed
  cargo (the herring, the cardamom) races a market-bell deadline worth
  +5, decaying 1 coin per late 10 minutes. Heavy cargo pays a +4
  hauling premium. The task card quotes the care owed before you set off.
- **The chain strip** under the task card shows all twelve links:
  finished hand-overs checked off, the link in hand lit, each link
  naming the neighbour it ends with — because finishing a link is what
  turns the town for the next one.
- **The Town Almanac** (J) is Juno's journal page: the sky and what it
  does to the water, the link in hand, the sky-table of coming fronts,
  and the Festival Ledger — parcels as the gate, lamps, cats, tide-bells
  and learned habits as the trimmings, each with its exact count left.
  When the twelfth parcel lands, lanterns rise for every trimming earned.

## The town

- **24 landmarks** with name plates (Bell Arch, Spice Row, the Great Kiln,
  Wheel Chapel, Harbour Crane, Tide Gauge Post…), ring roads, spokes, a
  minimap that shows the disc as it sits now, and a red route ribbon with
  the exact distance to the next hand.
- **18 townsfolk** who stroll their quarters and ride the wheel with their
  homes. They also learn: cut through the orchard and Mara parks her plum
  cart on your line; keep the lamps lit and Wren refills your oil. The
  "WHAT THE TOWN HAS LEARNED x/8" panel lists every habit and its price.
- **Side work**: light 9 lamps before dark, find 5 cats who ride the wheel,
  ring 7 tide-bells the falling water uncovers.
- **A forecast table** pricing five ways to the target — walk, ride, wait
  for the tide, ring first, mind the front — each with exact minutes,
  water depth, oil cost and what the choice teaches the town.
- Day turns to dusk to night; the lighthouse beam sweeps the fixed water
  while the town turns beneath it. Deliver all 12 parcels and the Festival
  of the Sixth Notch begins, lanterns and all.

6 quarters × 12 parcels × 9 weather fronts × 3 lights = 1,944 rounds the
generator can deal. Static files, no network, no build step: serve `game/`
with any static server in a desktop browser. WASD/arrows move, SHIFT runs,
F mounts Moth the trike, E collects/delivers/lights, B rings the bell, TAB
toggles the forecast, L the learned panel, J the town almanac, M mutes,
P pauses.

Hand in with `node main.ts` (Node 22), which copies `game/` and
`screenshots/` to `/output` and writes the dossier.
