# Sculpt Studio

Digital clay in the browser, at `/sculpt-studio`. All of it is in `src/tools/video/sculpt/`. It works the way sculptors know from other programs, with the site's own look, names, icons, alphas and materials. Nobody else's names stand on buttons or in search words, only a small "familiar if you know" line beside the two sets of keys.

## The engine (`core/`, C in WebAssembly with SIMD)
- `node core/build.mjs` makes `sculpt.wasm`, which is in the repository. It needs clang and wasm-ld, so nobody else does.
- A face has four corners, and the last is empty in a triangle. Faces lie in blocks of 256 and points in pieces of 512, sorted so that what is close on the clay is close in memory. A mark only looks at blocks it can reach, and only pieces that changed go to the graphics card.
- `mesh.c` holds the form, `brush.c` what each mark does, `levels.c` levels of detail, `remesh.c` the voxel skin, `dyna.c` triangles that get finer under the brush, `few.c` takes triangles out, `near.c` lays one form onto another, `bake.c` makes pictures for a coarse form out of a fine one, `ops.c` masks, groups, cuts and bends.
- `engine.ts` reads the memory without copying. Views on it are never kept, since it can grow with every call.
- All copies of a mark are gathered before the first one moves anything. So both sides stay the same to the last digit.

## What keeps it fast on weak devices
- A brush looks at each point once: `owners` in `mesh.c` lists the points of every block, and distances are worked out four at a time. Before, each point came up once for every face round it.
- After a mark, `freshen` goes through the faces of the blocks the brush has reached and adds their normals up at the points that moved. Only points at the rim go round their faces one by one. Boxes are made tight every eighth mark, and may be a little large in between, which changes nothing but how much is looked at.
- Smoothing looks up who is next to whom once, however often it goes round.
- `seen` gives blocks that face the eye and blocks that look away as a whole. The second half is only drawn when the picture stays, or when the card says that some of it shows (a hole, or from inside). It asks every eighth picture while something moves.
- Keeping a sculpt is done array by array with the page alive in between, and things that were not touched are not written anew. The larger the sculpt, the longer the hand has to rest first.
- Levels and things that are not in hand give back the room a stroke needs (40 bytes a point), and undo takes less where the device says it has little memory.
- `e2e/studio/sculpt-logic.spec.ts` holds the new ways against the slow ones: light and boxes after every brush, and that no face that looks at the eye is left out.

## The table (`desk.ts`), the hand (`hand.ts`) and the eye (`draw.ts`)
- The desk knows things, the brush and what was done. A stroke is kept as the points it touched, everything that changes the net as a whole copy.
- A level that nothing was done on since one came up to it goes back down without a trace. Without that, taking something back on a coarse level moved the points round it a little.
- The hand turns the pointer into marks, shapes over the picture, handles, parts and figures. It knows nothing about the page, so the tests in `e2e/studio/sculpt-logic.spec.ts` use the real one.
- The eye draws with a picture of a lit ball (`mats.ts`), which costs the same for every material. Groups, lines and masks come out of textures by the number of the face.

## Quads (`quad.ts`)
After "Instant Field-Aligned Meshes" (Jakob and others, 2015), written anew. Two fields are made smooth from coarse to fine: which way lines run, and where they cross. Points of the same crossing become one. Faces are then found by going round between the lines at each point, not by looking for circles of four. So what goes in closed comes out closed, also where lines are missing. Every face is parted from its middle, which leaves only faces with four corners. Mirrored, only the right half is worked out, with the lines held to the middle.

## Flat maps (`maps.ts`)
Faces grow together into pieces as long as they look about the same way and stay a sheet with one border. Each is laid flat by the 3D Studio's `mesh/uv.ts`, and they are packed by their outlines. The pictures look along the normals of the coarse form, both ways, and take the nearest place where that finds nothing.

## With the 3D Studio (`scenes.ts`, `dense.ts`)
Both keep projects in the same place (`media/vault.ts`), so a sculpt goes into a new scene and back without a file. Up to 24,000 faces it is an ordinary mesh there. Above that it is an asset of kind `mesh`: plain numbers beside the project, read by `dense.ts`.

## What it has
| Known elsewhere as | Here |
|---|---|
| Subtools | Things, in the shared list of `media/Tree.tsx` |
| Dynamic remeshing by dragging on nothing | Voxel Remesh, also as one skin out of several things that add, cut or keep |
| Automatic retopology | Quad Remesh |
| Dynamic tessellation | Live Detail |
| Subdivision levels, layers, morph targets | Detail levels, Sculpt layers, Go Back |
| Sphere skeletons | Figure from balls |
| Insert meshes and curve brushes | Set a Part, Tube, Strap, Row of Parts |
| Strands | Hair |
| Projecting pictures | Picture |
| Flat maps and baked maps | Flat map |

Not there yet: lines drawn by hand that a new net follows, editing single faces (the 3D Studio does that), and strokes over several things at once.

## State
- 2027-01-02: the tip of `sculpt-studio` is done and tested, and is what goes to main. It holds the speed work as well.
- Tests that ran on it, joined with `studio-3d` and main: `sculpt-logic` (18), types, build, in a real browser the sculpting, the figure, the phone, the kept sculpts, that a moving picture is the same dot for dot as a full one, the trial page, and the tests of the rest of the site. 21 of those fail in the same way on `studio-3d` with main and without the Sculpt Studio (`shell` 18, `desks` 1, `reopen` 2).
- Shared files it changes: `media/vault.ts` (slots for a studio's own names, `change`), `video/keep.ts` (one line for dense meshes), `registry/tools.tsx`, `media/HomeMenu.tsx`, the tool's icon and its names in six languages.
- Measured in Chrome on a test Mac whose processor was slowed down six times, 405,602 points, before and after: Standard about 10 and 25 pictures a second, Smooth 13 and 28, Snake Hook 5 and 12 (before its light was worked out once a picture). In the first seconds the page stopped 42 times before, 3 to 4 times now.
- Not measured yet: a real phone.
