# Fire and smoke

Fire that burns inside the node graph of the Video Studio, after what EmberGen can do. Studied from its public manual, talks and release notes only.
First step: fire and smoke. Liquids and solid things that fall come later, as nodes of their own beside these.

## Nodes
Shape → Emitter → Simulation → Fire Picture. Forces and Solids go into the Simulation; Colours, Camera and Light into the Fire Picture.
- The box ("domain") belongs to the Simulation: Size in metres, Detail is the number of cubes on its longest side.
- The Fire Picture has four outputs: the finished picture, and Flames, Smoke and Heat in grey, to colour with any other node.
- A Shape can be a picture: what is wired in, or the layer itself, burns where it is not see-through.
- `fire/nodes.ts` holds the list and turns the nodes of a moment into a scene. `fire/presets.ts` holds whole fires.

## The solver (`fire/solver.ts`)
- WebGL2 has no compute, so a box is one flat texture with its layers side by side, and one draw call works out all of it.
- Air: speeds on the sides of the cubes, carried by themselves (semi-Lagrangian, second order).
- Pressure: multigrid, one round a step. It leaves 7.5% of the error, two rounds 0.8%. This is where most programs lose their time.
- Smoke, heat, fuel and flame live in cubes twice as fine as the air, and are carried with a correction that undoes most of the blur (MacCormack). Where the correction overshoots, the plain value stays.
- Fuel burns where it is hot and where there is air: thick fuel burns at its edges only, so flames are sheets.

## The picture (`fire/look.ts`)
One ray for each point. The lamp and the sky reach each place through a small box of light worked out before; the flames light the smoke through another.
Colours of flames come from their heat (blackbody). Result is premultiplied, so it lies over anything.

## Time
A fire has no picture for a moment by itself: it burns up to there. `fire/fires.ts` keeps up to four alive.
- While the film plays it goes on from step to step; when the device cannot keep up it leaves steps out.
- After a jump back it starts anew and catches up bit by bit. Exports and photos wait for the true picture, so they are the same every time.
- Baking keeps every picture in the node (WebP) until something about the fire changes.

## Look out
- Check shaders in Chrome, not only on a desktop driver: WebGL refuses `o[i] = …` on what a shader gives.
- Only a film can burn. The Image Studio shares the Add menu and leaves fire out.
