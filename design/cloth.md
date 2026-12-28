# Cloth

Cloth inside the node graph of the Video Studio: it falls, folds, touches itself, stretches, tears and is sewn. It runs live, and it can be baked like fire and water. While somebody watches, a worker takes the steps ahead of the film (see The player). Exports and exact pictures take them in order on the page, so they are always the same.

## Nodes
Fabric and Pins → Cloth Piece → Cloth Simulation → Cloth Picture. Seams sew two pieces together, Tear Lines say where one gives way, Forces and Solids are those of fire, and so are Lights, Camera and Shapes.
- A Cloth Piece takes a picture, a film or a text as its Print. Cut like its print takes away what is see-through there. Blown up pushes it out to its front, as wind in a sail does.
- A Fabric holds how cloth falls and how it looks. `cloth/fabrics.ts` has the ready ones, among them a net with holes that light and eyes go through.
- Pins hold an edge, corners, points or what is in a Shape. A hand takes hold of one place at some time and pulls it to another. Points, to the mannequin, go where the person goes, as a cape does.
- A Tear Line is weak, holds, or opens by itself: at a time, or by its slider.
- Filled gives pieces that are sewn into a bag their air: about 1.2 is a full pillow or a foil balloon. Filling weighs is 0 for air and about 25 for beans, which settle in a heap. Beans that are pressed closer together stay so, up to a fifth less room, and that is why a dent stays.
- The Cloth Picture has four outputs: the finished picture, Shadow, Light and Tension.
- A Rope hangs between two places, a little longer than the way. It is a Piece like a sheet, so it takes Pins, Forces and Solids. Tied to What it touches sews it to every piece that is within 12 mm of it at the start: that is how washing hangs on a line and planks lie on the ropes of a bridge. It snaps when it is pulled, or at a time and place. Its other kinds are the ropes of a bridge, the planks of a bridge, and a string for each balloon of the same simulation.
- Cloth Piece has three cuts that are not a sheet: a Balloon is a closed skin that Floats lifts, and Trousers and Jacket are cut to the measure of the Mannequin and begin where they are worn. Pins to the mannequin hold trousers by their whole waistband.
- A Fabric can be quilted: a line of stitches every so many millimetres, and how far it stands out between them.
- A Mannequin is a person made of one mesh that bones move. Cloth lies on the mesh itself.
- `cloth/presets.ts` holds whole cloths. Each arrives as one group with its few dials.
- No ready-made cloth has a floor. A shadow falls only on what is drawn, like a table or a stage, and scraps that tear off fall out of the frame. The Cloth Simulation can still have a floor, where a scene has something to be one.

## The solver (`cloth/solver.ts`, `cloth/core/cloth.c`)
- It runs on the processor in WebAssembly with SIMD, sixty steps a second, each made of many small steps (XPBD). `build.sh` turns the C into `core.ts`.
- All threads that run one way are solved as whole rows, then all of the other way. That keeps cloth from stretching like rubber, whatever its detail.
- Long threads over 8 and 32 points stop what is left of the stretch. Points close to pins, or to what the cloth lies on, count as heavier there.
- Finer cloth gets more small steps, so that a dress that holds at 48 points also holds at 128.
- It feels itself point against triangle. Points that lie together are looked up once a step.
- Tears start where a thread is pulled past what it can take, go on from the end of the last tear, and stop when the pull is gone. A Shape can cut it. No two threads are equally strong, and thin places lie next to each other, so a tear wanders. Tears crooked says how often it turns.
- The net can only come apart along its own lines. The picture hides that: see below.
- Air: what is sewn shut all around is found from its seams. Its room is kept as large as Filled says in each small step. A tear lets the air out.
- Beans press on the cloth the more the deeper they lie, a third as much to the side as down. They hold on to each other: a point only moves when it is pushed harder than that, seen from what the bag lies on. That is why a heap stays a heap.
- A hand that pulls in the player moves the same points as a Pins node with A hand. Kept in the film, it becomes that node with keyframes.
- Only + - * / and square roots, so the same cloth makes the same film on every device.

