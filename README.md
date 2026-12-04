# Skee-Ball Live 🎳

Fan-made live scoring for the **New Orleans Skee Ball Drinking League**, built by Nikki (The Ticklers).
Teams score on their phones, and every roll pops up on the bar TV within a second or two.

## The pages

| Page | What it's for |
|---|---|
| `index.html` | Home page with buttons to everything below. |
| `score/` | **Phone tracker.** Each team picks their team, confirms tonight's players, picks the opponent and types each game. Scores go to the TV as you type. At the end: Final → vibe check → **Email Jason**. |
| `tv/` | **TV board.** Live matches, 🔥 big-game shoutouts, top games of the night, Stars of the Night, a score ticker and confetti when a team goes final. Open `tv/?tv` for big-screen mode, then press **F11** for full screen. |
| `classic/` | The original tracker: both teams on one phone, works with no internet. |

## The files you'll edit most

| File | What's in it |
|---|---|
| `shared/config.js` | **Start here.** Season number, Jason's email, the team list (names, emojis, colors), the Firebase settings and the **TV shoutout wording**. |
| `shared/skeeball.css` | Colors, sizes and fonts for every page. |
| `score/score.js` | How the phone tracker works. |
| `tv/tv.js` | How the TV board works. |
| `shared/live.js` | The live connection (Firebase or test mode). You shouldn't need to touch it. |

## Changing the shoutouts

Open `shared/config.js` and scroll to **TV SHOUTOUTS**. Each level has a score (`at`), a big emoji line and a list of lines. One line is picked at random:

```js
{ at: 600, emoji: "🔥🔥🔥🔥", lines: [
  "*{name}* is ON FIRE with a *{score}*!",
  "Your new line here, {name}!"
]}
```

- `{name}`, `{score}` and `{team}` get filled in automatically.
- `*stars*` make words glow in the team's color.
- The lowest `at` is also where the little 🔥 appears in the score tables.
- **To preview:** open the TV page and press **5, 6, 7 or 8** on your keyboard to fire a fake 500 / 600 / 700 / 800 shoutout.

## Seeing it live while you work (VS Code)

1. Install the **Live Server** extension.
2. Right-click `index.html` → **Open with Live Server**.
3. Open the TV board in one tab and the score tracker in another. Every time you save a file, the pages refresh on their own.

Until Firebase is set up, the app runs in **🧪 test mode**: everything works, but scores only travel between tabs on your computer. Each tab can be a different team, so you can act out a whole match. The yellow test bar has a button to clear the test scores.

> Use Live Server rather than double-clicking the files. The tabs can't talk to each other when the page is opened straight from a folder.

## Going live on league night

1. **Firebase:** follow [FIREBASE-SETUP.md](FIREBASE-SETUP.md) (about 10 minutes, one time only).
2. **GitHub Pages** puts the app online for free. On GitHub: repo **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**. A minute later you get a link like `https://<your-username>.github.io/skeeball-app/`.
   - Free GitHub accounts can only use Pages on a **public** repo.
3. Share `…/score/` with the team captains (a QR code on the table works great) and open `…/tv/?tv` on the bar TV.

After that, every time you **Commit → Sync Changes** in VS Code, the live site updates within a minute or two.

## Good to know

- Anyone who opens the site can see what's in `config.js`, including the BCC email address. Leave `bcc: ""` if you don't want that.
- The Firebase `apiKey` is meant to be public. The database rules in FIREBASE-SETUP.md are what protect the data.
- There are no team PINs right now, so anyone with the score link could enter scores for any team. That's fine for a friendly league. Team logins can be added later with Firebase Authentication.
- Scores after midnight still count toward that Thursday (the "night" rolls over at 6 AM).

## Ideas for next season

- Team PINs / captain logins
- Jason approves results in-app (OFFICIAL badge)
- Season standings and player averages from past nights
- Playoff bracket view
