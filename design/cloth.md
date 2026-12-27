# Cloth

Cloth inside the node graph of the Video Studio: it falls, folds, touches itself, stretches, tears and is sewn. It runs live, and it can be baked like fire and water. While somebody watches, a worker takes the steps beside the picture. Exports and exact pictures take them in order on the page, so they are always the same.

## Nodes
Fabric and Pins → Cloth Piece → Cloth Simulation → Cloth Picture. Seams sew two pieces together, Forces and Solids are those of fire, and so are Lights, Camera and Shapes.
- A Cloth Piece takes a picture, a film or a text as its Print. Cut like its print takes away what is see-through there. Blown up pushes it out to its front, as air in a cushion does.
- A Fabric holds how cloth falls and how it looks. `cloth/fabrics.ts` has eight ready ones.
- The Cloth Picture has four outputs: the finished picture, Shadow, Light and Tension.
- A Mannequin is a person made of one mesh that bones move. Cloth lies on the mesh itself.
- `cloth/presets.ts` holds whole cloths. Each arrives as one group with its few dials.
- No ready-made cloth has a floor. A shadow falls only on what is drawn, like a table or a stage, and scraps that tear off fall out of the frame. The Cloth Simulation can still have a floor, where a scene has something to be one.

## The solver (`cloth/solver.ts`, `cloth/core/cloth.c`)
- It runs on the processor in WebAssembly with SIMD, sixty steps a second, each made of many small steps (XPBD). `build.sh` turns the C into `core.ts`.
- All threads that run one way are solved as whole rows, then all of the other way. That keeps cloth from stretching like rubber, whatever its detail.
- Long threads over 8 and 32 points stop what is left of the stretch. Points close to pins, or to what the cloth lies on, count as heavier there.
- Finer cloth gets more small steps, so that a dress that holds at 48 points also holds at 128.
- It feels itself point against triangle. Points that lie together are looked up once a step.
- Tears start where a thread is pulled past what it can take, go on along the threads from the end of the last tear, and stop when the pull is gone. A Shape can cut it.
- Only + - * / and square roots, so the same cloth makes the same film on every device.

## The mannequin (`cloth/person.ts`, `cloth/person.bin`)
The mesh, its joints and how much each point follows which bone come from [MakeHuman](https://github.com/makehumancommunity/makehuman), which gives its assets away under CC0 1.0. It is a mean of its shapes, its head was replaced by an egg, and chest and lap were smoothed.
Each point of the cloth finds the closest piece of its skin once a step, and treats it as a small flat wall that moves.

## The picture (`cloth/look.ts`, `cloth/weave.ts`)
- The net is made finer for the picture, so the solver can work with fewer points.
- Weaves, knits and grain are pictures of 64 by 64 threads that the graphics card makes once, with smaller copies for cloth that is far away. They hold how it leans, how deep it is, and which thread lies on top.
- Soft light comes from sixteen sides, each with its own small shadow map, so folds are dark inside. Light that goes from fold to fold takes on the colour of the cloth.
- Silk shines along its threads in its own colour, velvet at its edge, and thin cloth lets light through.
- Hems have a turned edge and stitches.
