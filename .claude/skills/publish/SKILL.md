---
name: publish
description: Publish Daily Veggies – check and test the app, commit all changes and push to GitHub, which puts the new version live on GitHub Pages. Use when the user says "publish", "deploy", "release", "push it live", "put it online" or similar.
---

# Publish Daily Veggies

The person asking may not be a developer. Saying "publish" is their go-ahead to commit and push:
do not ask for confirmation along the way, and explain any problem in plain words without
jargon.

Pushing to `main` on GitHub starts `.github/workflows/deploy.yml`, which builds the app and puts
it live at https://bjornkvande.github.io/dailyveggies/ in about a minute.

## Steps

1. **Use the right Node.** The version is in `.nvmrc`. Run the commands below in a shell where
   `source ~/.nvm/nvm.sh && nvm use` has been run (if nvm is missing, check that `node -v` is
   20.19 or newer). Run `npm install` if `node_modules` is missing or `package.json` changed.

2. **Anything to publish?** Run `git status` and `git log origin/main..HEAD --oneline`. If there
   are no changes and nothing waiting to be pushed, say the app is already up to date and stop.
   If the branch is not `main`, ask before going on.

3. **Check and test.** Run, in order:
   - `npm run format`
   - `npm run check` (formatting, lint and unit tests)
   - `npm run test:e2e` (end-to-end tests on phone and desktop sizes; the first time on a
     machine, `npx playwright install chromium` is needed first)

   If something fails, stop: do not commit or push. Say what is wrong in plain words and offer to
   fix it. If the fix is clear and small, fix it, run the checks again and continue.

4. **Commit.** Look at `git diff` and `git status` to see what changed. **Absolutely no
   secrets may ever be committed or pushed**: no keys, tokens, passwords, `.env` files,
   certificates or private config. Stage with `git add -A`, then check what is staged before
   committing:
   - `git diff --cached --name-only`: every file must be one you expect from the changes made.
   - `git diff --cached`: read it, looking for anything that resembles a key, token, password
     or connection string (e.g. `AKIA…`, `ghp_…`, `sk-…`, `-----BEGIN … PRIVATE KEY`,
     `api_key = "…"`).

   If anything looks like a secret, or a file is staged that you can't account for: unstage it
   (`git restore --staged <file>`), do not commit or push, and say in plain words that a file
   that looked private was left out, and that Bjørn should look at it. Never print the secret
   itself.

   Then commit with a short message that says what changed for someone using the app ("Add
   pomegranate to the items", "Bigger names on the tiles"), followed by the attribution lines
   your instructions give for commits.

5. **Push.** Run `git pull --rebase` and then `git push`. If the pull brings a conflict, stop
   and explain; do not force-push.

6. **Tell them it's on its way.** Say the new version is live at
   https://bjornkvande.github.io/dailyveggies/ in about a minute, and that a phone with the app
   installed switches to it by itself a few seconds after the app is opened or brought back to
   the screen. Progress can be followed at https://github.com/bjornkvande/dailyveggies/actions.