## Ropes, balloons and clothes (`cloth/ropes.ts`, `cloth/wear.ts`, `cloth/round.ts`)
What is not cut from a sheet is laid out point by point (`Laid`), and the solver takes it like any other piece.
- A rope is a row of points with threads between them. Its weight comes from its thickness (700 kg a cubic metre), and the air pulls at it from the side. It does not know that it turns around itself, so it never kinks or curls up like a telephone cord. Two ropes do not feel each other, but a rope feels sheets, planks and solids.
- Points along ropes and planks are evenly spaced. Stiffness here wants a point in the middle between its neighbours, and with uneven ones it pulls everything out of shape and shakes it.
- Threads of ropes and planks give two hundred times less than those of cloth. With those of cloth a bridge that snaps bounced back up.
- A balloon weighs what its skin, its gas and the air that goes along with it weigh. That is why it moves slowly.
- Clothes are sewn from panels, as real ones are: trousers from four, a jacket from a back, two fronts, two sleeves and a collar. The panels are laid out around the body at the start, and wherever two edges lie on each other they are sewn. So nothing has to fly together first, and trousers can walk from the first picture. A jacket is put on with the arms held out, which `before` hides.
- Threads of clothes are as long as they are around the body, plus some room, and not as on a flat sheet.
- A panel may have more or less cloth than the place it starts in (`ease`): more than one gathers it, less pulls it together. So a sleeve is a third wider than its cuff and a tenth longer than the arm, which is what makes it puff over the cuff and fold at the elbow, and the hem of a jacket is drawn in by its band. Under the arm a sleeve is shorter than above, as if it was cut for an arm that hangs.
- `rim` says how far a point is from the edge of its panel, so the shader can stitch along it, or `RIB` where it is knitted. Below the thigh a trouser leg is a tube, however thin the leg in it is, and it is longer than the leg, so it breaks over the foot.
- Taking in (`cloth/fit.ts`): a Tighten node names a place on the body, or a Shape, and how much shorter the threads that go around there get. Only their lengths change, so it can move with the film. Threads that are taken in pull like elastic, no harder, and the skin stops them. Less than 0 lets cloth out, which is how the flared legs are made. Places are looked up where the piece lies before anything moves.
- The pattern (`cloth/pattern.ts`): ready-made clothes begin sewn around the body, so their flat pieces are found the other way round. Each panel is laid flat so that its threads keep their lengths, once, with few points. Fronts, backs and legs are off by 1 to 2 percent, sleeves by 3. What a knitted cuff pulls together is kept apart from the form. A Pattern node holds only how far points of the outlines were moved, in centimetres, so the settings of the garment go on working under it. Corners and sharp turns hold the outline, and smooth points go along. A piece that was changed is netted anew: its rows are as dense as before, ribs and waistbands stay as high, threads are as long as on the flat piece (with the few percent that no body lets lie flat), and it begins on the body where that place of the piece would lie. Seams stay on their edges, and the longer one is gathered into the shorter.
- A thread of a garment that was cut again is as much longer or shorter than its line on the flat piece as the thread that was there before (`spans`). So a jacket that was only opened keeps its lengths to a few thousandths of a percent, and a longer edge that is sewn to a shorter one is gathered into it. Rows beside a sleeve are kept, so that it still meets the armhole stitch by stitch.
- The Waist dial of a jacket moves four Tighten nodes: waist, chest, height and sleeves. With the waist alone the cloth above it sagged over it, and the jacket still looked like a barrel.
- The table a pattern lies on (`cloth/Table.tsx`, the panel `pattern`) opens from "Open the pattern" on a garment, on its Pattern node, or on a group that holds one. It shows one of each pair, sleeves with the shoulder above, and left and right change together until that is switched off. An edge between two corners or sharp turns moves as a whole, a point on its own. The first change brings a Pattern node along, and undoing all changes empties it. While something is dragged it is written down about twice a second, so that the quick cloth follows. On a phone a piece is tapped first and comes close, because its points lie nearer to each other than a finger is wide.
- Drawn patterns (`cloth/own.ts`, `cloth/free.ts`): pieces of any outline, with holes and darts, in centimetres and with the points and handles that the pen of the shared canvas makes. A net of squares is laid along the grain, and its edge is drawn onto the outline: corners, tips of darts and ends of seams get a point of their own, the points between them make room for each other, and the inside goes along less and less towards the middle. A dart may be thinner than a square, because it is a slit in the net that opens to its width. An outline that crosses itself is refused, and a piece that would fold over is told. Everything about a pattern is text (`say.own` of a Pattern node); without one the piece begins as a tunic or as a dress (`cloth/drawn.ts`).
- Two free edges seldom have their points opposite each other. The edge with more points is sewn to places between the points of the other one (`ties`), so seams close to within a millimetre or two, and the longer edge is gathered. Only one of the two is sewn that way: both would make the seam stiff and straight.
- Drawn pieces begin beside the body, bent around it without being stretched, and wide enough apart that none lies through another. Until they are sewn they weigh nothing, slide over the body and through each other, and come to rest soon. With Sewn after they wait first, and Sewing takes says how long the seams need to close, so that a film can show how the dress comes together. How much room a piece begins with follows the body at each height, so edges that belong together begin close to each other. Places that a seam brings close do not push each other away as cloth on cloth would (`kin` in the solver), or the seam would stay open by the thickness of the cloth.
- The picture draws the edge of a drawn piece as one smooth line from corner to corner, because the squares below it go in steps.
- Quilting: the tubes of real down jackets are 13 to 18 cm high, broad and flat, and the cloth is gathered at each line of stitches. The small folds that run from there into the tube are what makes it read as down. Without them it reads as latex.
- Worn-in creases: a net of squares two centimetres wide can't fold as finely as denim does at the lap. The larger folds come out of the simulation, because the front of trousers has a little more cloth over the lap, as real ones need for sitting. The fine ones are part of the surface: a panel says for each point where it is across the creases and how strong they are (`folds`), and the fabric how far they stand out (Worn-in creases, 4 mm for denim, none for others).
- An arm may push clothes aside that it is not in, but it can't be inside of them. So the body says which of its points are an arm, and pieces that no arm is in (`trunk`) don't let one take them along from behind.
- Clothes over clothes: a jacket and the jeans under it touch as cloth and cloth do, but where an arm presses on the hem, points can slip between points. So after each picture, whatever looks out of the piece above goes back under it (`under` in the solver). In a Cloth Simulation the piece above comes first.
- Cloth looks for the skin where the body is when a step begins and goes along with it from there, because a foot moves by centimetres in a step. Feet are solid up to the toes, so a hem rests on them. `Arms out` of the Mannequin holds the arms away from the body, as a thick jacket does; the puffer has 14 degrees, the bomber 5.
- The lift of the wind on each square follows its shape with a delay of 8 thousandths of a second, as real air does; what brakes the cloth acts at once. Without the delay every small ripple was lifted as soon as it was there, and light silk shook faster than the pictures go. Flat pieces also have the weight of a folded hem.
- Coarse cloth keeps a little more distance from round things and from boxes, as much as its straight lines would cut into them. So the quick version in the preview does not let a ball look out.
- `round.ts` makes the surface: tubes for ropes, boards for planks, a finer closed skin for balloons (Catmull and Clark), and the bulges of quilting. Points say how far they are from the edge of their panel, and the fabric's shader stitches along it.

