# Locked In: Singapore

An open-world escape room game. Walk around Gardens by the Bay, Punggol, Ang Mo Kio Hub,
East Coast Park and Changi Airport, find the doors marked by floating golden fish, and escape chains of rooms.
Create an account, design your character, and play together with friends online (Supabase).

## Play

Play at https://locked-in-singapore.topaziq-zyntext-qervyn.workers.dev/ . To play with friends, pick the same **World code**
on the start screen (for example `lau-family`), or send them an invite link from
**Online → Invite friends**. It looks like `https://locked-in-singapore.topaziq-zyntext-qervyn.workers.dev/?world=lau-family`.

**Controls:** click the game, then move the mouse to look. WASD to walk, Shift to run, Space to jump, **E** to
interact, T to travel, N for the notebook, **Tab** for the big map (or tap the mini map), **F** for friends,
Enter to chat, Esc to free the mouse. Phones get a joystick and buttons.

## Friends and parties

- **Add a friend:** tap **Friends** and type their in-game name, or tap **Add friend** next to them in the
  **Online** list. They get a notification and can **Accept** or **Decline**. Requests wait for them if
  they're offline. Your friends list shows who is online and where they are.
- **Party (up to 4):** tap **Invite to party** next to a friend (or anyone in the Online list). They get an
  invite to **Join** or **Decline**. Joining moves them into your world and zone.
- **Play together:** the party leader (★) opens a mission and taps **Enter with party**. Everyone gets the
  same rooms and codes. Opened locks, picked-up items, lucky coins and moved objects are shared, and you
  see each other in the room. Each player earns their own golden fish.

## Missions

| Difficulty | Rooms | Time limit | Hints | First escape | Faster than expected | No hints |
|---|---|---|---|---|---|---|
| Easy | 1–2 | none | unlimited | +3 | +1 | +1 |
| Mid | 2–3 | none | 6 | +8 | +3 | +2 |
| Hard | 4–5 | 8 min per room | 4 (+20 s each) | +18 | +8 | +4 |
| Extreme | 10 | 75 min | 5 (+30 s each) | +45 | +15 (+15 more under 30 min) | +10 |

Wrong codes jam locks from Mid up and cost time from Hard up. Running out of time pays nothing.
Codes change on every run.

## Accounts and multiplayer setup (Supabase)

Players create an account (email + password), then make a plush kitty character: an **in-game name** (IGN, unique,
3–16 letters/numbers/_) and a look (fur colour and pattern, fruit hood, eyes, eye colour, nose, mouth,
ears, collar, tail, blush and paw beans). Accounts made before the kitty update are asked once to
restyle their kitty; their name and progress are kept. Golden fish and mission progress are saved to the account, so they follow you to
any device. Passwords must be 8+ characters with a letter, a number and a special character.
Guests can still play solo without an account.

One-time setup in the Supabase dashboard:

1. **Keys:** Project Settings → API. Put the **Project URL** and the **anon public** (or **publishable**) key
   into `config.js`. Both are meant to be public. **Never** put the `service_role` / secret key there.
2. **Database:** SQL Editor → New query → paste everything from [`supabase/setup.sql`](supabase/setup.sql) → Run.
   This makes the `profiles` and `friendships` tables with row-level security (players can only change
   their own profile, and only see their own friend requests). If you set up the game before friends were
   added, run just [`supabase/friends.sql`](supabase/friends.sql).
3. **Password rule on the server too:** Authentication → Sign In / Providers → Email:
   minimum password length **8**, password requirements **letters, digits and symbols**.
4. **Links in emails:** Authentication → URL Configuration: set **Site URL** to your game link
   (`https://locked-in-singapore.topaziq-zyntext-qervyn.workers.dev/`) and add the same link, plus the link followed by `**`, under **Redirect URLs**.
5. **Email confirmation:** Supabase's built-in email sender only sends a few emails per hour. For a small group
   of friends you can turn off **Confirm email** (Authentication → Sign In / Providers → Email), or set up
   your own SMTP under Authentication → Emails so confirmation and password-reset emails always arrive.

Multiplayer uses Realtime Presence and Broadcast on a channel per **World code**, plus a lobby channel for
friend and party notifications and a channel per party; nothing about movement or chat is stored. If you turned on "private channels only" under Realtime settings, turn it off.

## Hosting on Cloudflare

Cloudflare Workers serves the files straight from this repo (`wrangler.jsonc`, with `.assetsignore` keeping
source and setup files out). Build command: empty. Deploy command: `npx wrangler deploy`. The built `game.js`
is committed, so no build step runs there. The old GitHub Pages address shows a "We've moved!" card that
takes players, and their saved progress, to the new site.

## Developing

```sh
npm install
npm run build      # bundles src/ into game.js
npm start          # serves on http://localhost:8000
```

Source: `src/main.js` (game, UI, controls), `src/world.js` (the five places, NPCs),
`src/rooms.js` (procedural escape rooms and puzzles), `src/net.js` (Supabase multiplayer), `src/supa.js` (accounts and profiles), `src/avatar.js` (character looks),
`src/audio.js` (music and sound effects), `src/tex.js` (procedural textures).

## Copyright

© 2026 ZYNTEX. All rights reserved. The game opens with the ZYNTEX studio intro (`zyntex-intro.mp4`).
