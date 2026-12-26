# Club-level events by theme — roster and track fit

Research note (2026-12-22), companion to `real-race-series.md`. The professional
series in that file need factory race cars. This file drops that filter: at
**club level, road cars enter too** (with basic safety preparation and a class
to run in), so sorting is by **event theme/format** rather than by series
ladder. Under these rules essentially the whole 2,285-car roster can enter
something — the theme decides era, format and preparation level, not whether a
car is eligible.

Club examples below are representative sanctioning-club series (SCCA, NASA,
BARC, BRSCC, CSCC, VSCC/HRDC, state associations in Australia, etc.), not a
verified 2025 calendar for each — club calendars change yearly and are rarely
published in one place. Track names are the game's exact names from
`src/tracks/tracks-data.js`. The single best structural fit is obvious from the
track list itself: the first block of UK circuits (Anglesey, Cadwell Park,
Castle Combe, Croft, Donington, Goodwood, Knockhill, Lydden Hill, Mallory Park,
Oulton Park, Pembrey, Silverstone, Snetterton, Thruxton, Brands Hatch…), plus
the Australian state/club circuits (Lakeside, Baskerville, Morgan Park,
Wakefield Park, Symmons Plains, Wanneroo…) and the US club road courses
(Laguna Seca, Sonoma, VIR, Mid-Ohio, Lime Rock, Barber…), exist in the game
largely because club racing runs on them year-round.

## Theme summary