The quick version for the preview has fewer points a side, but ropes keep all of theirs, because things hang on them. A balloon has an even number of squares a side, so there is always a point at the bottom for its string. Clothes with few points keep more distance from the body, or knees would look out between them. `e2e/studio/cloth.spec.ts` compares the quick version of each set with the fine one.

## The mannequin (`cloth/person.ts`, `cloth/person.bin`)
The mesh, its joints and how much each point follows which bone come from [MakeHuman](https://github.com/makehumancommunity/makehuman), which gives its assets away under CC0 1.0. It is a mean of its shapes, its head was replaced by an egg, and chest and lap were smoothed.
Each point of the cloth finds the closest piece of its skin once a step, and treats it as a small flat wall that moves.

## The picture (`cloth/look.ts`, `cloth/weave.ts`)
- The net is made finer for the picture, so the solver can work with fewer points.
- Weaves, knits and grain are pictures of 64 by 64 threads that the graphics card makes once, with smaller copies for cloth that is far away. They hold how it leans, how deep it is, and which thread lies on top.
- Soft light comes from sixteen sides, each with its own small shadow map, so folds are dark inside. Light that goes from fold to fold takes on the colour of the cloth.
- Silk shines along its threads in its own colour, velvet at its edge, and thin cloth lets light through.
- Hems have a turned edge and stitches.
- A torn edge ends along a line of its own that wanders inside the last row of squares, with loose threads that stand out of it. `cloth/fray.ts` makes a small map of how close each place is to a tear, and the graphics card draws the rest. Frays says how long the threads are; leather has none.

## The player (`cloth/reel.ts`, `cloth/desk.ts`, `cloth/news.ts`)
The player does not step cloth picture by picture. A worker works the film out from its start and up to twelve seconds ahead, and sends every second step back: 16 bits for each coordinate, seven bytes a point. `Reel` keeps them, up to 48 MB on a touch device and 220 MB elsewhere, and shows the moment that belongs to the film's time, between two kept ones where needed. So the first pass, running back and playing again all show what an export shows: in a check of six setups no point was off by more than 0.011 mm at the steps that are kept.

- Where a step takes more than 11 ms, a quick cloth with 45 to 80 percent of the points along a side runs in front, and the fine one takes its place once it is far enough. Folds of the quick one differ a little. When the film stands still, the fine one is shown as soon as it is there.
- When even the quick one is behind, the newest moment is shown, and the mannequin stands where it stood at that moment. A scene is drawn without its cloth rather than not at all.
- A knob that is turned while the film plays lets the cloth go on from where it is. At the next pass, or when the film stands still, it is worked out from the start again.
- A finger that pulls, and a simulation that moves on while paused, start a cloth of their own from the moment that is seen.
- A worker that does not answer within 1.5 seconds is left alone, and the page does the work in small lots. If it answers later, it takes over. The player says when this is so, how far the cloth is, and when a mannequin could not be loaded or a cloth failed.

Milliseconds a step in Chrome on GitHub's machine, whose processor also draws the picture there, with the worker made twice as slow, fine and quick: hero in a cape 41.5 (3,355 points) and 8.6 (700), mannequin in a T-shirt 15.5 and 9.3, cloth over a ball 8 and 4.1, flag 3.2. With everything four times slower the hero takes 137 and 21, so there even the quick one is behind on the first pass and right on the next.

`e2e/studio/cloth-live.spec.ts` presses play on a page as large as a phone and looks for the cape, the person and movement: right away, after the film stood still, and with a worker that stays silent. Before this, the last of them showed nothing at all.

## In a 3D Scene (`render/scenes.ts`)
Wire a Cloth Simulation into `Cloth simulation` of a 3D Scene, and it is drawn there in every look, with torn edges and nets. A 3D Object has two outputs: `Thing` goes into the scene, `Solid` into the simulation, and then cloth falls on it right where it is seen. An object of which only `Solid` is wired holds cloth up and is not seen. Boxes, tubes, cones and prisms are a hair larger for cloth than they look (0.35 of the distance from point to point), because cloth goes round their corners in short straight pieces. A plane is a slab of 12 cm under what is seen of it. Ready-made scenes show it, among them Cloth over things in 3D, Rope bridge in 3D and Puffer jacket on a mannequin in 3D.

One moving picture of 640 by 360 on a machine without a graphics card (4 cores, everything in software), a sheet of 73 by 73 points over a box and a ball: Cloth Picture 450 ms, Realistic 461, Toon 174, Anime 130, Painted 644, one pass of Ray traced 453. The steps of the cloth itself take 8 ms and are the same in each.

## What people use cloth for
| Use | Here |
| --- | --- |
| Flag, banner, curtain, tablecloth, bedsheet, drape over a thing | Ready-made |
| Pillow, bean bag, foil balloon | Ready-made, sewn and filled |
| Cover pulled off a layer or a thing | Ready-made |
| Tears, rags, cloth that opens along a line | Ready-made, Tear Line |
| Dress, T-shirt, long sleeves, cape | Ready-made. A wider shirt has longer sleeves |
| Sail, tent roof, net | Ready-made |
| Trousers, jacket with collar and zip, puffer jacket | Ready-made. The zip is drawn as a seam |
| Pockets, buttons, belt, hood | Not yet |
| Clothes on somebody's own 3D model | Waits until a 3D Object can be a file |
| Rope, washing line, rope bridge, balloons on strings | Ready-made. A bridge can snap |
| Chain, a rope that kinks or is coiled, knots | Not yet. Needs a line of points that also turns round itself, and ropes that feel each other |
| Tent or bouncy castle out of many inflated parts | Not yet, more pieces are needed |
| A Tear Line drawn as a picture | Not yet. A Shape cuts today, and a line can wander |
| Skin, muscle, jelly, rubber | Not cloth. They keep their volume inside and need a soft body simulation of their own |
| Wet cloth, cloth that burns | Not yet. Needs the simulations of water and fire to touch this one |

## Known
- An MP4 out of Chrome on a computer with no graphics card can show small specks of an older picture on a background that stands still. They stay until the next key frame, which comes every 60 pictures. It was seen on GitHub's computers, where Chrome makes H.264 on the processor. A WebM of the same film has none, and what goes into the encoder is clean. It has not been seen on a computer with a graphics card, but nobody has looked for it there yet. The exporter was left as it is.
- A net is one sheet: wind and water push it as if it had no holes. Threads of a net cannot tear one by one.
- The upper edge of a sail gathers a little, because its squares get narrow there.
