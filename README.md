# Locked In: Singapore

An open-world escape room game. Walk around Gardens by the Bay, Punggol, Ang Mo Kio Hub,
East Coast Park and Changi Airport, find the glowing token doors, and escape chains of rooms.
Play together with friends online through Supabase Realtime.

## Play

Open the GitHub Pages link for this repo. To play with friends, pick the same **World code**
on the start screen (for example `lau-family`), or send them an invite link from
**Online → Invite friends**. It looks like `https://<you>.github.io/Locked-in-Singapore/?world=lau-family`.

**Controls:** click the game, then move the mouse to look. WASD to walk, Shift to run, Space to jump, **E** to
interact, T to travel, N for the notebook, Enter to chat, Esc to free the mouse. Phones get a joystick and buttons.

## Missions

| Difficulty | Rooms | Time limit | Hints | First escape | Faster than expected | No hints |
|---|---|---|---|---|---|---|
| Easy | 1–2 | none | unlimited | +3 | +1 | +1 |
| Mid | 2–3 | none | 6 | +8 | +3 | +2 |
| Hard | 4–5 | 8 min per room | 4 (+20 s each) | +18 | +8 | +4 |
| Extreme | 10 | 75 min | 5 (+30 s each) | +45 | +15 (+15 more under 30 min) | +10 |

Wrong codes jam locks from Mid up and cost time from Hard up. Running out of time pays nothing.
Codes change on every run.

## Multiplayer setup (Supabase)

1. Create a free project at supabase.com.
2. In the dashboard, open **Project Settings → API** (or the **Connect** button) and copy the
   **Project URL** and the **anon public** key (or the **publishable** key).
3. Paste them into `config.js` in this repo and commit:

   ```js
   window.LOCKEDIN_CONFIG = {
     supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
     supabaseKey: 'YOUR-ANON-OR-PUBLISHABLE-KEY'
   };
   ```

These two values are meant to be public in a web page. **Never** put the `service_role` / secret key in it.
No database tables are needed: the game only uses Realtime Presence and Broadcast, and nothing is stored.
If you turned on "private channels only" under Realtime settings, turn it off.

Tokens, ranks and notebook pages are saved in each player's own browser.

## Hosting on GitHub Pages

**Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
The built `game.js` is committed, so no build step runs on GitHub.

## Developing

```sh
npm install
npm run build      # bundles src/ into game.js
npm start          # serves on http://localhost:8000
```

Source: `src/main.js` (game, UI, controls), `src/world.js` (the five places, NPCs),
`src/rooms.js` (procedural escape rooms and puzzles), `src/net.js` (Supabase multiplayer),
`src/audio.js` (music and sound effects), `src/tex.js` (procedural textures).
