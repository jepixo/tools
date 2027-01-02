# Renderer

One renderer for everything that has a shape in the Video Studio: cloth, water, fire, smoke and 3D objects. They stand in one scene, are lit by the same lamps, throw shadows on each other and show up in each other's reflections.
The goal: it looks good as soon as it is added, it is fast on a phone, and every detail can be opened later.

## The three looks
- **Toon**: light in steps, coloured shadows, a rim of light, ink lines that fade on what is only a few points thick. The lightest to draw. It makes the drawing cheaper, not the physics: a heavy simulation is as heavy as before and still needs baking.
- **Realistic**: real materials, soft shadows, light from all around, reflections. Live, while the film plays.
- **Ray traced**: follows light as it bounces. Also on a phone. It starts from the Realistic picture and gets cleaner for as long as nothing changes. An export takes as many passes as were asked for.

All three read the same scene. An empty scene has no floor. Shadows only fall on things that are there: a plane, a floor, a box, or something that stands in for what is in the footage and only catches shadows.

Two more are being tried (`anime.ts`, `paint.ts`), not in the studio yet:
- **Anime**: as an animator would draw it. Light is gathered in a picture of its own, evened out within each thing, and only then cut into flat shapes. Lines fade where a thing is only a few points thick in the picture, as in Toon: a rope far away would be all line, and flicker. How thick it is, is how much of the same surface lies around a point: smooth from picture to picture, and the same for ropes, fingers and folds. Lines swell, thin out and change a little with every drawing, and a drawing is held for two or three pictures. Everything in a drawing is from the one moment that it was made for (twelve a second), however late its picture comes: things, cloth, person and water. What flies fast is drawn long, but only solid things: cloth has a shape of its own in every moment. Fabric has no spot of light on it, only silk, foil, leather, metal and plastic do.
- **Painted**: every stroke has a place of its own on a thing and stays there. It follows folds, or the lines of equal light around a body. Its colour, size and thickness come from the light at its place.

All read the same scene. Changing the look changes no other setting.

