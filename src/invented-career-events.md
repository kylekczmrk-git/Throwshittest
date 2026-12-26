# Invented career events — filling the blanks

Research/design note (2026-12-22), companion to `real-race-series.md` and
`club-level-events-by-theme.md`. Those files cover what real professional and
club series can use the roster. This file invents career-mode events in the
classic PP-limited arcade format (single races and short championships,
intake restrictions by PP band / drivetrain / era / make, staged as a ladder)
for the segments **neither real series nor club themes cover** — branded here
under the game's own name, Apex. Restrictions use the game's PP values
(most road cars sit at ≤450 PP; race cars run 800+). Track names are exact
in-game names from `src/tracks/tracks-data.js`. Suggested purses are in Cr.
against the game's test economy (keep them small; tune later).

## The blanks being filled

- **Drivetrain-only grids** — no real series runs FF-only or FR-only fields.
- **Small/everyday cars** — kei cars, comfort sedans/wagons and hatchbacks have
  club classes but no headline format.
- **Concept cars (62)** and **fictional LM specials (~15)** — no real series
  can enter them at all; they currently have no competitive home.
- **EV/hybrid** — emerging real classes are tiny; the roster's hybrids/concepts
  have no format.
- **A pace ladder** — real series are fixed classes; a career needs a
  ≤500 → ≤650 → ≤850 → prototype progression to climb.
- **Era racing as a ladder** — historic racing covers periods piecemeal;
  decade championships (matching the Used Cars era tiles) give every decade
  from the ’40s–’60s lump to the ’10s its own event.
- **Non-race formats** — time-attack-by-the-clock leaderboards, judged drift,
  standing-start drags at the game's three strips.

## Summary

| # | Event | Format | Restriction | Blank filled |
|---|---|---|---|---|
| 1 | Front-Drive Weekend Cup | Single race | FF road cars, ≤450 PP | Drivetrain grids |
| 2 | Rear-Drive Masters | 3-race championship | FR road cars, ≤550 PP | Drivetrain grids |
| 3 | Mid-Engine Showdown | Single race | MR road cars, ≤650 PP | Drivetrain grids |
| 4 | Four-Wheel-Drive Cup | Single race | 4WD road cars, ≤650 PP | Drivetrain grids |
| 5 | Kei Sprint Cup | Single races (short) | Kei road cars, ≤380 PP | Microcars |
| 6 | Daily Driver Cup | Single race (longer) | Comfort road cars, ≤450 PP | Everyday cars |
| 7 | Hot Hatch Cup | 3-race championship | Hot hatchbacks, ≤550 PP | Everyday cars |
| 8 | Golden Era Revival ’40s–’60s | 3-race championship | Pre-1970 road + race | Era ladder |
| 9 | Seventies Cup | Single race | 1970–79 cars | Era ladder |
| 10 | Eighties Icons Cup | Single race | 1980–89 cars, ≤650 PP | Era ladder |
| 11 | Nineties Golden Age Cup | 4-race championship | 1990–99 cars, ≤700 PP | Era ladder (951-car decade) |
| 12 | Apex Clubman Cup | 3-race championship | Any road car, ≤500 PP | Pace ladder (entry) |
| 13 | Apex Sports Cup | 3-race championship | Any car, ≤650 PP | Pace ladder (mid) |
| 14 | Apex Hypercar Cup | Single race | Road cars, ≤850 PP | Pace ladder (top road) |
| 15 | Apex Prototype Cup | Night endurance invitational | Race prototypes only | Pace ladder (top) |
| 16 | Roadster Cup | Championship (one-make) | Mazda MX-5/Miata only | One-make (26 variants) |
| 17 | GT-R Lineage Cup | Single race | Road GT-R, all generations | One-make (62 cars) |
| 18 | Concept Showcase Cup | Invitational sprint | Concept category only | Concepts (62 cars) |
| 19 | LM Specials Invitational | Invitational sprint | Fictional LM specials only | Cars with no real counterpart |
| 20 | Electric & Hybrid Cup | Single race | EV/hybrid road + concept | Future class |
| 21 | Super Lap | Weekly time trial | Rotating PP class/track | Non-race format |
| 22 | Drift Trial | Judged single session | RWD road/race cars | Non-race format |
| 23 | Drag Shootout | Bracket sprint | Any car at the drag strips | Straight-line format |
| 24 | Night Endurance Special | 60-minute night race | Mixed road + race, ≤900 PP | Endurance special |

