# Shader nodes

Blender's shader node suite, inside the one node editor of the Video, Audio and Image studios. Same Add menu, same canvas,
wired to the nodes that are there already. No second editor. Source: Blender manual, Shading > Nodes (read page by page).

## How it is held
- `ColourNode.kind = 'shade'`, `op` = which Blender node, `ins` = its wires by input name, `opt` choices are ordinary dials with `names`.
- A wire is a node id, or `id:output` when it is not the first output. Works in `from`, `mask` and `ins`. `bare(ref)` gives the id.
- `from` of a shade node is always empty; `needs()` reads `ins`.
- Unwired inputs use their own dials: `s.<op>.<input>` (vectors and colours: `.x .y .z` / `.r .g .b`), so all can be keyframed and driven.
- `src/tools/video/shaders.ts`: the list (inputs, outputs, choices, GLSL). `shade.ts`: turns a wired group into ONE program.

## Why one program
Coordinates in half floats go blocky after scaling, and a texture for each output eats memory. So everything behind one wire
that leaves the shader nodes becomes one fragment shader (highp). Dials are uniforms: moving one never compiles again.
Pictures from ordinary nodes come in as textures. A height (Bump, Displacement, AO, Bevel) is worked out again beside the pixel
by calling the same code at another place. Repeat is a real loop. A Closure is a real function.

## The flat picture
- The picture is the surface. Material Output says what shape it has: Flat, Ball, Tube or Pillow. Normal, Fresnel, Layer Weight,
  Geometry, Camera Data and Texture Coordinate follow from that shape.
- Coordinates: X to the right, Y up, Z to the viewer. Generated/UV 0..1; Object and Position -1..1 on the short side.
- Lights are nodes (Light Output) wired into Material Output; none = one soft lamp and a plain studio room. World Output gives the room.
- Glass, Refraction, Transparent, Translucent, volumes: what is behind is the picture wired to Behind (or the clip itself).
- Rays do not bounce between things; reflections see only the World.

## Not the same as in Blender (say so in each node's help)
- Mesh data has no counterpart: Hair, Particle, Point and Volume Info, UV Map, Attribute, Color Attribute, Wireframe. They give sensible
  values for one flat sheet (e.g. Wireframe = the frame edge / a grid, Color Attribute = the clip's colour) and the help says so.
- Light Path: always a camera ray. Raycast/Shadow Raycast: follow the height only. Ray Portal: shows the picture from another place.
- Script (OSL): takes a GLSL expression. It runs only on the graphics card and can only give a colour. Its loops share 4096 rounds per pixel, lines with # are refused, and code that made the graphics card give up is not run again. Text nodes: text is one per picture, not per pixel; Value to String etc. feed Attribute names/menus only.

## Build notes
- Graph → `collapse()` (shade.ts) runs in the grader before the main loop: every wire that leaves shader nodes becomes one `kind:'shade'` node with
  `group` and `from` = the pictures it reads. The rest of the engine sees an ordinary node.
- Types: f value, v vector, c colour (linear inside), s shader (`struct Sh{c,t,h}`: light, what comes through, hole), l light, p picture, k closure, b bundle, t text.
- Picture → colour: sRGB to linear. Picture → value/vector: as it is. Colour out: linear to sRGB. Value/vector out: as it is (data, masks).
- Choices are baked into the source, sliders are uniforms. Colour ramp stops are dials, so they can be keyframed.
- Globals in GLSL: Q place in the picture, PO place on the surface, N0 its normal, VW towards the viewer, LN/LD/LC/LS/LV lights, TH thickness, AS aspect, TI time.
- Context functions: `fn(node, inputs)` is the code behind some inputs as a function, so it can be called at another place (Bump), for each light
  (Light Accumulation), again and again (Repeat) or from elsewhere (Closure). Text is worked out in TypeScript.
- The maths of the textures and of Map Range, Math and Mix was compared with Blender's own Cycles source (Apache License 2.0, Blender Foundation) and follows it, so the
  same settings give the same pattern. Reflections, glass and volumes are simpler than in Cycles: no rays are traced.
