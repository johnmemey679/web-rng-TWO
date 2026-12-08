# Web Rng

copy the UI from first photo. i want sols rng like game but the game walking shit is gone. its just a white screen and then u get a aura. the screen changes like maybe little water bubbles for rare aura or etc. u can collect luck potions or speed potions that falls out of the screen rarely. u can make gears for luck / roll speed with auras u get and a inv to keep your auras (starting space is 8, but u can get more by getting coins which u get by rolling)

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://web-rng.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/844fd671-8b4d-401e-8a39-a16615a6c741).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Admin panel

Open **Settings → Admin panel**, enter the admin code and press **Unlock**. (You can also just type the code anywhere on the game screen and press Enter.)

- The code is checked on the server, never in the page bundle.
- Default code: `auraadmin`. Set an `ADMIN_CODE` environment variable to change it.
- Admin actions (luck, roll speed, weather, potion storms, gifts, announcements) are stored on the server and every open game picks them up within a few seconds.
- Auras, coins, gears and potions are saved in the browser's local storage, so each player keeps their own progress.

## Development

```sh
npm i
npm run dev      # http://localhost:3000
npm run build    # Node server output in .output/
npm start        # not defined — run: node .output/server/index.mjs
npm test
```

The production image is built from the `Dockerfile` (Node 26 Alpine, nitro `node-server` output on port 3000).

## Shared state

The game used to rely on a hosted Supabase project for the live admin events. That backend is no longer required: `src/game/store.server.ts` holds the shared state in process memory, `src/game/state.functions.ts` exposes it, and `src/game/useServerState.ts` polls it. Restarting the server clears boosts, weather, gifts and announcements.

## Original brief

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
