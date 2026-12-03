# Daily Veggies

Static PWA in plain JavaScript + Vite, no backend, no UI framework. See README.md for the
layout, data sources and commands.

- Node: use the version in `.nvmrc` (the shell default may be older): `nvm use` or prefix PATH
  with `~/.nvm/versions/node/v26.*/bin`.
- Checks: `npm run check` (prettier, eslint, vitest); `npm run test:e2e` (Playwright, builds and
  previews under `/dailyveggies/`).
- Data: never hand-edit `data/produce.csv`; edit `scripts/items.mjs` and run `npm run data`.
  Every item id needs a recipe in `src/art.js` (check `/dev/art.html`).
- Recommendation values are copied from NNR2023 tables 12–15; keep `src/recommendations.js`
  in step with its tests.
- Prettier: printWidth 100, double quotes, semicolons.

## Working with Randi

Randi will mostly work on the app through conversation. She is not a developer, so:

- Talk in plain words, without jargon. Make the changes yourself, and explain what changed in
  terms of what she sees in the app.
- She can't start the dev server herself, so start it for her when she wants to see the app or
  a change: run `npm run dev` in the background (with the right Node, see above), and leave it
  running for the rest of the session. Check whether one is already running first.
- Then give her the link to click to open the app, e.g. http://localhost:5173/ (use the address
  Vite prints, since the port may differ). Changes show up there by themselves while it runs.
- To see the app as it looks on a phone in Chrome: press F12 (on a Mac: Cmd+Option+I) to open
  the developer tools, then click the icon for the responsive view (a phone and tablet, at the
  top left of the developer tools; Cmd+Shift+M / Ctrl+Shift+M) and pick a phone at the top.
- When she says "publish", use the publish skill.
