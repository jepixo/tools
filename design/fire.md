# Fire and smoke

Fire that burns inside the node graph of the Video Studio, after what EmberGen can do. Studied from its public manual, talks and release notes only.
First step: fire and smoke. Liquids and solid things that fall come later, as nodes of their own beside these.

## Nodes
Shape → Emitter → Simulation → Fire Picture. Forces, Solids and Sparks go into the Simulation; Colours, Camera and up to four Lights into the Fire Picture.
- The box ("domain") belongs to the Simulation: Size in metres, Detail is the number of cubes on its longest side.
- "In an export: Finer up close" makes the cubes up to 1.6 times as fine where they would be wider than 6.5 points on the picture at any moment of the clip. The whole clip gets the same box, so nothing changes in the middle of it. It burns alike up to there: twice as fine and more, flames begin to go other ways than in the preview. Ready-made fires have it on, older ones stay as they were.
- The Fire Picture has four outputs: the finished picture, and Flames, Smoke and Heat in grey, to colour with any other node.
- A Shape can be a picture: what is wired in, or the layer itself, burns where it is not see-through.
- Every input of Fire Colours takes other nodes. They are worked out at each place in the fire (`Maker.drive` in `shade.ts` writes the code, `Skin` in `fire/look.ts` takes it). Fire Info, Volume Info and the texture coordinates tell what is there.
- Looks (`FIRE_LOOKS`) are Fire Colours that are already set. They are added from the menu, and the fire that is chosen takes them.
- A Light is a Sun, a Lamp or a Spot. The sky belongs to the Sun.
- `fire/nodes.ts` holds the list and turns the nodes of a moment into a scene. `fire/presets.ts` holds whole fires.

## Groups (`group.ts`)
A ready-made fire is one node with four to seven dials. It opens into the whole graph.
- The project keeps one flat list. What is in a group carries `within`; the group node carries a `face`: its dials, sockets, single settings and a list of looks. Any nodes of a graph can be grouped, not only fires.
- A dial moves several settings along lines, so every position of it is a fire that could be real. `settled` works the dials in before anything is drawn, so the engine never sees a group.

## Going along with something (`fire/ride.ts`, `tracker.tsx`)
- The tracker puts a fire on a flat surface or on a place in the solved scene. It writes keyframes of the Fire Picture's In space sliders. The fire keeps its distance from the eye and grows instead, which looks the same.
- Feels movement (Simulation, Air) gives the fire the wind of its own ride, from how it and its layer move (`streamOf`). It is 0 for fires made before it was there.

## The solver (`fire/solver.ts`)
- WebGL2 has no compute, so a box is one flat texture with its layers side by side, and one draw call works out all of it.
- Air: speeds on the sides of the cubes, carried by themselves (semi-Lagrangian, second order).
- Pressure: multigrid, one round a step. It leaves 7.5% of the error, two rounds 0.8%. This is where most programs lose their time.
- Smoke, heat, fuel and flame live in cubes twice as fine as the air, and are carried with a correction that undoes most of the blur (MacCormack). Where the correction overshoots, the plain value stays.
- Blocks of 8 cubes without anything in them are left out, with a ring of one block around what is there. The result is the same as without.
- The smallest swirls go along with the flow and are renewed in two overlapping turns. Standing still they cut gaps into the edge of a flame.
- An emitter is looked up along the way the air came, or a fast wind leaves gaps.
- A tornado is a force: air is taken along by a whirl that widens as it climbs, sways and leans.
- Fuel burns where it is hot and where there is air: thick fuel burns at its edges only, so flames are sheets.

## The picture (`fire/look.ts`)
One ray for each point. The lamp and the sky reach each place through a small box of light worked out before; the flames light the smoke through another.
Colours of flames come from their heat (blackbody). Result is premultiplied, so it lies over anything.

Where one point looks is moved inside its cube by a pattern of sixteen, and the sixteen are averaged. That takes the cubes out of the picture and costs a few hundredths more.
Fine swirls (Kim and others, 2008) add detail that only the finer cubes hold.
The box of light is kept near 48 cubes, or it would cost more than the picture on big boxes.

## Sparks (`fire/particles.ts`)
Places and speeds live in two float textures, one point a spark. The oldest one makes room for the next. They go with the air of the box and fall on their own outside of it.
They are drawn as short lines onto the picture before it glows, and each one looks through the smoke between it and the camera. Drops of water can use the same.
A Simulation without an emitter works out no air, so sparks alone cost next to nothing.

## In the player (`fire/FireOver.tsx`, `fire/handles.ts`)
Only while a node of a fire is chosen: move, turn and scale the whole fire, and pull its lights, shapes and forces. Every handle moves sliders of a node, so keyframes and undo are the usual ones.
The fire is turned as a finished thing: the air is not worked out again, and its up turns along. The camera has no handle, because the canvas is the camera.

## Time
A fire has no picture for a moment by itself: it burns up to there. `fire/fires.ts` keeps up to four alive.
- While the film plays it goes on from step to step; when the device cannot keep up it leaves steps out.
- After a jump back it starts anew and catches up bit by bit. Exports and photos wait for the true picture, so they are the same every time.
- Baking keeps every picture in the node (WebP) until something about the fire changes.

## Devices
Phones start with a box of 48, others with 80. Measured on a Mali-G610 at 360 x 399: 48 gives 38 pictures a second, 64 gives 27, 80 gives 19.

## Look out
- Check shaders in Chrome, not only on a desktop driver: WebGL refuses `o[i] = …` on what a shader gives.
- Only a film can burn. The Image Studio shares the Add menu and leaves fire out.

## Later

- A big storm tornado: very fine detail for its size, debris carried round it, and rain. The Tornado force is there already; debris would be particles with a picture or a small shape each, rain a particle shower of its own.
