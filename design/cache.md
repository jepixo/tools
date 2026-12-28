# Playback cache
What was worked out once is kept until something it depends on changes. Then only that part is made again, from the moment of the change on.

## Where it sits
A folder of its own, `src/tools/video/keep/`, that knows nothing about fire, water, cloth or 3D:
- `wires.ts`: which simulation depends on what, found from the wires.
- `clock.ts`: what a simulation was made of at each picture of the film, and up to which picture that still holds.
- `shelf.ts`: the one budget for everything that is kept, and what goes first.
- `pictures.ts`: finished pictures, packed.
- `states.ts`: a simulation as it stood, to go on from.

`Runs` (water, cloth, 3D) and `Fires` ask it before they step or draw, and hand over what they made. Exports never ask it and never fill it. A project without simulations never loads it.

## Two things are kept
1. **The simulation as it stood**, every now and then: all its textures, exactly, so that going on from it gives the same as a run from the start. A jump back starts at the nearest one. Cloth has its own already: `Reel` keeps every second step, small enough for a whole film. It joins the shared budget and otherwise stays as it is.
2. **Finished pictures** of a node, as the player showed them. Playing again then costs neither a step nor a drawing. This is also what a 3D scene without any simulation gains from.

## What a picture depends on
Three words for each picture of the film, each a hash:
- **run**: everything above the simulation in the graph, with the values that its nodes have at that moment. Keys, wiggles and drives are read out at the moment, so a key that is moved at second 3 changes nothing before the one next to it.
- **look**: everything above the picture that is not above the simulation: colours, lamps, camera, look, size.
- **stuff**: pictures and films that go in, by what they are and which moment of them.

A state at picture n holds as long as the words `run` of all pictures up to n are the same. The first one that differs is where it is made again from. A picture holds if its state holds and its own `look` and `stuff` are the same. So a change of look keeps every state and only draws again.

Two words are compared only after an edit, and only for pictures that are kept.

## Who depends on whom
From the wires: `a` depends on `b` if `b` can be reached from an input of `a`. A solid, a wind or a lamp that two simulations share is above both, so changing it touches both, and changing one of them does not touch the other. A 3D scene adds what is shared through it: colliders of its things, its lamps for looks, parents from the tracker.
- **One way**: a change goes down the wires, never up.
- **Both ways**: simulations that reach each other in a circle (found as strongly connected parts of the graph) are one group. A group has one clock, steps in turns, saves its states together, and one `run` word made of all of them. So a change on one of them makes all of them again.

Today no two simulations of ours push each other: they only share solids, winds and lamps. The groups are there for when they do, and are tested with small simulations made for that.

## True and rough
A live run that left out steps is rough. Its pictures may be shown while it runs, but they are never kept and never become a state. When a device cannot keep up while the film plays, the cache fills while it stands still: the simulation goes through the film once without leaving anything out. The next play shows that.
3D pictures drawn quicker for playing (fewer points, fewer rays) are kept as such and only used for playing. Standing still draws the full one.

## Limits
One budget for the whole studio, by what the browser says of the device: 160 MB up to 4 GB, 320 MB for phones above, 768 MB for computers, 192 MB where it says nothing. Half as much after the graphics card was lost once.
What goes first, from the least useful:
1. what no longer holds, or belongs to a layer that is gone
2. pictures far behind the playhead, then far ahead
3. pictures that are quick to make again
4. states, every second one, so that what is left is still spread out. The first picture of the film needs none.

## How pictures are packed
To be measured on a real graphics chip and on a phone, one picture of 1024 × 576 with see-through parts:

| Form | Size | Making it | Showing it |
|---|---|---|---|
| Plain texture | 2.36 MB | copy | copy |
| Packed texture | 0.59 MB | ? | ? |
| WebP | 0.03 to 0.15 MB | ? | ? |

The packing is our own (`pictures.ts`): sixteen bytes for four by four points, packed and opened by two small shaders, so it needs no format that only some cards have. It differs from the picture by 42 to 53 dB, which cannot be seen (3D scenes, Realistic, Anime and Painted).

A film of 10 seconds has 300 pictures: 708, 177 and up to 45 MB. The plan is packed textures near the playhead and WebP for the rest, if the numbers agree.

## What is seen
A thin line above the clip on the timeline: filled where a play shows what is kept, empty where not. Quiet colour, no words. A tap on nothing: it is not a button.

## Tests
- One way: change the solid, then the cloth that falls on it. Count which pictures and states were made again.
- Both ways: the same on each side of a pair, with small simulations.
- Look, lamp and camera: no step is taken.
- A key moved at second 3: nothing before it is made again.
- After every case the pictures equal those of a fresh run, point by point.
- An export with a full cache equals one with none. A project without simulations makes no request for it.

## How it plays
- By default a film makes every picture, and runs slower than its time where the device cannot keep up. The second round runs in time. In the player's menu "In real time, some left out" goes back to leaving out. The choice is only there for films with a simulation or a 3D scene.
- Cloth that needs longer shows its quick version after 0.9 seconds of waiting, and says that it is a draft and how far the fine one is. A draft is never kept.
- While the film stands still it fills up what is missing, half of the time at most, not in a hidden tab, and not within 0.7 seconds of a touch.

## In steps
1. Wires, words and budget, with tests. Nothing uses them yet.
2. Pictures in `Runs`: 3D scenes and cloth first.
3. States for fire: done. States for water, once its new engine is there.
4. The line on the timeline.

## Fire
Fires keep their pictures in the same way as everything else. What both need for that is in `keep/rolls.ts`: where a picture belongs, what it depends on, and one film for each node and what it shows.

A fire also saves where it is once a second: speed, heat, pressure and sparks, as copies of its textures. `solver.save()` and `load()` hold everything the next step depends on, so a fire that goes on from a saved moment ends in exactly the same numbers. A jump back, or a change at second 3, goes on from the nearest saved moment before it. A fire that would need more than a sixth of the memory for one moment saves none. An export always begins at the start.

Water does the same, in both of its engines (`Work.save` in `water/runs.ts`, a `Moment` holds how to go back). The older one copies its particles, but only the rows that hold some, with speeds, pressure and foam. The newer one copies one buffer: its drops, the last speeds and pressures, what is deep, and which blocks matter. How many drops there are it only hears a few steps later, so there is some room to spare. A 3D scene keeps water and fire together, and the calm light of the fire. Cloth needs none of it, because a worker makes it ahead.

A moment that would take more than a sixth of all room is not kept. An export begins at the start, always.

## On the way to the screen
A finished picture used to be copied twice for every picture of the film: from its own graphics context onto a 2D canvas, and from there into the context of the nodes. With an empty scene that was nearly all of the time. Now all simulations are worked out and drawn in the context of the nodes (`Grader.host`). `fire/outs.ts` makes room for a picture in a texture, `Card.screen` stands for the canvas, so whoever draws need not know, and `hand` gives the texture to the nodes. Only who is somewhere else, like the small pictures in the node editor and files, has it read. Where the nodes have no context, everything goes over canvases as before.

`Card.enter()` and `Card.leave()` keep the two out of each other's way. Nothing that draws may count on what the context was left with.
