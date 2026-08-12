# 🐣 My Little Pet

A cozy **desktop-pet** browser game. Adopt a little companion that *lives* in
its own illustrated room — feed it, play with it, pet it, dress it up, and
decorate its room while it wanders, naps, hums, and chases bugs on its own. The
room reacts to the real time of day and to ambient weather, and your pet keeps a
little diary of its life.

Built with **React + TypeScript + Vite** and **no image assets** — the pets, the
room, and the weather are all rendered with CSS and inline SVG, so the whole game
is fully self-contained. Progress saves to your browser (localStorage).

![style: hand-painted illustrated indie game](https://img.shields.io/badge/style-cozy%20illustrated-e7b4ad)

## Play

```bash
npm install
npm run dev      # → http://localhost:5173
```

Build a static site with `npm run build` (output in `dist/`). Or bundle the
whole game into **one self-contained HTML file** with `npm run build:single`
(output in `dist-single/index.html`) — just open it in any browser, no server
needed.

## The pets

Pick one of five friends, each with its own look **and** personality:

| Pet | Personality |
| --- | --- |
| 🐱 Cat | **Sleepy** — always looking for a nap |
| 🐹 Hamster | **Chaotic** — "borrows" things and knocks stuff over |
| 🐰 Bunny | **Shy** — hides when you first arrive, warms up with care |
| 🐶 Puppy | **Energetic** — wants to play constantly |
| 🐥 Chick | **Lazy** — does absolutely nothing 90% of the day |

## What it does

- **Living needs** — happiness, fullness and energy drift over real time (with a
  forgiving offline cap) and recover as you care for your pet.
- **Feed / Play / Pet / Sleep** — a quick tap game earns coins & happiness;
  petting rains little hearts; napping restores energy.
- **Alive when idle** — the pet walks, naps, hums, cleans, chases a bug and
  looks out the window, weighted by its personality.
- **Real time & weather** — morning/afternoon/evening/night change the light and
  the pet's mood; ambient weather (sun, clouds, rain, storm, snow, starry night)
  shows through the window and changes behaviour — it sits by the window in the
  rain and hides under the bed in a storm.
- **Shop, Dress, Decorate** — buy food, toys, outfits and furniture with coins;
  dress the pet up; repaint the walls/floor and place decorations that appear in
  the room. More items unlock as your pet levels up.
- **Pet Memories** — an auto-written diary that fills up as you play.
- **Come back to little moments** — a "You're back!!" greeting after time away,
  and the occasional surprise package.
- Synthesized cozy audio (WebAudio, no files), a reduced-motion setting, and
  autosave.

## Structure

```
src/
├── main.tsx        renders the game
└── pet/
    ├── store.ts        Zustand + localStorage: needs, decay, economy, diary
    ├── data.ts         species/personalities, shop, room themes, diary lines
    ├── audio.ts        synthesized WebAudio blips (no files)
    ├── types.ts        domain types
    ├── PetApp.tsx      HUD, action bar, tick loop, gifts, welcome-back
    ├── store.test.ts   unit tests for the game logic
    ├── pet.css         cozy design system
    └── components/      PetSprite, Room, WindowView, Panels, PlayGame, Onboarding
```

Game logic lives in `store.ts` / `data.ts`, separate from the presentational
components, and is unit-tested:

```bash
npm test
```

## License

MIT — do whatever you like. Made with 💗.
