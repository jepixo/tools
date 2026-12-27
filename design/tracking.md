# Tracking

`camera.ts` follows spots and works out how the camera moved. `tracker.tsx` is the panel. Everything runs on the device.

## Following
About 360 spots with detail, compared over four sizes of the picture and checked backwards. 25 pictures a second, 180 at most: what is near goes by fast, and it is what tells how the camera moved.

## The camera among things that move
1. `held`: spots that stand still while the rest streams past them are left out: a bonnet, a dashboard, a logo. The place that everything streams away from may stand still.
2. `lead` finds the start, from the first and the last picture of a short piece. What is far away shows only the turn, so the turns that many spots agree on come first. With a turn known, every direction the camera may have gone is tried: the spots must move along lines that lead away from it. The best dozen are worked out in full, and the one that most of the picture agrees with is the scene. The rest moves by itself. A camera that only turns wins when what it leaves open is in one corner.
3. `worked`: from there picture by picture to the end, and everything is judged again against the whole way (`judge`).
4. Pieces of up to five lengths are tried until an answer explains enough of the picture (`tells`). When nothing moves by itself, the way from before is used as it was.
- A spot that goes a long way may be off a little more, since real lenses bend straight lines.
- An area can be left out by hand (`cleared`).

## Measured
Six pieces of road film (Udacity, MIT), where the truth is that the car drives forward. Forward is the part of the way that goes along the view, 1 is right.

| | points before | forward before | points now | forward now |
| --- | --- | --- | --- | --- |
| a car beside us, lens made straight | 49 | -0.13 | 528 | 0.99 |
| the same, as filmed | 36 | -0.16 | 523 | 1.00 |
| the start of it, 2 s | 39 | 0.41 | 196 | 1.00 |
| project, from 5 s | 56 | 0.24 | 367 | 0.99 |
| challenge, from 8 s | 96 | 0.31 | 781 | 1.00 |
| harder challenge, from 10 s | 95 | 0.99 | 1826 | 0.99 |

Half of all points are off by less than 0.6 to 1.3 pixels at a width of 1920. That number alone proves nothing: the wrong answers from before had 1.0 to 4.3, and one could be got under 1 with a camera that slid sideways. So look at the way as well. Made-up scenes with a known answer are in `e2e/studio/solver.spec.ts`.

## Look out
- On a straight road the lens can hardly be told from the film: it came out between 0.8 and 1.3 where 0.9 is right. An unusual lens has to explain more to win.
- Wide lenses that bend straight lines are allowed for, not undone.