## Event cards

### Drivetrain challenges

**1. Front-Drive Weekend Cup** — Single race, 3 laps, Lydden Hill Race
Circuit. FF road cars only, ≤450 PP. Purse 8,000 Cr. The beginner-friendly
grid: huge roster slice (FF hatches/saloons), short track, low speeds.

**2. Rear-Drive Masters** — Championship (3 rounds): Brands Hatch, Oulton
Park, Cadwell Park. FR road cars, ≤550 PP. Points across rounds, purse
25,000 Cr. Purists' format; the natural step up from Event 1.

**3. Mid-Engine Showdown** — Single race, 5 laps, Circuit de Dijon-Prenois.
MR road cars, ≤650 PP. Purse 15,000 Cr. Covers the MR supercar/sports slice
that real one-make series fragment by brand.

**4. Four-Wheel-Drive Cup** — Single race, 5 laps, Circuit Paul Armagnac.
4WD road cars, ≤650 PP. Purse 15,000 Cr. (Rally-bred road cars invited; the
roster's Impreza/Lancer/Evo road cars plus AWD supercars.)

### Small and everyday cars

**5. Kei Sprint Cup** — Short sprints (2 laps): Three Sisters Circuit, then
Lydden Hill Race Circuit. Kei-class road cars only (Beat, S660, Cappuccino,
Mira, Move, Alto Works…), ≤380 PP. Purse 6,000 Cr. Note: the genre's natural
home track (Tsukuba) is not in the game — these two short UK circuits are the
substitutes. Real kei racing exists in Japan but has no headline format here.

**6. Daily Driver Cup** — Single race, 8 laps, Pembrey Circuit (National).
Any comfort road car (sedans, wagons, people-carriers, base hatches),
≤450 PP, no race cars. Purse 10,000 Cr. The format for the hundreds of
ordinary cars in the roster that no real series would headline.

**7. Hot Hatch Cup** — Championship (3 rounds): Brands Hatch, Silverstone
Circuit, Circuit Zandvoort. Hot hatchbacks only (Golf GTI, Civic Type R,
Clio/Mégane RS, Fiesta ST, Saxo/207 rally-adjacent road cars), ≤550 PP.
Purse 30,000 Cr.

### Era championships (mirrors the Used Cars era tiles)

**8. Golden Era Revival ’40s–’60s** — Championship: Goodwood Motor Circuit,
Silverstone Circuit, Cadwell Park. Pre-1970 road and race cars (the lumped
Used Cars pool, 75 cars). Purse 40,000 Cr. Weekend-long historic feel without
needing VSCC-grade period preparation rules.

**9. Seventies Cup** — Single race, 6 laps, Circuit de Charade. 1970–79 road
and race cars. Purse 18,000 Cr. Fills the muscle/GT transition decade.

**10. Eighties Icons Cup** — Single race, 6 laps, Autodromo Nazionale Monza.
1980–89 cars, ≤650 PP (keeps Group C prototypes out; road heroes in).
Purse 20,000 Cr.

**11. Nineties Golden Age Cup** — Championship (4 rounds): Suzuka
International Racing Course, Autodromo Nazionale Monza, Circuit de
Barcelona-Catalunya, Laguna Seca. 1990–99 cars, ≤700 PP — road and race
(JGTC, touring cars, GT500 ancestors all eligible). Purse 60,000 Cr. The
roster's biggest decade (951 cars) gets its flagship event.

### Pace ladder (the career spine)

**12. Apex Clubman Cup** — Championship (3 rounds): Snetterton Circuit,
Thruxton Circuit, Croft Circuit. Any road car, ≤500 PP. Purse 25,000 Cr.
Entry-level ladder rung for newly bought (new or Used) road cars.

**13. Apex Sports Cup** — Championship (3 rounds): Circuit de
Barcelona-Catalunya, Red Bull Ring, Silverstone Circuit. Any car, ≤650 PP.
Purse 45,000 Cr. Mid-ladder; tuned road cars and mild race cars meet.

**14. Apex Hypercar Cup** — Single race, 5 laps, Circuit de la Sarthe
(daytime). Road hypercars/super-exotics, ≤850 PP (90 road cars in roster sit
above 800 PP). Purse 50,000 Cr. Top of the road-car ladder.

**15. Apex Prototype Cup** — Invitational night endurance, 60 minutes,
Circuit de la Sarthe at night. Race prototypes only (Group C / LMP / GT-One
era machinery, ~32 roster cars), no PP cap. Purse 100,000 Cr. The ladder's
ceiling — and the format that gives the roster's fastest machinery a home
race at its spiritual circuit.

### One-make and homeless machinery

**16. Roadster Cup** — Championship (4 rounds): Tsukuba-substitutes Anglesey
Circuit, Cadwell Park, Lydden Hill Race Circuit, Three Sisters Circuit.
Mazda MX-5/Miata only — all 26 roster variants, stock PP classes. Purse
30,000 Cr. (Real Spec Miata/Ma7DA exist; this is the short-championship
career version.)

**17. GT-R Lineage Cup** — Single race, 6 laps, Suzuka International Racing
Course. Road Nissan GT-R only, all generations (62 roster cars). Purse
20,000 Cr. Showroom-spec parity race; LM/N24 race variants excluded.

**18. Concept Showcase Cup** — Invitational sprint, 3 laps, night,
Autodromo Nazionale Monza. Concept-category cars only (62 in roster),
no PP cap. Purse 35,000 Cr. Concepts have no real series — this is their
only possible grid, and a night sprint suits showcar drama.

**19. LM Specials Invitational** — Invitational sprint, 5 laps, Circuit de
la Sarthe. The fictional LM specials only (RX-7/RX-8 LM, Zonda LM, Impreza
LM, Skyline GT-R LM '01, 350Z Concept LM… ~15 cars). Purse 35,000 Cr.
These cars were invented for a game; a game-only invitational is the honest
format for them.

**20. Electric & Hybrid Cup** — Single race, 5 laps, Circuit Zandvoort. EV and hybrid road/concept cars (Prius
variants, Volt, i8, e-tron concepts, hybrid hypercars), ≤700 PP. Purse
20,000 Cr. Future-class placeholder that grows as EVs enter the roster.

### Non-race and special formats

**21. Super Lap** — Weekly time-standard event (not a race): one track,
one PP class, leaderboard by best lap; rotating weekly. Launch spec:
Nürburgring Nordschleife, ≤650 PP. Reward: 5,000 Cr. for beating the target
time. The repeatable, low-commitment format.

**22. Drift Trial** — Judged session at Teesside Autodrome (outfield
layout): RWD cars, score by angle/line/speed over 3 runs. Purse 12,000 Cr.
Real drifting exists (club file, Theme 8); this is the scored-arcade version.

**23. Drag Shootout** — Standing-start quarter-mile at Santa Pod Raceway
(quarter), Crail Raceway (quarter), Melbourne Raceway (eighth). Any car,
ET classes by launch result. Purse 8,000 Cr. per class win. Gives the three
drag-special cars (HKS machines, R33 Drag) headline billing.

**24. Night Endurance Special** — 60-minute night race, Nürburgring
Nordschleife. Mixed road + race grids, ≤900 PP, mandatory one pit stop.
Purse 80,000 Cr. The game's endurance showpiece; NLS covers this as a real
series, but as a one-off timed special it anchors the top of the career.

## Notes for implementation (when/if built)

- All restrictions are expressible with existing data: `pp`, drivetrain
  (`layout`/`drive`), `year` (eras), `cat` (road/race/concept), manufacturer
  and name (one-make/LM-specials lists). Used Cars era stock already filters
  by decade/race-cat the same way.
- Kei-car eligibility needs an explicit model list (name/affix match is
  unreliable); same for hot-hatch and EV/hybrid pools (a curated name list
  per event, like the logo slug lists).
- PP calibration from the live roster: road cars cluster ≤450 PP, race cars
  800+ — the ladder limits above (500/650/850) assume that scale.
- No event here reuses an existing publisher's event names or branding.
