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

## Tracking as nodes
What was found is written into the project (`Project.tracks`, `place.ts`): the camera for every picture, up to 500 spots, the ground, up to four walls and four things that move by themselves. Tracking the same part of a film again writes over its entry under the same name with a new `made`, so whatever keeps something that was worked out from it knows that it changed. Walls and things keep their numbers, what was set by hand is carried over into the new scene (`between`), and so is a real size.

Four nodes (`placing.ts`), all wired with place sockets (`P`):
- **Tracker** gives the ground, walls, moving things, any spot, and the camera.
- **Place** stands on one of them. It keeps where in the picture and when it was put down, and not where in space that is, so it finds its spot again in another solve. Its sliders count in metres. A Place can hang on a Place.
- **Picture on a Place** lays a picture on it, in perspective. Wired straight to a moving thing it goes just between its corners.
- **Firelight** lets a fire on a place light up the film round it: the ground and the walls that were found, less with the square of the distance and the more a side faces the flames. A fire that is put on the ground gets one by itself, inside its group, with the dial "Light around". What stands on the ground, like a car, is lit as the ground behind it would be, as nobody knows its shape.
- **Draw a wall**: a plain wall has nothing on it that could be followed, so no spots tell of it. Two taps along its foot put a line on the ground, a third says how high it goes. It then is a wall like the others, with an end at its top.
- **Goes with** takes a whole text or clip along. When the Place was put down the layer is just where its sliders say, and from there it goes, grows and turns with it.
- A Fire Picture has an input for it too. With the camera of the Tracker it is seen from where the film sees it: from the side when the film goes past it.

Nothing that draws knows of them. `still` gives a layer at a moment, and at its end `follow.ts` takes these nodes out and writes what they stand for into the layer: its position and size, the corners of a corner pin, the place of a fire. What the sliders show (`bare`) is left alone. A layer without such nodes is not touched, so old projects with keyframes play as they did.

In the panel a tap says where, and a button what: `hang` makes the nodes and wires them. `keyed` writes keyframes instead and lets go of the track.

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

## A flat thing that moves by itself

`flat.ts` holds onto four corners on something flat, like a sign, a screen or the back of a car.

1. `rough` follows spots from picture to picture, at 512 wide. It is quick, but small errors add up and it jumps where the spots change.
2. The clip is gone through once more, up to 1920 wide, and only the part around the corners is kept. `flatten` looks at the flat thing from straight ahead in every picture and lays each picture over many others: right next to it, up to 89 pictures away, and the one the corners were put in. Each of these gives the difference and how sure it is. All of them are solved together, three times over, so nothing is worked out picture by picture and nothing drifts.
3. `shapeOf` finds what the flat thing is a part of. With the flat part held still, everything else on the same thing only slides a little, all in the same direction in one picture, and further the deeper it sits. One slide for each picture and one depth for each spot are fitted to all spots at once. What does not fit is the background. Then a grid of places is tried at all depths, to fill in between the spots.
4. `along` gives the way of one place. Inside the corners it goes with the flat part, next to it at the depth found there. So a text on the roof of a car goes with the roof, though the corners are on its back.

Measured on 5 seconds of a dark car that drives off, against the middle of its bright number plate, found in each picture without any tracking. Pixels at 1920 wide:

| | Before | Now |
| --- | --- | --- |
| Step from picture to picture, 95 of 100, last 2 seconds | 2.55 | 0.31 |
| Shaking of letters on the roof, 95 of 100, last 2 seconds | 6.51 | 0.57 |
| Furthest the surface is off | 10.1 | 0.7 |
| Mark on the roof antenna after 5 seconds | about 20 off | about 2 off |

On a drawn van with known places the corners are off by 0.06 pixels in the middle and 0.12 at most, in pictures 400 wide.

What it does not do yet: when the corners are put in the middle of the clip, the depth of the roof comes out less exact there (about 13 pixels off after 2.6 seconds). Glass shows things behind it, so depths found on windows are often too large.

## Ground and walls without a tap