| Theme | Real examples | Roster fit | Game tracks |
|---|---|---|---|
| 1. Production-based club racing | SCCA Improved Touring / Showroom Stock, BARC Clubsport, BRSCC ClubSport Trophy, CSCC Tin Tops | Any road car, classed by power/weight/model | UK club circuits; US SCCA/NASA road courses; AU state circuits |
| 2. One-make club racing | Spec Miata, Ma7DA (MX-5), BRSCC Alfa Romeo Championship, Fun Cup, Porsche Club Championship | One model family at a time (Miata, Alfa, Beetle, 911…) | Same club circuits as Theme 1 |
| 3. Amateur endurance | ChampCar Endurance, Britcar Endurance, CSCC Club Enduro, 24H Series (amateur classes) | Cheap road-derived cars in mixed classes, team entry | US road courses (ChampCar); UK circuits (Britcar/CSCC) |
| 4. Timed speed events | Track days, Time Attack (UK/US), GridLife, British Sprint Championship | Any road car, classed by drive/power/aero | Circuit venues in game (sprints use full circuits); hillclimb venues mostly not in game |
| 5. Historic / classic (period themes) | VSCC, CSCC Classic, HRDC, Masters Historic, Silverstone Festival | Era-gated: pre-war, 1950s–60s, 1970s–80s, Group 1… | Goodwood, Silverstone, Brands Hatch GP, Cadwell, Thruxton, Mallory Park… |
| 6. Club rally / rallysprint | UK clubman & regional rallies, SCCA RallySprint, targa events | Road-based rally-prepared cars (the roster's ~33 rally cars plus rally-prepped road cars) | Circuit-hosted sprints in game (Cadwell, Croft, Pembrey, Anglesey); most stages are closed roads, not circuits |
| 7. Drag racing / RWYB | Santa Pod RWYB & Street Eliminator, Melbourne/Crail Raceway events, NHRA Sportsman | Literally any car — "run what ya brung" | Santa Pod Raceway, Melbourne Raceway, Crail Raceway are in the game as drag strips |
| 8. Autocross / autosolo / gymkhana & drift | SCCA Solo (autocross), BTRDA Autosolo, club drift days | Any road car; low-speed precision or sideways theme | Airfield-style game venues: Bedford Autodrome, Blyton Park, Teesside Autodrome |

## 1. Production-based club racing

The default club format worldwide: road cars with roll cage, harness, tow
straps and fluid checks, split into classes by model, power-to-weight or
showroom-stock equivalence. Wheel-to-wheel, sprint races, amateur drivers.

- **Real examples:** SCCA Improved Touring / Showroom Stock / B-Spec (USA);
  BARC Clubsport Championship and BRSCC ClubSport Trophy (UK); CSCC Tin Tops
  and Modern Classics (UK); NASA Spec/club classes and state-level production
  car racing in Australia (e.g. at Lakeside, Morgan Park, Wakefield Park).
- **Roster fit:** effectively the whole roster. Hot hatches class against hot
  hatches, kei cars against kei cars, supercars against supercars; the 246
  race cars simply run in the top classes. This is the theme that makes
  "road cars can enter" concrete.
- **Game tracks:** the UK club block above, US road courses (WeatherTech
  Raceway Laguna Seca, Sonoma Raceway, VIRginia International Raceway,
  Mid-Ohio Sports Car Course, Barber Motorsports Park, Lime Rock Park,
  Portland International Raceway, Watkins Glen International, Road America,
  Sebring International Raceway…), and the Australian club circuits.

## 2. One-make club racing

Theme = a single model family, parity by preparation rules. The most popular
club format in the world by entries.

- **Real examples & roster matches:**
  - **Spec Miata** (SCCA/NASA, one of the world's largest classes) and the UK's
    **Ma7DA** MX-5 championship — roster MX-5/Miata road cars (many variants).
  - **BRSCC Alfa Romeo Championship** — roster Alfa road cars (and its 155
    touring cars for the higher classes).
  - **Fun Cup** (VW Beetle endurance) — roster Beetle road cars and the VW New
    Beetle Cup Car / Lupo Cup cars already classed as race cars.
  - **Porsche Club Championship / Carrera Cup GB, Ginetta Junior & GTA, Lotus
    Elise Trophy themes** — roster 911, Ginetta and Elise/Exige road cars.
  - **VW Cup, Mini Se7ens/Mini Miglia themes** — roster Golf/Mini road cars.
- **Game tracks:** same club-circuit pool as Theme 1; one-make series rotate
  through almost every UK and US club venue.

## 3. Amateur endurance

Theme = team endurance on a budget, mixed classes on one grid (production
hatches/touring cars alongside GT3/pro machinery). The roster's touring and GT
cars drop straight in; scruffy road cars are the point of the exercise.

- **Real examples:**
  - **ChampCar Endurance Series** (USA, the $500-car/"lemons" philosophy):
    its venues are almost all in the game — Daytona International Speedway
    (Road Course), Sebring International Raceway, Watkins Glen International,
    VIRginia International Raceway, Road America, Charlotte Motor Speedway
    (Roval), Portland International Raceway, Sonoma Raceway, WeatherTech
    Raceway Laguna Seca, Mid-Ohio Sports Car Course, Michelin Raceway
    Road Atlanta.
  - **Britcar Endurance Championship** and **CSCC Club Enduro** (UK):
    production-derived GT/touring classes at Silverstone Circuit, Brands Hatch,
    Oulton Park, Donington Park, Snetterton Circuit, Croft Circuit.
  - **24H Series** (Creventic, pro-am): TCR/GT4/production classes at Circuit
    Paul Ricard, Circuit de Barcelona-Catalunya, Circuit de Spa-Francorchamps,
    Mugello Circuit, Algarve International Circuit — all in game.
  - **NLS club classes** (see previous file) are the same theme in Germany.

## 4. Timed speed events (no wheel-to-wheel)

Theme = one car against the clock. Classes by drive layout, power and aero —
the natural home for modified road cars, and for the roster's oddballs
(Pikes Peak Escudos, drag GT-Rs, kei cars) that fit nowhere else.

- **Real examples:**
  - **Track days** (every circuit in the game hosts them; any road car).
  - **Time Attack** — UK Time Attack Championship, US Global Time Attack /
    GridLife Time Attack: classes from Clubman to Pro, built road cars.
    UK rounds historically at Silverstone Circuit, Brands Hatch, Cadwell Park,
    Mallory Park, Snetterton Circuit; US at Laguna Seca, Sonoma, VIR, Road
    America — all in game.
  - **British Sprint Championship** — timed runs on full circuits (Goodwood
    Motor Circuit, Pembrey Circuit, Anglesey Circuit… in game).
  - **Hillclimb** (British Hill Climb Championship, VSCC speed events) is the
    same theme but on hills (Shelsley Walsh, Harewood, Gurston, Craigantlet —
    none in the game), so it is the one timed format the track list can't host.
- **Roster fit:** everything, but especially the modified/tuned road cars and
  the specials (Suzuki Escudo Pikes Peak '98, HKS drag cars, Spoon cars…).

## 5. Historic / classic racing (period themes)

Theme = the era is the regulation. Classes are gated by build year and
period-correct preparation, which maps directly onto the roster's era spread
(including the lumped ’40s–’60s Used Cars grouping).

- **Real examples:**
  - **VSCC** (Vintage Sports Car Club, pre-war sports/racing cars) — roster
    1930s–40s road/race cars; venues include Silverstone Circuit, Cadwell Park,
    Mallory Park, Oulton Park, Thruxton Circuit.
  - **CSCC Classic / HRDC** (Historic Racing Drivers Club: Tin Tops,
    Classic GT, Coys Trophy…) — 1950s–70s production saloons and GT cars;
    venues Silverstone, Brands Hatch (GP), Cadwell, Oulton, Thruxton,
    Donington Park, Castle Combe Circuit. HRDC's grids are exactly
    road-derived 1960s/70s cars.
  - **Masters Historic / Silverstone Festival** (60s/70s/80s F1, sports
    prototypes, touring cars as invited grids) — roster prototypes and
    touring cars of those decades.
  - **Goodwood Revival** (invitational, period-perfect) at Goodwood Motor
    Circuit — in game.
- **Roster fit:** era slices of the roster — lumped ’40s–’60s pool (75 cars),
  ’70s (72), ’80s (105) and the period race cars (Alfa 155 TI, BMW 320i/M3
  racers, Sauber C9, 787B…) for the later historic formulas.

## 6. Club rally and rallysprint

Theme = closed-road (or circuit-with-stages) timed rallying with
road-derived, rally-prepared cars. Preparation is the opposite of circuit
club racing: gravel suspension, mudflaps, sump guards.

- **Real examples:** UK clubman/regional rally championships (e.g. ANWCC,
  BTRDA clubman rallies), SCCA RallySprint (USA), and targa-format road
  rallies (e.g. Targa Tasmania — road cars, minimal prep, public-road stages).
- **Roster fit:** the ~33 period rally cars (Lancia 037/Delta S4, Escort
  RS200, Corolla WRC, Xsara/C4, Impreza/Lancer rally cars…) plus any
  road-based hatch/saloon as a clubman entry.
- **Game tracks:** only partly. Circuit-hosted rallysprint stages exist at
  venues like Cadwell Park, Croft Circuit, Pembrey Circuit and Anglesey
  Circuit (all in game), but most competitive mileage in club rallying is on
  closed public roads and forest stages, which the circuit list can't model —
  same caveat as WRC in the previous file.

## 7. Drag racing and RWYB

Theme = straight-line, heads-up or bracket racing; preparation ranges from
"nothing" (Run What Ya Brung) to full tube-chassis cars.

- **Real examples:** **RWYB and Street Eliminator at Santa Pod Raceway** (UK),
  quarter/eighth-mile events at **Melbourne Raceway** and **Crail Raceway**
  (both in the game as drag strips), NHRA Sportsman classes (USA) —
  Super Street / Sportsman classes are literally road cars with safety kit,
  classed by ET.
- **Roster fit:** any car can make a RWYB pass; class racing maps to the
  roster's power spread, and the dedicated drag specials (HKS 180SX, HKS/Nissan
  R33 drag cars) run at the sharp end.
- **Game tracks:** Santa Pod Raceway (¼-mile), Crail Raceway (¼-mile),
  Melbourne Raceway (⅛-mile) — the game's only three drag strips, all real
  RWYB venues.

## 8. Autocross / autosolo / gymkhana and drift

Theme = low-speed precision (autocross/autosolo) or car control (drifting),
run on airfields and circuit outfields rather than the full lap.

- **Real examples:** **SCCCA Solo (autocross)** — the largest participation
  format in US motorsport, any road car in a class by model/prep;
  **BTRDA Autosolo** (UK) — timed low-speed tests on airfields; club
  **drift days / ProAm drift** (Teesside, Anglesey and Santa Pod all host
  regular drift events).
- **Roster fit:** any road car, unmodified for autocross/autosolo (classes
  separate stock from modified); drift favours the roster's RWD road cars.
- **Game tracks:** the airfield-style venues fit the theme: Bedford Autodrome,
  Blyton Park, Teesside Autodrome, plus circuit outfields at Anglesey Circuit,
  Santa Pod Raceway and Pembrey Circuit. Autocross courses themselves are
  temporary layouts, not the lap circuits in the data.

## Bottom line

With road cars allowed, club-level themes cover the entire roster — the
question stops being "which series could use these cars?" and becomes "what
does the driver want to do this weekend?":

- **Race it:** production club racing (Theme 1) or one-make (Theme 2) at any
  UK/US/AU club circuit in the game.
- **Share it:** amateur endurance (Theme 3), ChampCar/Britcar/24H style.
- **Time it:** track days, Time Attack, sprints (Theme 4) — also the natural
  home for the roster's specials and one-offs.
- **Period-piece it:** historic themes (Theme 5) gate by era, matching the
  roster's decade structure (including the lumped ’40s–’60s pool).
- **Go sideways / straight / slow:** rally-prepped (Theme 6), drag RWYB at
  Santa Pod/Crail/Melbourne (Theme 7), autocross/drift at the airfield venues
  (Theme 8).

Sources: formats and venues for ChampCar Endurance Series and Spec Miata
checked against Wikipedia; club series examples (SCCA, NASA, BARC, BRSCC,
CSCC, VSCC/HRDC, BTRDA) are long-running sanctioning-club formats — treat
specific annual calendars as illustrative rather than exhaustive. Roster
counts from `DEALER_VEHICLES`; track names from `src/tracks/tracks-data.js`.
Companion file: `real-race-series.md`.
