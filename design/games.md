# Games

A game is a project like any other, played. Nothing about it is stored in another way, so everything the studios make can be in one: meshes, sculpts, figures with bones, cloth, fire, water, layers of words and drawings, sounds, keyframes.

## Playing

- `game/session.ts` runs a project with an `Engine` of its own. The studio's own engine and its undo steps know nothing of it. What reaches the end of the timeline lasts for good, and music that does so begins anew.
- `game/play.ts` is one scene that is alive. It goes on in even steps, 60 a second. What scripts, rules and physics change lies beside the nodes and is gone when the game stops. The layer asks for it through `still()`, the one place where keyframes, numbers and physics already come together, so the renderer needs no second path.
- `physics/film.ts` is the same physics for films and games. Films are worked out ahead and can be scrubbed, games go forward only.
- Scenes are timelines. Going to a scene loads another one. Values, such as the score, stay.
- Words with `{score}` in a layer of text show the value of that name.

## Nodes

| Node | What it is |
|---|---|
| Physics Body, Joint, World | What falls and what holds it |
| Physics Character | What is steered: by the player in a game, by sliders or keyframes in a film |
| Follow Camera | Goes after a thing, behind it, through its eyes or beside it |
| Game | Rules, touch, mouse, sharpness, the shape of the picture |
| Rule | When this, then that |
| Game Script | GDScript, for a thing or for the scene |
| Motion, Player input, Game value (numbers) | Drive any slider of any node |

## Slow devices

The picture gets fewer dots before it gets fewer frames, and gets them back when there is time to spare (`Session.drawn`). Physics takes about 1 ms for 1,000 boxes.

## Saving a game

`vite.player.config.ts` builds `src/player` into `dist/assets/pro/player`: the page a saved game runs in, with only what a game needs, about 4 MB before packing. The Export panel packs those files, the project and the fonts it uses into a ZIP, with a manifest and a worker that keeps it for playing without a connection.
