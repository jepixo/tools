# The Billblaze design language

What Billblaze looks like, how it moves, and where each piece lives here. Sources: the Dart code in `../billblaze`, the source of the Flutter packages it uses, and the live app at billblaze.web.app. Numbers marked "from source" were read in the code. The rest were matched by eye against the live app.

## The idea in five lines

1. **Everything is an object.** White paper, ink outline, hard shadow at an offset. No soft shadows, no gradients in the interface.
2. **Buttons are two layers.** A face sits up and left of its base. Pressing it closes the gap.
3. **Grey wells hold white things.** Lists, inputs and trays are sunk grey; the items in them are white capsules.
4. **A dashed grid runs underneath.** Grey on the left, green on the right. In Studio it is the canvas itself and pans with the pages.
5. **Motion is short, then playful.** 100 to 300 ms for work. Elastic only for things you summon, such as the pie menu.

## Colour

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#fff` | Cards, button faces, thumbs |
| `--well` | `#eaeaea` | Inputs, trays, switch tracks |
| `--ink` | `#293132` | Outlines, text, shadows, the nav strip |
| `--green` | `#4caf50` | Brand, button bases, right half of the canvas |
| `--yellow` | `#f9dc5c` | Table tab, rotate handle, hover |
| `--coral` | `#e94f37` | Style tab, snapping guides, PDF tools |
| `--blue` | `#2196f3` | Fields, focus ring, audio tools |
| `--lavender` | `#a594f9` | Picture tab, image tools |
| `--red` | `#d62828` | Destructive |

Picker swatches (`againPalette`, from source) also include cocoa `#1c110a`, slate `#6279b8`, navy `#083d77`, wine `#931f1d`, amber `#f6ae2d`, plum `#401f3e` and violet `#9d75cb`. Colour marks a kind of thing. It is never decoration.

## Type

| Face | Use |
|---|---|
| Lexend | All interface text. Weight 500 to 700, tracking slightly negative |
| Bungee | Tabs and section pills, 11 to 12 px |
| Abril Fatface | Logo and big home title |
| Press Start 2P | Pixel titles: TOOLS, RECENT, counters |
| Silkscreen, League Spartan, Mitr, Redacted Script | Offered as document fonts |

Titles type themselves at 100 ms a character with a `_` cursor, pause for 20 to 30 s, then retype in another face.

## Shape

| Part | Outline | Radius | Shadow |
|---|---|---|---|
| Button | 1 to 1.3 px | 8 to 12, or round | base offset 2 to 5 px |
| Card | 1.5 to 2 px | 20 to 30 | hard ink, 5 px |
| Well | none | 15 to 25 | none |
| List item | 1.2 px on hover | capsule | none |
| Section pill | 1.3 px | capsule | none |

Grid lines are dashed 5 on, 5 off, at low opacity.

## Motion

| Piece | Behaviour | Here |
|---|---|---|
| Elevated button | Face travels onto its base in 100 ms, held 50 ms on release | `Elevated` |
| Dashed border | Marches forever: `[30,10]` 5.5 s for frames, `[15,10]` 1 s on the active tab | `DashBorder` |
| Property deck (`appinio_swiper` 2.1.1) | One card behind at (4,4), loops, 220 ms. Rotates about the grab point, and the other way when held by its lower half | `SwiperDeck` |
| Dual switch (`animated_toggle_switch`) | 400 ms ease-in-out-expo, outlined white thumb carrying an icon | `DualSwitch` |
| Pie menu | Bursts over 1 s elastic-out, fades in 250 ms. Items grow to 1.2 on hover, squash to 0.95 and tilt on press | `PieButton` |
| Context menu | Scales 0.8 to 1 in 60 ms from the corner nearest the pointer | `ContextMenu` |
| Tooltip | Instant. White, 1 px outline, radius 8 | `TooltipHost`, `data-tip` |
| Balloon slider | A balloon rises from the thumb and lags behind the drag, leaning as it goes | `BalloonSlider` |
| Nav strip | 59 px ink strip. The 76 px button floats with its centre 21 px outside it, a clear gap all round. On a change it dives behind the strip and surfaces at the new item, 300 ms ease-out. Tooltip is an ink pill below the icon. Base is green on Home, ink elsewhere | `NavStrip` |
| Numbers | Each digit rolls | `RollingNumber` |
| Toast | Dark while busy, then turns green or red | `toast`, `withToast` |
| Loading | Newton's cradle | `Cradle` |
| Entrances | 3 px of travel, 150 ms | `FadeIn` |

With "reduce motion" on, travel and looping stop and state changes are immediate.

## What changed from Billblaze, on purpose

- **The list format is gone.** Tables cover it. Lists in imported `.bbc` files become groups.
- **The middle is pages.** The item list became the Layers tab. Pages sit on an infinite canvas over the two-tone grid.
- **The label pills moved** from the bottom right to the Fields tab.
- **Tools sit in a rack at the bottom**, and change with the PDF, Image or Vector workspace.

## Rules for new screens

- Use the pieces in `src/ui`. If one is missing, add it there, not in a screen.
- One shadow per stack. A box inside a shadowed card is flat: use a grey well or a plain outline. Only real buttons keep their base.
- One green button per screen. It is the thing people came to do.
- Never set text on green in white below 18 px. Use ink.
- Let labels size their container. Text in Tamil, Malayalam and German runs long.
- Every icon button has an `aria-label` and a `data-tip`.

## Where things live

| Folder | Holds |
|---|---|
| `src/ui` | The design system |
| `src/app` | Home, tool list, search |
| `src/studio` | The one editor: `panels`, `io` (PDF, SVG, PSD, Figma, `.bbc`), `sheet` (formulas) |
| `src/tools` | Single-purpose tools |
| `src/registry` | The list of every tool |