`planes.ts` finds them when the camera is solved. It asks `groundOf` at fifteen places and moments and takes the answer that most of them agree on, so a car or a hill in one of them does no harm. Then it looks for upright planes with many spots next to each other on them. A place that somebody taps goes to the plane that most of the spots around it lie on, and to the bit of surface right there when they lie on none. "This is the ground" still overrules it.

On a made-up street with a road, two house fronts and as many spots on nothing, the ground is within 1.5 degrees and both walls within 1. On the drive and on the walk in the forest the ground comes out without a tap, and no wall, as there is none with enough detail. A wall with fewer than 16 spots is not found.

## Things that move by themselves

The camera leaves out spots that do not move like the scene. `movers.ts` groups the ones that agree with each other and lie next to each other: a car, or somebody who walks past. Spots of leaves or water agree by chance too, so a group only counts when hardly any spot of the scene lies in the middle of it. Each one gets a button in the panel. A tap follows it over the whole clip: first as a box, then parts of the box are tried out on a few pictures, and the part with the most to see that also agrees best with the spots is held onto.

On the drive this finds the car and nothing else, and on the walk in the forest it finds nothing. Held onto with that one tap, the place of the number plate is off by 0.5 pixels in the middle and 2.2 at most over 5 seconds, at 1920 wide. The size comes out 8% too large at the end, because another car drives into the box there. Four corners put on by hand are still better: 0.5 and 0.8.

## Long films, gaps and whips

- Every picture of the film is followed (up to 1000; beyond that every second). The joint solve takes at most 300 of them, evenly spread, and `filled` then places each one between against all the places that are known. Bumps between two solved pictures used to be ironed out.
- `refine` chooses its spots anew before its second and third pass. With the rough camera only half as many fit, and on a long film that left too few near the road.
- When more than half of all spots are lost from one picture to the next, `leap.ts` looks for the same places in the whole picture: corners, a short description of what is around each, and pairs only count when their neighbours moved alike. Every lost spot is then put back where its surroundings went, and set exactly with a patch that is turned and stretched the same way.
- A step far longer than those on both sides is a missing piece of film (`holes`). The even way of the camera is not asked for across it.

### The test set

Marks that were followed by OpenCV at full width, not by us, against the solved camera. How far a pinned thing moves against its mark from one picture to the next, at 1920, root mean square and the worst picture. Five to fifteen seconds each.

| Film | Solved | Usual | Worst |
| --- | --- | --- | --- |
| Drive with a car beside | 130 of 130 | 0.09 | 0.27 |
| Drive along a wall and under a bridge | 150 of 150 | 0.18 | 0.52 |
| Forest road, bends | 125 of 125 | 0.13 | 0.34 |
| Drive, 15 s | 375 of 375 | 0.17 (was 0.74) | 0.51 (was 1.69) |
| Walk in a forest, upright | 120 of 120 | 0.10 | 0.29 |
| The same, zoomed in by 60% on the way | 119 of 120 | 0.09 | 0.22 |
| The same, 8 pictures a second, blurred | 79 of 80 | 0.16 | 0.39 |
| Walk through a street at night | 195 of 195 | 0.27 | 0.67 |
| Robot jumping, camera drifts slowly | 174 of 174 | 0.09 | 0.29 |
| The same at 12.5 a second, blurred | 44 of 44 | 0.04 | 0.08 |
| Roller coaster, the camera only turns | 69 of 70 | 0.14 | 0.49 |
| Drive, 0.6 s missing | 115 of 115 | 0.12 | 0.95 |
| Walk, 0.8 s missing | 101 of 101 | 0.08 (was 0.49) | 0.37 (was 4.77) |
| Street, 0.8 s missing | 177 of 177 | 0.22 (was 0.37) | 1.49 (was 2.38) |
| Bridge, 0.3 s missing | 141 of 141 | 0.18 (was 0.41) | 0.45 (was 3.98) |

Around a fox's head, 50 stills with gaps, where the camera is known from COLMAP: 31 of 50, off by 0.19% of the way across, lens 1.278 for 1.274. Before: 23 of 50 and 1.46%. The next still shows another side and shares nothing with the one before.

What does not work yet:

