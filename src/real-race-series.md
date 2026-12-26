# Real race series that could use our car roster

Research note (2026-12-22). Two filters applied, per request:

1. **Cars** — the series classes must match cars already in our 2,285-car roster
   (mostly its 246 race-category cars; road-car base models noted qualitatively).
2. **Tracks** — the series' real venues must exist in the game's 165 tracks
   (`src/tracks/tracks-data.js`), by their in-game names below.

F1 is excluded at the owner's request (the roster only has 2 F1 cars anyway:
Ferrari F10 '10 and F2007 '07). Motorcycle series (MotoGP, World Superbike) are
excluded because the roster is cars — even though MotoGP's 2025 calendar happens
to be 22/22 in-game venues. Calendars checked are the **2025** seasons
(Wikipedia). Roster class counts are a manual classification of the 246
race-category cars by name; treat them as approximate (eras overlap, and ~15
cars are fictional "LM" specials with no real counterpart).

## Roster class inventory (race-category cars, approx.)

| Class in roster | Approx. count | Examples |
|---|---|---|
| JGTC / Super GT (GT500 + GT300 ancestors) | ~55 | Honda NSX GT500 '08 cars, Nissan GT-R GT500 '08, Toyota Supra GT500 '05, Lexus SC430 GT500 '08, Subaru Cusco Impreza GT300, ASL ARTA Garaiya '03 |
| Factory GT racers (GT1 / GT2 / GTE / early GT3) | ~45 | Dodge Viper GTS-R cars, Corvette C5-R/C6.R, Ford GT LM '04, McLaren F1 GTR '97, Mercedes CLK-GTR/LM, Nissan R390 GT1, Audi R8 LMS '09, BMW M3 GTR '01 |
| Sports prototypes (1960s sports cars, Group C, LMP900/1) | ~30 | Audi R8/R10/R15, Peugeot 905/908, Toyota GT-ONE/TS020, Mazda 787B, Mercedes Sauber C9, Bentley Speed 8, BMW V12 LMR |
| Touring cars (supertouring + DTM) | ~30 | Audi A4 DTM '04, Alfa 155 V6 TI '93, Ford Mondeo '98, Vauxhall Vectra '98, BMW 320i WTCC '05, Opel Calibra DTM '95 |
| Rally (Group B → WRC era) | ~33 | Lancia 037/Delta S4, Audi-less Ford Escort RS200, Toyota Corolla WRC '98, Citroen Xsara/C4 WRC, Mitsubishi Lancer Evo rally cars, Suzuki Escudo Pikes Peak |
| NASCAR (2010 Cup "COT" cars) | 5 | Toyota Camry, Chevrolet Impala (x2), Dodge Charger, Ford Fusion '10 |
| Australian Supercar | 1–2 | Tickford Falcon XR8 Race Car '00 |
| Drag specials | 3 | HKS 180SX / R33 GT-R, Nissan R33 Drag GT-R |
| Fictional LM specials (no real series) | ~15 | Mazda RX-7/RX-8 LM, Pagani Zonda LM, Subaru Impreza LM, Nissan Skyline GT-R LM '01 |
| One-make/cup and other singletons | remainder | VW Lupo Cup cars, Renault Megane Trophy, Lotus Exige Cup 260, Ferrari F10/F2007 (F1) |

## Series that fit both cars and tracks

### 1. Super GT (Japan) — best single-series match
- **Cars:** the roster's biggest race class is JGTC/Super GT machinery (~55 cars:
  NSX, GT-R, Supra, SC430, Impreza GT300, Garaiya). Current GT500 cars are
  silhouette racers (GR Supra / Z / NSX designs), but the roster set could run
  as a GT500/GT300-style field directly.
- **Tracks (2025, 8 rounds / 7 venues — all in game):** Okayama International
  Circuit, Fuji Speedway (×2), Sepang International Circuit, Sportsland SUGO,
  Autopolis International Racing Course, Twin Ring Motegi, Suzuka International
  Racing Course.

### 2. FIA World Endurance Championship (WEC)
- **Cars:** ~30 roster prototypes (Group C through LMP1) plus the factory GT
  racers as the LMGT3-side pool. Caveat: current Hypercar machinery itself
  (499P, GR010, 963, 9X8…) is mostly *not* in the roster — a WEC-style series
  here would run the roster's LMP1/GT1-era flagships as its top class.
