# Cloth and sewing patterns: where it stands, and what waits

Branch `pattern-cloth` holds everything: `cloth` and `pattern-page` are merged into it.

## There now
- Pattern pages on the shared canvas: pieces from the pen, seams, darts, folds, mirrored pairs, lengths, elastic, DXF import. Code in `src/studio/pattern/`.
- A pattern is worn in Video Studio through the Pattern node (`src/tools/video/cloth/paper.ts` reads the page, `own.ts` makes cloth of it).
- Pockets sewn onto a piece, lines that a piece is folded over at, collars in one tap (shirt, wide, standing), a lining that makes a piece stiff, and rows of stitches (`src/studio/pattern/layers.ts`).

## How collars and pockets work
- Every point has a `sheet`. `rels` in `ropes.ts` says on which side of another sheet it stays, `cloth.c pair()` keeps to that.
- A collar is `carried`: it stands on the neckline until everything is sewn, is turned over by 110 degrees, and is then let go (`solver.ts carry`). Each point stands above the closest place of its lower edge. Do not go by x alone, or the points of the collar fall together.
- A pocket is held by stitches with three points (`thirds`), from the beginning on (`onto`).

## Waits, in this order
1. Clip: a puffer and a shirt with collar and chest pocket, both drawn on the canvas.
2. Zip: a kind of seam. `Seam.zip`, a dial for how far it is closed, and stitches beyond that get `ss = -1` (the core already lets those go and follows them). Teeth drawn in the fabric's shader, from the place on the pattern.
3. Buttons: a seam that holds only at points. Cuffs and a hood in one tap, with `around()` in `layers.ts`.
4. Embroidery, prints and patches: drawings on a piece become a picture in the places of the pattern (`flat`). Needs from the renderer: colour, height and the direction of the thread in each point.
5. Notches, thread direction, seam allowance, printing in true size, sizes.
6. Ready-made garments with pockets: `drawnOut` in `paper.ts` does not write `on` and `open` yet.

## To ask Joel
- May a dropped .dxf open by itself? It needs `src/studio/io/files.ts`.
- Should the arrow keys move a picked point?
