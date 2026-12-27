# Tracking

`camera.ts` follows spots and works out how the camera moved. `tracker.tsx` is the panel. Everything runs on the device.

## Following
About 280 spots with detail, compared over four sizes of the picture and checked backwards. 15 pictures a second, 150 at most.

## The camera among things that move
1. `held`: spots that stand still while the rest streams past them are left out: a bonnet, a dashboard, a logo. The place that everything streams away from may stand still.
2. `lead`: eight spots at random, one from each part of the picture, give a camera; it is counted how much of the picture agrees. The best of 90 tries is the scene, the rest moves by itself. A camera that only turns wins when what it leaves open is in one corner.
3. `worked`: from there picture by picture to the end, and everything is judged again against the whole way (`judge`).
4. Three starts of different length are tried, and the answer that explains the most is kept. When nothing moves by itself, the way from before is used as it was.
- An area can be left out by hand (`cleared`).

## Measured
Half of all points are off by less than this, in pixels at a width of 1920. Six pieces of road film (Udacity, MIT), before and after: 2.1 to 0.7, 1.3 to 0.7, 1.0 to 0.6, 2.2 to 0.8, 4.3 to 0.8, 2.3 to 0.9, with 1.5 to 9 times as many points. Made-up scenes with a known answer are in `e2e/studio/solver.spec.ts`.

## Look out
- On a straight road the lens can hardly be told from the film. An unusual lens has to explain more to win.
- Wide lenses that bend straight lines are not undone.
