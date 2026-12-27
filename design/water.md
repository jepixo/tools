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
- Thick liquids: neighbours drag each other along, with the whole stress and none at the surface (Batty and Bridson, 2008). Without that a thread of honey cannot turn, and does not coil. It is solved with Chebyshev's method. Plain rounds stopped far too early, and every thick liquid came out equally thin.
- The lowest layer sticks to the ground. So the upper ones run ahead and roll over the edge, which bulges, as Huppert (1982) describes for slow spreading.
- Surface tension presses on the surface where it is bent, with an angle at walls (Weta's drips, 2019). It only shows where cubes are millimetres, and is held below what is stable for the length of a step. Films thinner than a cube are held back by the ground.
- Air: each particle carries how much air is in it. A tap mixes it in, breaking water stirs more in, and it leaves again as bubbles rise. Water full of bubbles is lighter.
- A fill can melt: until its turn comes, from the lower edge up, each part of it waits where it is.

## White water (`water/foam.ts`)
- Drops and bubbles come in all sizes, ten times fewer at twice the size. Bubbles under breaking waves fall off with the power 3/2 below about a millimetre and 10/3 above it (Deane and Stokes, 2002). Drops torn from a splash are as uneven (Villermaux and Bossa).
- A jet that falls more than about twenty times its width is rough by up to a third of that width, and takes along as much air as water or more (arXiv 2411.05426). So a tap's stream has holes and uneven speeds.
- Foam on the surface is one layer seen from above. Flakes add up in it, and a net of bubbles that the water carries along decides what is covered first. Where foam gets thin only the walls between bubbles are left.
- A drop that falls in is gone, and leaves a dent in a sheet of small waves. The dent runs away as a ring.

## The picture (`water/look.ts`)
A surface on cubes half as wide goes over the particles. One ray a point enters it, bends, is thrown back where it is flat to it, loses colour on its way and lands on the floor, a solid or the picture behind.
White water glows from inside: along the ray more and more of the light comes back from bubbles. Drops show what is behind them upside down and are drawn as long as they fly in a four-hundredth of a second, big bubbles are thin shells with bright rims. Bubbles too small to see are part of the foam or of the white.
Seas, rivers and pools differ in how much of each colour a metre of water takes and how much its dirt throws back. Attenuation in green light goes from 0.15 a metre in clear ocean over 0.3 at the coast to over 2 in a harbour (Sensors 2020, 20, 2261); the looks follow that order, and clear water takes red first. Their exact colours are chosen by eye. Jerlov's types are the finer scale to go on with.
Ground that water has just left stays dark and shiny and dries in a few seconds.
`surface` hands the box of distances to other ways of drawing it.
Waves gather light on the floor: light goes down through every column of the surface and is added up where it lands.

## The sea (`water/sea.ts`)
Waves of every length, as strong as the wind makes them, added up by a Fourier transform (Tessendorf, 2001), in two patches whose sizes do not divide. Crests that fold over leave foam.

## Keeping it going (`water/runs.ts`)
`Runs` does what `Fires` does for fire: play, pause, jump back, export, bake. It knows nothing about water, so other simulations can use it.

## Missing
Tension of water in streams and splashes larger than a hand, water that pushes solids, water that wets what it runs over, 3D objects from files.
