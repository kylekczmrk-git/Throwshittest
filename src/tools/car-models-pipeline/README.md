# Car-model generation pipeline (GitHub Actions)

Batch-generates Race Test 3 loft model specs for the whole roster, renders
preview contact sheets for visual review, and opens a pull request with the
results. Merging a PR accepts a batch; accepted files are then synced into
the Perchance generator's `src/car-models/`.

This folder (`src/tools/car-models-pipeline/` in the Perchance workspace) is
the **root of the GitHub repo** — push its contents as the repo root.

## Layout

```
generator/generate.mjs   Node CLI: roster entry -> models/auto<ref>.js (+ _kinds.json)
generator/preview.mjs    Headless-Chrome contact sheets (front 3/4, 12 per sheet)
generator/package.json
workflows/generate-models.yml   -> becomes .github/workflows/generate-models.yml
gitignore.txt                   -> becomes .gitignore
data/car-physics-data.js        Roster snapshot (name + length/width/height per ref)
models/                         Generated specs (created by the generator)
previews/                       Generated contact sheets (created by the preview run)
```

## One-time GitHub setup

1. Create a new GitHub repo (public = free unlimited Actions minutes).
2. Upload this folder's contents as the repo root, with two renames:
   - `workflows/generate-models.yml` → `.github/workflows/generate-models.yml`
   - `gitignore.txt` → `.gitignore`
   (Easy with the `gh` CLI from this folder: `gh repo create <name> --public --source=. --push`,
   after moving those two paths into place; or just drag-and-drop in the web UI.)
3. Refresh `data/car-physics-data.js` from the Perchance generator's
   `src/car-physics-data.js` whenever the roster changes (it is a snapshot copy).
4. Under **Settings → Actions → General**, allow the workflow; the workflow
   itself requests `contents: write` + `pull-requests: write`, which is all
   the built-in `GITHUB_TOKEN` needs to commit and open PRs. No secrets required.

## Running

- **Manual:** Actions tab → *Generate car models* → *Run workflow*. Inputs:
  - `limit` — max cars this run (blank = all; good for first test: `20`)
  - `styles` — e.g. `van,suv` (blank = all)
  - `refs` — e.g. `1001,1002` (blank = all)
- **Scheduled:** weekly (Mon 04:00 UTC) full-roster regeneration.
- Each run: generates → renders previews (best effort, first 48 cars) →
  uploads previews as a run artifact → opens a PR
  (`generated/car-models-<run id>`) with `models/auto<ref>.js`,
  `models/_kinds.json`, and `previews/sheet-*.png`.
- Review the contact sheets in the PR (or the run artifact), fix anything
  odd listed under *Tuning* below, then merge.

Local equivalent (needs Node 20+):
`node generator/generate.mjs --limit 20` then, optionally,
`cd generator && npm install --no-save puppeteer@22 && node preview.mjs`.

## Syncing accepted models into Perchance

Short term (small batches): copy the merged `models/auto<ref>.js` files into
the generator's `src/car-models/`, add a
`<script src="src/car-models/auto<ref>.js?v=1"></script>` tag per file next to
the existing three, and merge `_kinds.json` entries into `R3_MODEL_KINDS` in
`index.html`. (In this Perchance chat, the agent can pull the merged files
straight from GitHub raw URLs and do the wiring.)

At full-roster scale, thousands of script tags is the wrong shape: switch the
sync step to **bundling** — concatenate generated specs into chunk files
(e.g. `src/car-models/bundle-001.js` … 100 cars each) loaded by a handful of
script tags, with one generated `R3_MODEL_KINDS` merge. The generator already
emits self-registering files, so bundling is just concatenation in ref order.

## How generation works

- **Classify** body style from the car name (keyword rules) with dimension
  ratio fallbacks: `race, pickup, van, roadster, suv, hatch, coupe, sedan`.
- **Spec**: parametric station templates per style scaled to the car's real
  L/W/H; generic `detail(H)` (lamps, grille, plate, exhausts, mirrors,
  handles, rear wing/spoiler/bed walls per style). Wheelbase is **estimated**
  per style (`wbFrac × L`) — it is not in the roster data.
- Hand-modelled cars are skipped: NSX (2395, 239501), FTO (1093),
  BMW 120i (1928), R92CP (2060), Serena (2918). Override with `--include-hand`.

## Tuning

Everything adjustable lives in `generator/generate.mjs` in the marked CORE
section: `R3_AUTO_STYLES` (templates, wheelbase fractions, belt lines) and
`r3AutoClassify` (keyword lists + ratio thresholds). Typical workflow: batch
regenerate one style → inspect contact sheets → adjust template → regenerate.

## Caveats

- Previews render with headless Chrome/WebGL (SwiftShader). If that step
  fails in Actions it is skipped (`continue-on-error`) — generation and the
  PR still happen; check the run log.
- Generated cars are stylised approximations from dimensions + name only.
  Cars whose generated look is wrong for the name can be overridden later by
  hand-editing their synced file (and bumping its `?v=`), or by adding the
  ref to the skip list and hand-modelling it like the current five.
- Actions cannot write to Perchance: the GitHub repo and the generator are
  separate stores, joined only by the sync step above.

## iPhone-only setup (no computer)

GitHub's iPhone uploader can't preserve folders, so upload one zip and let
Actions extract it:

1. Download `car-models-pipeline.zip` (attached in the Perchance chat) to
   Files. **Keep it zipped.**
2. On github.com (Safari): create an **empty public** repo — untick README,
   .gitignore and license.
3. *Add file → Create new file*, name it `.github/workflows/extract-zip.yml`
   (typing the path creates the folders), paste in the contents of
   `extract-zip.yml` from this repo's source zip (in the unzipped folder at
   `.github/workflows/extract-zip.yml`, or the copy in the chat), then
   **Commit changes**. This one small workflow does the extracting for you.
4. Back at the repo root: *Add file → Upload files*, pick
   `car-models-pipeline.zip` from Files (Downloads), **Commit changes**.
5. Open the **Actions** tab and wait for the "Extract uploaded zip" run
   (it starts automatically on upload; or tap it and *Run workflow*).
   Refresh the repo: the zip has extracted into `generator/`, `data/`,
   `.github/workflows/` etc. and the zip itself is deleted.
6. Actions tab → *Generate car models* → *Run workflow* with limit `20` for
   a first test. Review the PR's preview images, then merge.
