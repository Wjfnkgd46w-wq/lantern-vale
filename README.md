# Lantern Vale

![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Wjfnkgd46w-wq/lantern-vale/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Wjfnkgd46w-wq/lantern-vale/reward.svg)

A small, complete open world in the browser, entered in the make.fun bounty
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

The Vale Lighthouse has gone dark. You are its keeper: cross the vale from
Emberbrook Village — on foot, on horseback from the village stable, or by
boat from Lantern Harbour — gather the three scattered embers at the Old
Windmill, the Grandmother Tree and the harbour, and carry them up the road,
over the Stone Bridge, to relight the lamp.

The vale is lived in: market stalls and a well in Emberbrook, wheat fields
and a scarecrow under the windmill, a fisher and a fish-drying rack at the
harbour, a vigil camp at the Sunstone Circle, and seven villagers who walk
their rounds and talk when you come close. A smaller task runs beside the
main one — five vale lanterns stand dark along the roads, and lighting
them all is the traveller's courtesy.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step and no
network requests: everything is the static files under `game/`.

- **WASD / arrow keys** — move
- **Shift** — run
- **E** — gather an ember, light a vale lantern, mount or dismount the horse, board or leave the boat, relight the lamp
- **M** — open the map of the vale (it matches the world, road and all)

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.
- `game/` — the game itself: `index.html` plus ES modules under `src/`
  (`config.js` constants, `world.js` the vale's data, `input.js` the
  keyboard, `render.js` all drawing, `main.js` the loop and the task).
- `screenshots/` — four screenshots of the game running, staged with the
  queries in `shots.json`.
- `serve.ts` — a tiny local static server for play-testing.

## License

MIT — see `LICENSE`.