- **Tracks (2025, 8 rounds — all in game):** Lusail International Circuit,
  Autodromo Enzo e Dino Ferrari (Imola), Circuit de Spa-Francorchamps,
  Circuit de la Sarthe, Autódromo José Carlos Pace, Circuit of The Americas,
  Fuji Speedway, Bahrain International Circuit.

### 3. IMSA SportsCar Championship (WeatherTech)
- **Cars:** prototypes (~30, as GTP/LMP2-style top classes) + factory GT racers
  (~45, Corvettes/Vipers/Ford GT as GTD Pro/Am-style GT3 pool).
- **Tracks (2025, 11 events — all in game, layouts match):** Daytona
  International Speedway (Road Course), Sebring International Raceway,
  Long Beach Street Circuit, WeatherTech Raceway Laguna Seca, Detroit Street
  Circuit, Watkins Glen International, Canadian Tire Motorsport Park (Mosport),
  Road America, VIRginia International Raceway, Indianapolis Motor Speedway
  (Road Course), Michelin Raceway Road Atlanta.

### 4. European Le Mans Series (ELMS)
- **Cars:** same prototype + GT pools as WEC (LMP2/LMP3/LMGT3 structure maps
  onto roster prototypes and GT racers).
- **Tracks (2025, 6 rounds — all in game):** Circuit de Barcelona-Catalunya,
  Circuit Paul Ricard, Autodromo Enzo e Dino Ferrari (Imola),
  Circuit de Spa-Francorchamps, Silverstone Circuit, Algarve International
  Circuit.

### 5. GT World Challenge Europe (Endurance Cup + Sprint Cup)
- **Cars:** factory GT racers (~45: Viper GTS-R, Corvette C5-R/C6.R, Audi R8
  LMS, Ford GT LM…) are direct ancestors of today's GT3 cars; the roster's
  road supercars (911, Huracán, AMG GT, R8…) are the base models GT3 cars are
  built from.
- **Tracks (2025 — all in game):** Endurance Cup (5): Circuit Paul Ricard,
  Autodromo Nazionale Monza, Nürburgring Grand-Prix-Strecke,
  Circuit de Spa-Francorchamps, Circuit de Barcelona-Catalunya.
  Sprint Cup (5): Brands Hatch, Circuit Zandvoort, Nürburgring
  Grand-Prix-Strecke, Misano World Circuit, Circuit Ricardo Tormo (Valencia).
  The Intercontinental GT Challenge likewise only visits in-game venues
  (Bathurst, Laguna Seca, Spa, Nürburgring, Indianapolis).

### 6. DTM
- **Cars:** roster has literal DTM cars (Audi A4 DTM '04, Mercedes C-Class
  DTM '05 / CLK DTM '00, Opel Calibra V6 DTM '95, Abt Audi TT-R '02) and,
  since DTM adopted GT3 rules in 2021, shares the GT3 pool above.
- **Tracks (2025, 8 rounds — 7 of 8 in game):** Motorsport Arena Oschersleben,
  EuroSpeedway Lausitz, Circuit Zandvoort, Nürburgring Grand-Prix-Strecke,
  Sachsenring, Red Bull Ring, Hockenheimring — missing only the Norisring
  street circuit (Nuremberg), which is not in the game.

### 7. Nürburgring Langstrecken-Serie (NLS, formerly VLN)
- **Cars:** the most permissive fit of all — NLS runs dozens of classes
  (GT3/SP9, TCR, touring/cup classes…) on the same circuit, so effectively the
  whole 246-car race roster could find a class.
- **Tracks:** the Nürburgring Nordschleife and the Nürburgring
  Grand-Prix-Strecke — the only series that uses both, and both are in the game.
  Every round is at the Nürburgring.

### 8. British Touring Car Championship (BTCC)
- **Cars:** ~30 roster supertourers are literally designer-period BTCC cars
  (Ford Mondeo, Vauxhall Vectra/Astra, Renault Laguna, Honda Accord, BMW 320i,
  Alfa 155, Peugeot 406…). Today's BTCC runs NGTC cars (not in roster), but a
  BTCC-style series fits the roster touring class almost 1:1.
- **Tracks (2025 — all in game):** Donington Park, Brands Hatch (×2 visits),
  Snetterton Circuit, Thruxton Circuit, Oulton Park, Croft Circuit,
  Knockhill Racing Circuit, Silverstone Circuit. (BTCC dropped its Zolder,
  Belgium round after 2024; Zolder is in the game regardless.)

