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
| `projects` | Saving by itself, project files, moving between the studios |
| `nodes` | The node graph of a layer: wiring, undo, effects, keyframes |
| `graph` | The rules of a graph without the page, with hundreds of made-up graphs |
| `graph-ui` | The graph editor: buttons, menus, wires, keys, fingers |
| `pictures` | The picture every effect, slider and merge makes, in the player and in the export |
| `lines` | Timelines inside timelines: making, opening, taking apart, saving, the finished film, 14 deep |
| `old` | Films from old cameras and editors: DivX, Xvid, ProRes, ADPCM sound |
| `shell` | The page around a studio: full screen, panels, menus |
| `heavy` | Slow ones: 128 nodes, 300 clips with a graph each, graphs by chance |
| `texts` | Texts: looks, movement, effects |
| `drawings` | Design files, pictures and effects inside a drawing |
| `solver` | 3D tracking, on a made-up camera path with a known answer |
| `audio` | Mixer, sends, automation, plug-ins, clips |
| `touch` | Scrubbing, swiping and menus with a finger |
| `together` | One project in several tabs: both edit, each undoes their own, files, timelines and drawings arrive, one tab closes and the other goes on |

Most run at three sizes: desktop, phone upright, phone sideways.

Helpers: `kit.ts` opens a studio and reads it from inside (`window.S()` the video, `window.A()` the sound). `films.ts` makes the test films, so nothing is downloaded. `sound.ts` measures level, pitch and loudness. `files.ts` saves a project as a file.
