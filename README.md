# Daily Veggies

A small, installable web app (PWA) for learning about vegetables, fruit, berries and nuts, and
for a very simple daily tracking of what you eat. No backend: everything is stored in the browser
(`localStorage`) and the app works offline once it has been opened. The look follows
[lalingu.app](https://lalingu.app): one card at a time, a couple of pills and round buttons.

- **Your grid** – the screen you see every day: nine items you usually eat (3 × 3), as
  illustrations with names. Tick the circle in a tile's top left corner when you have eaten it
  (tick again to undo). The thin line under the grid counts today against your goal, the one at
  the bottom the days at goal this week. Press and hold a tile to edit the grid: a red minus
  removes an item and **+ Add** opens a list with suggestions that fill your gaps first (green
  plus to add, red minus to remove). **Done** ends editing. A new grid starts with everyday staples common where
  you live.
- **Cards** – tap a tile and it grows into a card: the illustration, the name (also in
  Norwegian) and what it is rich in. Scroll down for the nutrients per 100 g and how much of
  your daily need a serving gives. Swipe or use ‹ › for the next card. The card has the same
  tick as the tile, and a link to add it to or remove it from your grid.
- **No amounts** – a serving is "one apple", "some leek", "some walnuts". Behind each is a rough
  number of grams, used only to sum up nutrients.
- **Round buttons**: search (English or Norwegian names), the overview and the profile.
- **Overview** – the last seven days, _Eat more of_ (the vitamins and minerals you are lowest in,
  with the items richest in them) and a sortable table of all items.
- **Profile** – sex, age, weight, height, where you live, time of year and the language of item
  names. Default: male, 40 years, 80 kg, 180 cm, Scandinavia.

## Data

`data/produce.csv` is the list of 123 items with energy, fibre, protein, carbohydrate, sugars,
fat, 8 vitamins and 7 minerals per 100 g, plus type, regions, season, typical portion and
whether the item counts towards "5 a day".

- Nutrient values come from [Matvaretabellen](https://www.matvaretabellen.no/) (the Norwegian
  Food Composition Table, Norwegian Food Safety Authority), raw/edible part. Empty cells mean
  Matvaretabellen has no analysis for that nutrient. Vitamin K is not in Matvaretabellen and is
  left out. The values may be reused with a clear source reference, which Mattilsynet asks to be
  given as: **Matvaretabellen 2026, Mattilsynet, www.matvaretabellen.no** (see their
  [copyright page](https://mattilsynet.no/mat-og-drikke/matvaretabellen/opphavsrett)). The app
  shows it on the overview page. A few values are Norwegian analyses that differ from other
  tables (broccoli has much less vitamin C than in USDA's table, for instance).
- Regions, seasons, portions and Norwegian names are hand-written in `scripts/items.mjs`.
- To add an item or change one, edit `scripts/items.mjs` and run `npm run data` (it downloads
  Matvaretabellen once into `scripts/.cache/`; `npm run data -- --fresh` downloads again). Then
  add an illustration recipe for its id in `src/art.js`.
- Item names are in `name_xx` columns. Adding a column, e.g. `name_sv`, adds a language to the
  name picker in the profile.

## Recommendations

Targets follow the **Nordic Nutrition Recommendations 2023** (NNR2023), the basis for the
Norwegian dietary advice (Helsedirektoratet):

- Vitamins and minerals: recommended or adequate intakes from NNR2023 tables 12–15, by sex and age
  (adults, 18+). Thiamin and niacin are per MJ, fibre is at least 3 g/MJ.
- Energy need: the Henry (2005) equations with physical activity level 1.6, as in NNR2023.
- Vegetables, fruit and berries: NNR2023 says 500–800 g a day, at least half vegetables; nuts
  20–30 g. The app places your targets in those ranges by your energy need (the NNR reference
  woman, 9 MJ, gets 500 g and 20 g). The default profile gets 650 g and 25 g. The goal you see is a
  count: "5 om dagen", the Norwegian advice, or 6 a day when your energy need is big.
- Potatoes, cassava and yam don't count towards the goal, as in the Norwegian "5 om dagen".
- The vitamin and mineral figures only count what you eat from this list, so 100% is not
  expected for nutrients that mostly come from other food (calcium, selenium, …).

## Development

Requires Node 20.19+ (see `.nvmrc`).

```sh
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests on a phone and a desktop viewport (Playwright)
                     # first time: npx playwright install chromium
npm run lint
npm run check        # prettier, eslint and unit tests
npm run build        # production build in dist/
npm run preview      # serve the build at http://localhost:4173/dailyveggies/
```

Plain JavaScript and HTML, built with [Vite](https://vite.dev/) and
[vite-plugin-pwa](https://vite-pwa-org.netlify.app/) for the service worker and manifest. No UI
framework; the illustrations are generated SVG (`src/art.js`), all animation is CSS.

```
data/produce.csv        the item table (generated, but committed)
scripts/items.mjs       the hand-written item list
scripts/build-data.mjs  builds the CSV from Matvaretabellen
src/main.js             the app: views, events, flash card
src/data.js             parses the CSV; nutrient and region lists
src/recommendations.js  daily targets from a profile (NNR2023)
src/progress.js         sums up days and weeks
src/suggest.js          picks for the day, what to eat more of
src/season.js           seasons and regions
src/storage.js          localStorage
src/art.js              SVG illustrations
src/styles.css          styles, light and dark
e2e/                    Playwright tests
```

## Publishing

With [Claude Code](https://claude.com/claude-code) in this folder, just say **"publish"**: it runs
the checks and all the tests, commits, and pushes, and the new version is live a minute later
(see `.claude/skills/publish/SKILL.md`).

## Deploying

The app is a static site. For GitHub Pages, the build uses the base path `/dailyveggies/`
(override with `BASE=/ npm run build` for a host that serves it from the root, like Netlify or
Cloudflare Pages).

`.github/workflows/deploy.yml` lints, runs the unit tests, builds and publishes to GitHub Pages
on every push to `main`. It leaves out the end-to-end tests to keep a deploy short: run
`npm run test:e2e` before pushing. Enable it once in the repository: _Settings → Pages → Source: GitHub Actions_. The app
is then at `https://<user>.github.io/dailyveggies/`, and can be installed from the browser menu
("Add to Home Screen" / "Install app").