- The lens, where the film hardly tells it. See below.
- A zoom that goes on at one pace from the first to the last picture while the camera walks or drives on. It looks the same as going forward faster, so it comes out as that. Things stay where they are put. A zoom in a dense forest, where the spots are soon gone, is not found either.
- A cut to another side of a thing ends the solve there.

### A zoom during the shot (`zoom.ts`)

In the picture a longer lens looks nearly like going forward. The joint solve alone does not tell them apart: started without a zoom it stays there, 38 to 42% off. But who drives or walks does so all the time, and a zoom begins and ends. So first the pace at which the picture grows is measured (`growth`), and what stands out from the pace before and after is taken for a zoom (`zooms`). Then the film is worked out once more without it, and the joint solve sets the lens of every picture (`refine` with `zoom`). Two things decide which answer counts (`merit`): how much of what was seen it explains, and how evenly the camera goes. A zoom that was taken for a move makes the camera rush forward for a moment. The answer with a zoom has to be a tenth better.

A film only pays for this when something stands out, with one or two more solves. `Shot.z` says how many times as long the lens is as in the first picture, and is missing in a film without a zoom.

Made-up zooms of 60% over real films, how far the way of the camera is off, before and after: drive 27% and 1%, walk 10% and 0.3%, along a wall 16% and 3%, zooming out along a wall 8%, another drive 3%, a street at night 10%, a robot with a camera that hardly moves 15 to 59% (its lens is 2 to 5% off). None of twelve films without a zoom got one.

A zoom at one pace through the whole film, from a tripod, looks exactly like a camera that goes straight at one flat wall on which everything lies. That is hardly ever so. So when a camera that stands still and zooms explains the film about as well (`stood`), it stood still. Made-up zooms of 30 to 150% in and out, with a little shake: the lens is less than 0.1% off in all but one, which is 0.6% off. None of thirteen films from a moving camera, walks and drives, is taken for one. Who walks or drives and zooms at one pace all the while still gets no zoom: the two add up to one steady pace, and what is put into the film still sticks to it nearly as well.

### Few pictures a second

At six pictures a second the road in front of a car jumps and grows from one picture to the next. New spots now start with the movement of the ones around them, and a lost one is looked for where its surroundings went, turned and stretched like them. Every fourth picture of a drive at 25 a second: the way of the camera is 0.6% off (it was nonsense before), marks shake by 0.21 pixels as usual and 0.32 at most. Of thirteen films at 4 to 12 pictures a second, eleven are within 3% of what comes out with all pictures. The robot is 5% off, the forest road 17%.

### The lens

Most films hardly tell how long the lens is: with quite another one everything fits as well. The road camera has 0.905 widths, and eight pieces of five seconds gave 0.76 to 1.18. So after the solve it is worked out once more with a usual lens (0.86 widths, 31 mm). When that fits within 6%, and no single picture gets worse, it is taken, and `told` is false. Shake stays the same. On ten road films that is 5% off where it was up to 30%. Around the fox's head (1.274) the film does tell, and 1.278 stays.

Depth Anything 3 Small was tried as a hint for the same thing: 0.83 to 0.97 on the ten road films, so about as good as the usual lens there. Around the fox it says 0.95, which would be wrong. It is worth more only for unusual lenses. Its distances are 6 to 16% off against our places, whichever lens is taken, so they neither tell the lens nor help the points.
## Things that move by themselves, up close

- The box around a moving thing comes from the spots on it. A few spots of what is behind it get in now and then, so those far from the middle are left out.
- It is followed against the first picture, which does not drift. Where that jumps, as when something passes behind, it goes on from the picture before.
- Every picture is asked for a little after it begins. Right at its edge a browser may still show the one before, and then a picture is missing. One that is missed all the same lies between its neighbours.
- What stands next to the thing, like letters over a car, goes from picture to picture by how the thing moves, grows and turns. How it leans is taken only over a dozen pictures, because a small error there counts several times over next to it. Against the number plate the usual shake at 1280 went from 0.30 to 0.20 pixels while the car is close, and from 0.22 to 0.13 after.

