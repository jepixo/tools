# Water

Water and other liquids inside the node graph of the Video Studio, beside fire. Studied from public papers and manuals only.

## Nodes
Shape → Water Emitter → Water Simulation → Water Picture. Shapes, Forces, Solids, Lights and the Camera are those of fire.
- A Water Emitter fills its shape once, flows out of it, makes waves like a paddle, or stands in the box as calm water.
- The box belongs to the Simulation. Detail is the number of cubes on its longest side. The floor can rise from left to right, as a beach does: then the pull of the earth leans instead of the floor, because a slope made of cubes has steps that hold thin water back.
- Water Look says what liquid it is. `WATER_LOOKS` in `water/presets.ts` holds ready-made ones.
- Open Sea goes into a Water Picture like a Simulation. It is no box of water but waves to the horizon.
- The Water Picture takes what lies under its layer and bends it. It has three outputs: the picture, where the water is, and how deep.
- `WATER_SETS` holds whole waters. Each is one group with a few dials, in the way of `FIRE_SETS`.

## The solver (`water/solver.ts`)
- Particles carry the water and its speed, a grid makes it keep its volume (FLIP with a little PIC). WebGL2 has no compute, so particles are drawn into the grid as points that add up.
- Pressure: multigrid. The coarse boxes are made by joining cubes, so they follow the shape of the water. The air next to it holds the surface at zero, at the place between two cubes where it is.
- Walls count the water that would be in them, or it piles up on the floor. Speeds deep in walls come from the water beside them, or walls hold it back.
- Thick liquids: each speed becomes more like those around it, worked out as many times as the thickness needs. It sticks to walls.
- Foam (`water/foam.ts`): flakes are born where fast water runs into itself or spins at the surface. Out of the water they fly, in it they rise, on it they drift and burst.

## The picture (`water/look.ts`)
A surface on cubes half as wide goes over the particles. One ray a point enters it, bends, is thrown back where it is flat to it, loses colour on its way and lands on the floor, a solid or the picture behind.
Foam on the water is drawn as scraps of a net of bubbles that lie flat and open up as they get old. Spray and bubbles are dots.
Ground that water has just left stays dark and shiny and dries in a few seconds.
`surface` hands the box of distances to other ways of drawing it.
Waves gather light on the floor: light goes down through every column of the surface and is added up where it lands.

## The sea (`water/sea.ts`)
Waves of every length, as strong as the wind makes them, added up by a Fourier transform (Tessendorf, 2001), in two patches whose sizes do not divide. Crests that fold over leave foam.

## Keeping it going (`water/runs.ts`)
`Runs` does what `Fires` does for fire: play, pause, jump back, export, bake. It knows nothing about water, so other simulations can use it.

## Missing
Surface tension, water that pushes solids, water that wets what it runs over, 3D objects from files.
