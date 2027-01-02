# Studio tests

- `npm run test:e2e` runs everything except the slow tests.
- `npm run test:stress` runs the slow ones: films of 3, 5 and 8 hours, files of 800 MB. The 8 hours need 60 GB free on the drive, though the file takes far less.
- `npm run test:e2e -- studio/nodes -g sideways` runs a few of them.

On GitHub both run from `.github/workflows/e2e.yml`.

| File | What it checks |
| --- | --- |
| `films` | Opening, playing and jumping in long and large films |
| `hours` | Films of 5 and 8 hours with films, texts, keyframes, keying and graphs on top |
| `exports` | Finished films, sound files and GIFs, measured after they are made |
| `projects` | Saving by itself, one kind of project file for every studio, older design files, moving between the studios |
| `games` | The Game Studio: kinds of game, playing, painting a level, scripts |
| `game-logic`, `fall-logic`, `paths-logic` | Scripts, rules, physics and ways round walls without a browser |
| `desks` | The image, vector, PDF and office studios: projects that save by themselves, one design in several tabs, older work brought over, files from the home page |
| `nodes` | The node graph of a layer: wiring, undo, effects, keyframes |
| `graph` | The rules of a graph without the page, with hundreds of made-up graphs |
| `graph-ui` | The graph editor: buttons, menus, wires, keys, fingers |
| `shader` | Shader nodes: adding, wires, colour stops, code, keyframes, saving |
| `pictures` | The picture every effect, slider and merge makes, in the player and in the export |
| `daw` | The audio studio while it plays: other presets, which track has which instrument, a part changed in its bar |
| `making` | Music made by hand: notes, steps, playing in, launching patterns, wiring, own sounds, MIDI, the other modes, the video studio and back |
| `synth-logic` | The sound engine by itself: pitch, time, levels, clicks, every instrument, preset and effect |
| `library` | Every sound of the library: silence, clipping, clicks, and that it goes round without a seam |
| `songs` | The finished songs, and clips that are worked out ahead |
| `ahead` | Big songs on devices that cannot keep up: made ahead of the playhead, jumps, changes, loops, long recordings, little memory. The kinds of sounds in the Library on a phone |
| `lines` | Timelines inside timelines: making, opening, taking apart, saving, the finished film, 14 deep |
| `old` | Films from old cameras and editors: DivX, Xvid, ProRes, ADPCM sound |
| `shell` | The page around a studio: full screen, panels, menus |
| `heavy` | Slow ones: 128 nodes, 300 clips with a graph each, graphs by chance |
| `texts` | Texts: looks, movement, effects |
| `drawings` | Design files, pictures and effects inside a drawing |
| `office` | Word, Excel and PowerPoint files: opening, changing, presenting, and what is in the file that goes out |
| `clips` | The rules of clips without the page: starting from where a layer is, waiting, Override, backwards, Next, older files |
| `clips-ui` | Clips in the Timeline, on a click, while presenting, and in the file |
| `states` | The rules of the state graph without the page: arrows, waiting, Override, Next, Back, routers, variables, splits, and that pages without a graph run as before |
| `states-ui` | The state graph in a real slideshow: mouse, keys, Tab and Enter, pen, three sizes |
| `fire` | Fire and smoke: they burn, are the same every time, take keyframes and other colours, burn a layer in its own shape, bake and save |
| `particles` | Particles in a 3D Scene: falling, landing, bursting, shadows, and the Sound number |
| `solver` | 3D tracking, on a made-up camera path with a known answer |
| `audio` | Mixer, sends, automation, plug-ins, clips |
| `touch` | Scrubbing, swiping and menus with a finger |
| `together` | One project in several tabs: both edit, each undoes their own, files, timelines and drawings arrive, one tab closes and the other goes on |

Most run at three sizes: desktop, phone upright, phone sideways.

Helpers: `kit.ts` opens a studio and reads it from inside (`window.S()` the video, `window.A()` the sound). `films.ts` makes the test films, so nothing is downloaded. `sound.ts` measures level, pitch and loudness. `files.ts` saves a project as a file. `designs.ts` opens a design studio and reads what is drawn.

`node e2e/studio/phone-speed.mjs <address> <how many times slower> [song]` plays the finished songs start to end in a browser held back to the speed of a phone and counts the sound that is lost. It needs Linux and root, so it does not run on GitHub.
