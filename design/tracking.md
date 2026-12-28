# Tracking

`camera.ts` follows spots and works out how the camera moved. `tracker.tsx` is the panel. Everything runs on the device.

## Following
About 360 spots with detail, compared over four sizes of the picture and checked backwards. Every picture of the film, 300 at most. In a longer piece every second or third is looked at: what is near goes by fast, and it is what tells how the camera moved. What was followed is kept (`Watched`), so that another area, lens or spot does not need the film again.

## The camera among things that move
1. `held`: spots that stand still while the rest streams past them are left out: a bonnet, a dashboard, a logo. The place that everything streams away from may stand still.
2. `lead` finds the start, from the first and the last picture of a short piece. What is far away shows only the turn, so the turns that many spots agree on come first. With a turn known, every direction the camera may have gone is tried: the spots must move along lines that lead away from it. The best dozen are worked out in full, and the one that most of the picture agrees with is the scene. The rest moves by itself. A camera that only turns wins when what it leaves open is in one corner.
3. `worked`: from there picture by picture to the end, and everything is judged again against the whole way (`judge`).
4. Pieces of up to five lengths are tried until an answer explains enough of the picture (`tells`). When nothing moves by itself, the way from before is used as it was.
- A spot that goes a long way may be off a little more, since real lenses bend straight lines.
- An area can be left out by hand (`cleared`).

## The last touch
`refine.ts` works out every picture and every spot together, once more. Until there pictures are placed one after the other, and one that is a little wrong makes things in the scene jump.
- Pictures that stand out from the ones before and after them (`jolts`) start again between those.
- The camera is expected to go an even way, but only a little: a bump that all the spots show stays. Turning is left alone.
- The length of the lens and how much it bends straight lines are found with the rest. A lens that is known (`lens`) is put in here and not before, since from a finished camera it is a small step.
- `again` does only this part, after spots were taken away or added by hand (`tail` follows one that was pointed at). It takes a few seconds.
- `weak` says how far off each spot and each picture is, for the bars and the colours in the panel.

## Things that follow
Keyframes on something that was followed have a `beat`, how long a picture of the film lasts. Their value goes on when the picture does and stands still until then. Without it a film with 25 pictures a second, played or exported at 30, slides about under whatever sits on it five times a second.

`groundOf` finds the ground around one tap. Many spots lie on it and hardly any under it, it is roughly level in the picture, and a camera that goes somewhere goes along it. All the spots that were followed count, not only the ones the camera was worked out with. Placed on a mark on the road, a thing was off that mark half a second later by 5 pixels on the ground and by 12 on the surface near the tap (middle of 213, at 1920), 10 and 44 for 9 of 10. On the uneven floor of a forest it is the other way round, 11 and 8, so it is a button and not a rule. With one size said in metres, the sizes of all the rest are known.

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

### Shake
Half a pixel off in the middle says nothing about shake. So still marks on the road were followed with another tool (OpenCV, at full width), 213 near ones over 5 s, and compared with the place in space that fits each best. Pixels at a width of 1920, played at 30 pictures a second:

| | usual shake | 9 of 10 marks under | biggest jump, 9 of 10 marks under |
| --- | --- | --- | --- |
| as it was | 2.15 | 6.00 | 27.7 |
| only the last touch | 1.41 | 3.55 | 12.6 |
| only the beat | 0.64 | 5.56 | 17.7 |
| both | 0.22 | 0.68 | 1.6 |

A walk through a forest, filmed upright (Pexels, 4 s, 2128 marks): the whole picture shakes 0.05 against the solved camera, the ground close by 0.2, and the steps of the walk are still in it. Following at 512 pixels wide is enough: 768 gave the same shake, and 960 more, since the spots then cover less and more of them are lost.

## Look out
- On a straight road the lens can hardly be told from the film: it came out between 0.8 and 1.3 where 0.9 is right. An unusual lens has to explain more to win.
- Pictures between two that were looked at lie half way, so a very long piece loses the smallest bumps.
- Rolling shutter is not undone. On the road film it made no difference that could be measured.