## What it leaves alone
- It draws 3D things and nothing else. Footage, pictures, text and clip art stay flat layers and go through the studio exactly as before. A project without a Scene comes out the same to the last point and never loads the renderer: it is a file of its own that is fetched when the first Scene needs it. A test holds both.
- What a Scene gives is a picture with see-through parts (premultiplied, like every node's), so blending, colour grading and effects go on top of it as on any layer.
- Its picture is kept. When only a grade or an effect above it changes, nothing in 3D is drawn again. While a ray traced picture gets cleaner, each cleaner version is handed on, a few times a second, so the nodes above always work on the newest one.
- Time for a picture while playing: the scene gets about half of it, the rest belongs to the grade, the effects and the film itself. When it does not fit, the scene makes a smaller picture before anything else is dropped.
- Later, not now: a clip as the skin of a real 3D shape. `Stuff` has room for a picture, and then it catches and throws shadows like any thing.

## How they share work
1. **The first look.** All things are drawn the usual way into a few textures: which way each point faces, how far it is, its colour, its material, which thing it is. All three looks start here. Ray tracing saves its first and most expensive ray like this, and sees threads and creases as fine as the live picture.
2. **Light.** Realistic and Toon ask shadow maps. Ray traced follows rays. Lamps, surroundings and materials are the same code (`render/light.ts`).
3. **The finish.** The same step from light to screen for all, so that a thing keeps its colours when the look is changed.

## What makes ray tracing work on a phone
- **Tiles with a clock.** A pass is cut into tiles. After each one we ask the graphics card how long it took, and the next one is made larger or smaller, so that no step holds the phone for longer than about 12 ms while a finger is on it, or 30 ms at rest. That also keeps the browser from stopping the graphics card. (Blender had tiles for memory, here they are for time.)
- **Pause and carry on.** What was gathered stays in a texture. A new camera, lamp or moment starts anew, a pause does not.
- **Few rays, spread well.** Each point takes its rays from a sequence that fills all directions evenly (Sobol with Owen's scrambling, in the form of Burley 2020), and starts it at another place than its neighbours.
- **Cleaning.** Light is cleaned apart from colour, over points that lie on the same surface (edge-avoiding à-trous, Dammertz and others 2010). The more passes there are, the less it does, and in the end nothing.
- **Only where it is needed.** Points that have settled are left out of later passes.
- **Light looked for on purpose.** Every bounce asks one lamp and the bright parts of the surroundings, instead of hoping to hit them.
- **Half the numbers.** The boxes of the tree are kept in half floats, rounded outward. That is a quarter of what the graphics card has to fetch compared to a tree in full floats with room to spare.
- **No stack.** Each box knows where to go on when the ray hits it and when it misses, for six directions. Shaders on phones are slow with arrays that they index themselves.
- **Shapes that move.** Cloth keeps its net, so its tree is built once and only its boxes are made to fit each frame. It is built anew when cloth tears or when the boxes have grown too much.

Playing the film with ray tracing on shows the Realistic picture, with traced shadows and reflections where the device has time for them. Standing still, or exporting, traces everything.

## WebGL2 or WebGPU
WebGL2, for all of it, first.
- The studio's node graph writes GLSL, and so do fire, water and cloth. WebGPU has a language of its own, so all of them would need a second copy, and every picture would have to go from one to the other.
- WebGPU has compute shaders, which suit rays. It has no access to ray tracing hardware. Chrome on Android has it since version 121 for ARM and Qualcomm graphics (Android 12 and up), Safari since iOS 26, Firefox on Android not yet (WebGPU's own status page, read December 2026).
- So the tree and the rays live in files of their own (`tree.ts`, `trace.ts`). If numbers from real phones say that WebGPU is worth it, only those two get a second version.

## Speed, measured
On Joel's phone (Mali-G610 MC6, 630 × 773 points, a cloth of 18,000 triangles over a ball, five things and a floor), December 27, 2026, the first version. Pictures a second:

| | only the view moves | everything moves |
|---|---|---|
| Toon | 54 | 48 |
| Realistic | 24 | 22 |
| Ray traced, one pass | 13 | 11 |

A clean ray traced picture took 2.2 s, and fitting the boxes for rays 9.3 ms. That everything may move costs little, so the time goes into light for each point.
Where it goes in Realistic (without a graphics chip, so only good for comparing parts): cloth up close first, then the soft edges of lamp shadows, then rays for mirrors and glass, then the floor. What was done about it:
- Soft edges of lamp shadows are worked out at half the size, together with light from around. Only points along an edge look again for themselves.
- Phones ask every second side of the sky in each point and even it out with their neighbours.
- Every block of four by four points asks in all directions once, and it is evened out with weights of one, two, one at steps of one and two, which leaves nothing of such a pattern. After that, steps of four and eight even out the many faint edges of the 16 sides, but only between points that get about as much light, so what is dark because something stands close stays so. Neighbours count when they lie in the same plane. Comparing only how far away they are left slanting lines on floors.
- Balls have no triangles for rays. They are worked out, which is quicker and rounder.
- What is seen in a mirror looks at a shadow once instead of 28 times.
- What stands closest is drawn first, floors last.
- A mirror that hardly shows (paint seen from the front) is not followed on phones.

Together less than half of the work was left on the machine without a chip (538 to 221 ms with the coarser cloth that phones get). The phone has to say what that is worth there.

## What a phone's chip likes
A phone draws in small tiles, and every trip between its memory and a tile costs more than what is worked out there.
- One pass is better than two. Toon writes the picture and what its lines need in one go.
- A pass that covers everything says so first (`invalidateFramebuffer`), so the old picture is not fetched. Depths that nobody needs again are not written back.
- Nothing is begun, left for another pass, and gone on with. Maps, trees and small pictures come first, then the picture.
- It is the number of commands that costs, more than the points, because each is checked and passed on by another part of the browser. So what a scene has in common is sent once for all things (`Gpu.each`), and a program is only told what it does not know yet (`Spot.had`). A world of 60 blocks went from 6,800 commands a picture to 900.
- A program holds only what its scene uses. Clouds, flames and see-through things have versions of their own.
- While a film plays on a phone, what metal and glass show comes from a picture of half the width and height, so a quarter of the rays. Standing still and in exports every point has its own.

## Measuring it
- Software drawing says nothing about a phone. A change that was three times faster there was barely faster on one.
- GitHub's Macs have a real chip that works in tiles. Old and new take turns there, several times each.
- On a phone the same, with rests, and with one picture that never changes at the start, in between and at the end. It shows how much the phone itself slows down when it gets warm.
- Dec 28, on such a Mac, that morning's version against the one after these changes, pictures a second, view moves and everything moves: Toon 92 to 96 and 88 to 91, Anime 38 to 66 and 39 to 58, Realistic 75 to 76 and 40 to 61, Painted 50 to 49 and 35 to 37, light through glass 35 to 72.

- Dec 28, on a phone with a Mali-G610 MC6, in the studio's own preview at 1280x720, Realistic, pictures a second. The first column is an earlier build of the same day, the second the one without two copies that every finished picture made on its way to the screen:

| Scene | first play | again from the cache |
|---|---|---|
| Hero in a cape | 21 to 21 | 45 to 53 |
| Pillow | 19 to 30 | 40 to 55 |
| Over a box and ball | 16 to 19 | 38 to 48 |
| Bean bag | 18 to 23 | 37 to 54 |
| Flag | 30 | 53 |
| T-shirt | 26 to 27 | 43 to 44 |

An empty scene went from 34 to 60, which is what the screen shows at most (61 without any scene). A picture on its way to the screen took 5.8 ms before and 3.5 ms after. From start to end the phone kept its speed (28, 28, 29). So copies between passes cost a phone more than what is drawn, and there is nothing fixed left to save.

## Fire in a scene
The flames are drawn on top of the picture, up to the closest thing at each point. Their light becomes a lamp. What mirrors them sees a small picture of the fire that stands upright where it burns and always looks at who looks at it.

## Light that glass and metal gather
`focus.ts`. Seen from each lamp, a grid of rays goes to every thing of glass or bare metal, and each is followed until it lands. There it leaves a soft patch that is as wide as the gap to its neighbours and as bright as its light is then spread. All patches are added up in a map that lies on the scene like a shadow map, so whatever is lit only needs one look more. Realistic keeps the map until something moves. Ray traced makes one for each pass with other rays, and the patches get smaller from pass to pass, so lines get sharper without grain (progressive photon maps, Hachisuka and others, 2008). Standing still and in exports there are twice as many rays each way as while the film plays. The map starts at the lamp and not at the eye: light that comes through water outside of the picture lands in it all the same.
Ray traced takes this light out before it takes out grain, and puts it back after, as it does with the colours of things. Behind glass and water, grain is taken out by what lies there and not by the surface in front of it. Without either, 32 passes showed a blur where there are lines and a box on the ground.
For the rainbow, a red and a violet ray are followed, and all colours in between land between the two. Dials on 3D Scene: Light gathered by glass, Rainbow.

## How the others plug in
A thing gives the renderer up to three answers. Names and shapes of the data: `render/scene.ts`.
| | first look | rays that hit it | light that passes or comes from it |
|---|---|---|---|
| Object | its net | tree | |
| Cloth | its fine net | tree over the coarser net, fitted each frame | through and sheer |
| Water | one ray a point through its cubes | the same steps with fewer looks | bends it, takes colour |
| Fire, smoke | its own rays, which stop at the depth of the first look | a short walk through its cubes | the box of light darkens what lies behind smoke; the flames are gathered into eight lamps |

Everything in a scene has to live in one graphics context, because textures cannot go from one to another. The solvers of fire, water and cloth already take the `Card` they work on, so a scene makes them on its own. Fire, Water and Cloth Picture keep working without a scene, as they do now.

### Shadows of smoke
For each lamp a small picture is drawn from the lamp through the box of smoke: how thick the smoke is in all, and between which depths it stands (`blaze.ts` `VEILS`). A place on a thing asks it once for each lamp (`veil` in `light.ts`), so Toon, Anime, Realistic, Painted and Ray traced all get the same shadow, and a thing inside the smoke only gets what stands before it. Scenes without smoke use programs that know nothing of it (`Gpu.with`). The light of the flames themselves is not asked: the smoke has held it back already. The other way round, the light in the box of smoke asks the maps of the lamps whether a thing stands in between (`Look.hidden`).

### White water
The water makes its foam, drops and bubbles itself (`water/foam.ts`). In a scene `froth.ts` finds where they are (`LIES`: which points of the picture show the surface of the water, and how much foam lies there), lets the water draw its drops, and lights both with the lamps, shadows and surroundings of the scene (`LIT_FOAM`). It lies over the finished picture, so nothing mirrors it. Drawn looks get flat shapes with a firm border.

### Water in a tank
Water ends at the sides of its box, and with nothing round it that reads as a block of jelly. The ready-made splash stands in a tank: bars along the edges and a slab. Its glass is not a thing of its own. Against water clear glass is not seen, and drawn glass shows only what is not clear behind it, so it would hide the water.

In a corner waves from both sides meet and climb highest, about four times as high as in the open. That is real, so the drop is only as large as the tank can hold.

In Toon and Anime water and glass show the finished drawing behind them, a little aside. What stands in front of them is in that drawing too. Where the look aside meets something closer it goes straight on instead (`later.ts` `ASIDE`). Closer means on the outer side of the surface too: a thing on the bottom of a pool can be closer to the eye than water farther back. For glass the look goes to one place, as in a ball. In water it follows the bent way to the first thing that the drawing shows there (`sunk`), so a thing on the bottom is lifted a little and shows once. Its colour fades with the dial for how quickly water takes it (`dyed`), so clear water is clear in every look. The ready-made splash has clear water over grey tiles: a pale floor makes everything milky, because the light that the waves gather is white on white, and the lines between tiles show how the water moves. Where the way passes behind something, nobody has drawn what is there: it takes what is seen next to it.
- The net of water knows at each corner which way the surface faces, from its own cube. For a still, an export and a traced picture the corners that hang together agree on it (`even`), or lines seen through a stream get teeth. Not over an edge, like that of a tank, and not while a film plays.
- Rays meet a net with half as many points each way. It needs a layer of air all around, or it is open where the water stands at a side of its box, and light leaves there without being bent: the water then looks pale in the preview and blue in an export. And where it lies further in than the net that is drawn, the first surface that a ray meets is the way in, not the way out.
- A picture for an export is never one that the preview drew (`Out.whole`).

### On a tracked film
A 3D Scene has an input `Stands on`. Wire a Place of a Tracker into it and the scene stands there, seen through the camera of the film: `follow.ts` works out where that camera is, which way it looks and how much it sees, in thirteen numbers, and writes them onto the node for that moment (`FILMED`). `Eye.full` hands them to everything that asks for the camera, so things, water, cloth, fire, foam and smoke all follow without knowing. The floor of the scene is the ground of the Place, and the Place is as wide as the space that the scene shows.
- A film that is moved, turned or enlarged on the canvas looks past the middle of its picture. The matrix of the camera and the rays know that. Foam and smoke take it for a small shift, so they are only exact for a film that is centred.
- `render/onfilm.ts` puts ready-made scenes there with one button of the Tracker. What was their floor only catches shadows then.
- The light does not know the film yet: turn the surroundings by hand to where the sun stands.

### Firelight in Toon and Anime
The light of flames is laid over the finished drawing (`blaze.ts` `POOL`). On stones, logs and figures it falls in rings with firm borders. On what is wide and even, like a floor, a wall or a box larger than the fire, it is a soft glow that fades out, because a ring that runs over a floor with every flicker is all one looks at. `Firelight on the floor` on the 3D Scene brings the rings back.

How far it reaches and where it comes from follow the flames within two seconds, so borders stand still. Flicker only changes how bright it is, by about a tenth. Both are worked out on the graphics chip once for each step of the fire (`CALM`), so a picture is the same from the start, from the cache and in an export. Lamps and the sun are not touched, nor is any scene without fire.

### Painted flames, smoke and spray
They have no surface that strokes could stay on, so their layer is painted by itself (`Painted.over`): strokes at places spread over the picture take colour and thickness from the layer, lie along its streaks, and are laid anew twelve times a second.

### Patches of gathered light
What a patch brings is judged by all that its ray carries, not by how bright it is after being blurred: under a soft lamp each is very faint, and there are a hundred thousand of them. Where they are blurred further than they lie apart, one in 4, 16 or more stands for its neighbours, and one white patch for all colours. Pictures that are kept add them up in full numbers where the graphics card can do that. Each patch is as slanted as what it lands on, so that the test for how deep it lies holds at its edges too.

### Exports of glass and water
Everything shines when it is seen from the side, and at the outline of a fold that sliver is far thinner than a point. A point that is only partly covered is lit past the edge of its triangle, so it took that shine for all of it: light specks on cloth. Now nothing counts as seen from further aside than the surface turns within one point (`lit`, `nv`). A large ball keeps its rim. Specks along seams were something else: gaps between pieces with the body behind.

Edges that are seen through water or in a mirror are found by rays, so the usual smoothing of edges does not know them. An export in Realistic with such things is drawn at twice the size and made smaller (`Ask.fine`). The preview is not.

One such picture can keep a graphics chip busy for seconds, and then the browser takes the chip away and everything turns black. That happened on a Mac with the tank at 1280 wide. So whatever follows rays is drawn in sixteen pieces there, and the chip is let go after each.


## Light from thing to thing
`bounce.ts`, `cards.ts`. In Realistic, light goes on from whatever it lands on: a red wall colours the floor, a neon sign lights the room. The dial is `Light from thing to thing` on the 3D Scene. It is on in new scenes, and a project that does not know the dial comes out exactly as before.
- Every thing has a small card for each of its sides with the light that lands there. When something changes they are filled in two rounds on a phone, three while a film plays elsewhere, and four standing still. Each round lights the next, so light bounces more than once.
- Rays start from a picture of half the size, in directions that are the same in every picture, so nothing flickers. What they meet is looked up on the cards. Grain is taken out with the colour, the way a surface faces and its distance as a guide (Dammertz and others, 2010).
- What glows is known by 256 places, spread over its skin by area. Each point weighs 32 of them (a phone 16) without asking for shadows, takes one by its weight, and follows one ray to it (Talbot and others, 2005).
- There are no probes in a grid, because there are patents on the good ways to do that.

## Particles
`swarm/`. The node 3D Particles goes into a 3D Scene, up to four of them, and each can begin where another ends or along its way.
- Where they are, how fast and how old is in three textures, and the graphics chip moves them on, 60 steps a second. So they come out the same whichever way one gets to a moment.
- Forces are the Fire Force nodes, shapes the Fire Shape nodes. They also begin on a thing, on the cloth or in the flames, fly in the air of the fire, and float on water or splash into it.
- They meet things by the same rays as light does (`tree.ts`).
- Soft ones are laid over each other without being sorted (McGuire and Bavoil, 2013). As Things they are one net with everybody else, so light, shadows, mirrors and every look know them. Soft ones pass through each other.
- Solid ones (balls, cubes, any net) rest on what they touch with their whole size, found as the closest point of the nets through the ray tree, and push each other apart, up to 1,200 of them. "When two of them meet" turns that off.
- `hear.ts`: the number node Sound follows how loud the film is, in all, in the bass, the middle or the highs, and can move any dial.

## Dense nets
`fine.ts`, `fine.worker.ts`. From 150,000 triangles on, a net is cut into pieces beside the page, and groups of pieces are thinned to half, again and again. Where a group ends nothing is taken away, so pieces of different fineness fit without a gap (after Karis and others, Nanite, 2021). Cutting and thinning is done by meshoptimizer (MIT).
- For each view those pieces are taken that are off by less than a point of the screen. What counts is the shape and also how far the light on it changes, or small bumps would go dull long before the outline moves.
- Shadow maps only ask for the shape. Rays and light from the sky use one coarse net of 16,000, drawn in by as much as it is off, or places on the fine one would lie inside it and turn dark.
- The pieces of a view go to the chip as one row of triangles and one call, and while the camera moves a choice serves up to four pictures. On the Mali-G610 (Jan 2, 2027) 1 million triangles took 32.7 ms a picture without and 23.8 with it, 360,000 took 26.6 and 26.4.
- 2 million triangles took 14 s to cut on the machine without a chip, and 137,000 to 428,000 are drawn, by how close one is. Until it is cut, and while somebody works on it, all of it is drawn.

## Games and live shows
No picture there is ever shown twice, so nothing is kept, and what nobody sees is left out. That holds wherever the engine plays with `every` off (`Ask.swift`).
- What has stood still for 12 pictures is drawn into the shadow maps once and kept. What moves is drawn for each picture over a copy of that, into all 16 sides of the sky with one call.
- A single lamp gets the whole shadow map and not a quarter of it. In a world wider than 24 metres the maps of the sun and the sky lie around where one looks. They only ever move by whole points, and nothing in them depends on how fast pictures come, or edges would crawl and flicker. Lamps that stand somewhere always see the whole scene.
- When the maps have gone along, four sides of the sky are made anew for each picture until all have followed.
- If the picture is smaller than where it is shown, edges are drawn a little harder first. How small it gets is for the game to say (`engine.quality`).
- In every look and always: what is out of sight is not handed to the graphics chip, neither for the picture nor for a shadow map.
- In a world of 60 blocks that was 2.39 million triangles a picture before and 0.41 to 0.49 after.

What a web page cannot have and an app of its own could: chips' own tile memory between passes, mesh shaders, hardware rays, and being told how warm the phone is.

## Nodes
- **Scene**: takes things (simulations and objects), lamps, surroundings and the camera, and gives the picture. Look is a choice on it.
- **Object**: ball, box, tube, ring, cone, cloth stand, or a file (glTF, OBJ). It is also a Solid, so the same ball can catch cloth and be seen.
- **Material**: what it is made of. Ready-made: clay, plastic, car paint, steel, gold, glass, rubber, skin, wood, fabric. Every input takes other nodes, as Fire Colours do.
- **Surroundings**: photo studio, daylight, evening, night city, or made from the clip under it, so that things match the footage.
- Lamps and the camera are those of fire. A lamp gets a size, which decides how soft its shadow is.

Ready-made scenes are one group with these dials: **Look**, **Light** (how bright), **Softness** (of shadows), **Turn** (where the light comes from), **Surroundings**. With Toon, Softness and Surroundings make room for **Steps** and **Ink**. Under Details: passes, bounces, cleaning.

## Order
1. Scene, materials, lamps, surroundings, first look.
2. Realistic with cloth and objects.
3. Toon.
4. Tree and rays, tiles, cleaning.
5. A page that shows and measures all three on a phone. What it says decides what comes next.
6. Fire, smoke and water in the same scene.
7. Nodes in the studio. Tests: a project without a scene is untouched, a change of grade draws no scene, and the speed of the preview with a grade and two effects on top.

## Where the ideas come from
Read, not copied. No code of Blender is in here: Eevee and Blender are under the GPL. Cycles is under the Apache License 2.0, but nothing was taken from it either.
- What Eevee does since 4.2 (release notes): rays through what is on the screen, with probes where that ends; soft shadows by looking several times into a shadow map.
- What Cycles does (manual): a sequence that spreads rays, passes until noise is low enough, cleaning with colour and direction as a guide.
- Papers: Dammertz and others 2010 (cleaning); Burley 2020 (sequence); Heitz 2018 (rays off rough surfaces); Estevez and Kulla 2017 (cloth's soft shine); Veach 1997 (weighing lamps against bounces).
- Left out on purpose, because there are patents on them: reusing light samples between neighbours (ReSTIR) and cleaning steered by variance over time.

## Look out
- Chrome draws nothing when a sampler finds no picture of its own kind. Always bind one.
- Sixteen textures is all a shader may read. A scene only puts in the code of what is in it.
- Speeds are only true when measured on a real device. The machines that build this have no graphics chip.
- Dec 28, on a phone (Mali-G610, 1280 by 720): the same scene ran at 54 with the quick cloth and at 31 with the fine one, so points cost there. While a film plays, a phone now draws a sheet with the points that move, each put onto the smooth surface, and not with four times as many. Which points make a triangle goes to the graphics chip once, not with every picture.

## Open

- Water's WebGPU engine: its saved moments (a jump back) are not checked on a real graphics chip yet. Those of the WebGL engine are.
- Exports of Realistic in 16 pieces are not checked on a Mac yet, where one frame in one go had lost the graphics chip.
- A scene that stands on a Tracker takes its light from the scene, not from the film: it is turned by hand.
- A few light points stay on creases of cloth, and seams need the lap of the newest cloth.