### 9. British GT Championship
- **Cars:** GT3/GT4 classes map to the roster GT pool (~45 factory GT racers)
  and road-car bases.
- **Tracks (2025 venues — all in game):** Silverstone Circuit, Brands Hatch,
  Oulton Park, Donington Park, Snetterton Circuit.

### 10. Australian Supercars Championship — tracks yes, cars barely
- **Cars:** only 1–2 roster cars (Tickford Falcon XR8 Race Car '00, plus the
  Falcon XR8 road car). A Supercars-format series would need its silhouette
  field built from road cars.
- **Tracks (2025 — all visited venues in game):** Sydney Motorsport Park,
  Albert Park Circuit, The Bend Motorsport Park, Hidden Valley Raceway,
  Townsville Street Circuit, Queensland Raceway, Sandown Raceway,
  Mount Panorama Circuit, Surfers Paradise Street Circuit,
  Adelaide Street Circuit. (Winton was not visited in 2025 and is not in the
  game.)

### 11. NASCAR Cup Series — cars yes, tracks mostly no
- **Cars:** exactly 5 — the 2010 Cup cars (Camry, Impala ×2, Charger, Fusion).
  Nothing from the current Gen7 era.
- **Tracks:** only 3 current Cup road layouts exist in the game — Sonoma
  Raceway, Watkins Glen International, Charlotte Motor Speedway (Roval).
  Daytona and Indianapolis are in the game as road courses (NASCAR races their
  ovals), Las Vegas is the Strip street circuit (NASCAR uses the oval), and the
  rest of the Cup schedule is ovals not in the game.

### 12. FIA World Rally Championship (WRC) — cars yes, tracks no
- **Cars:** a near-perfect fit — ~33 roster rally cars spanning Group B
  (037, Delta S4, RS200) to WRC era (Corolla WRC, Xsara/C4, Focus, Impreza,
  Lancer Evo, SX4 WRC), plus Escudo Pikes Peak hillclimb specials.
- **Tracks:** WRC rounds are closed-road/time stages (Monte Carlo, Finland,
  Kenya Safari…), not permanent circuits, so essentially none of the game's
  165 circuits are WRC venues. A rally mode would need stages, not circuits.
  (World Rallycross is similar but tiny: its one permanent game venue is
  Lydden Hill Race Circuit, and the roster has no purpose-built rallycross
  cars by name.)

## Tracks fit, but no matching roster cars (excluded by the car filter)

| Series | Game tracks | Why excluded |
|---|---|---|
| IndyCar Series | 11 of 14 events in game (St. Petersburg, Long Beach, Barber, Indianapolis, Detroit, Portland, Road America, Mid-Ohio, Toronto, Laguna Seca…); missing Thermal Club, Iowa, Nashville | 0 IndyCars in roster |
| Stock Car Pro Series (Brazil) | 9 Brazilian circuits in game are its classic venues (Interlagos, Goiânia, Curitiba, Cascavel, Londrina, Santa Cruz do Sul, Tarumã, Velopark, Brasília) | 0 Stock Car Brasil cars in roster |
| Formula E | A few street venues only | 0 electric formula cars in roster |
| MotoGP / World Superbike | MotoGP 2025 is 22/22 in-game venues | Motorcycles — roster is cars |
| F1 | (excluded per request; also only 2 roster cars) | — |

## Bottom line

If the game ever formalises "series" modes, the natural fits are:

1. **Super GT** — biggest ready-made field (~55 cars) and every 2025 venue in game.
2. **Touring cars (BTCC-style)** — ~30 literal period cars and every UK venue in game.
3. **GT3 endurance/sprint (GTWC-style, incl. IMSA/DTM-shared pool)** — ~45 factory
   GT racers and near-total venue overlap across three series.
4. **Prototypes (WEC/IMSA/ELMS-style)** — ~30 LMP/Group C flagships and 100%
   venue overlap in all three series.
5. **NLS at the Nürburgring** — the one series where almost the entire race
   roster could legitimately share a track.

Sources: 2025 season pages on Wikipedia for Super GT, WEC, IMSA, ELMS,
GT World Challenge Europe (Endurance/Sprint), DTM, BTCC, British GT and
Australian Supercars; roster counts from `DEALER_VEHICLES` race-category cars;
track names from `src/tracks/tracks-data.js`.
