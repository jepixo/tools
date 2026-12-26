# Where the pixel animations come from

Everything here is drawn by the code in this folder, pixel by pixel. No picture, sound, font or code was copied from anywhere, and nothing is under a licence that asks for credit. The seasonal and everyday ones are our own ideas. The ones below point at something famous. Each of those is old enough to be in the public domain, or is a fact, a rule or a folk tale that nobody owns.

| Animation | What it points at | Why it is free to use |
|---|---|---|
| `wave` | The Great Wave off Kanagawa, Katsushika Hokusai, about 1831 | Public domain, the artist died in 1849 |
| `moon` | A Trip to the Moon, Georges Méliès, 1902 | Public domain, the director died in 1938 |
| `horse` | The Horse in Motion, Eadweard Muybridge, 1878 | Public domain, the photographer died in 1904 |
| `fifth` | Symphony No. 5, Ludwig van Beethoven, 1808. Only its rhythm, there is no sound | Public domain, the composer died in 1827 |
| `rabbit` | The White Rabbit from Alice's Adventures in Wonderland, Lewis Carroll, 1865 | Public domain, the author died in 1898. Our own rabbit, not one from a film |
| `detective` | The detective with the deerstalker and the glass, after Arthur Conan Doyle's stories | Public domain, the author died in 1930. Only a hat and a magnifying glass are shown |
| `apple` | Isaac Newton and the apple tree | An anecdote from the 18th century |
| `excalibur` | The sword in the stone | Arthurian legend |
| `press` | Johannes Gutenberg's printing press, about 1450 | History |
| `life` | The Game of Life, John Conway, 1970 | Rules of a mathematical game, worked out here from scratch |
| `rosetta` | The Rosetta Stone, 196 BC | Antiquity. The signs are our own simplified drawings |
| `mona` | Mona Lisa, Leonardo da Vinci, about 1503 | Public domain |
| `adam` | The Creation of Adam, Michelangelo, about 1512 | Public domain |
| `saucer` | Flying saucers | A folk motif, with our own saucer |
| `landing` | The first Moon landing, 1969 | History. Our own lander, no emblem and no photograph |
| `tennis` | Tennis for Two, William Higinbotham, 1958 | The idea of a ball over a net, drawn from scratch |
| `starry-night` | The Starry Night, Vincent van Gogh, 1889 | Public domain, the artist died in 1890 |
| `kraken` | The Kraken | Nordic folklore |
| `midas` | King Midas | Greek myth |
| `robot` | Nothing. An original robot, made of the pieces of the letters | Ours |

## Adding one

Add an entry to `everyday.ts`, `famous.ts`, `season.ts` or `wild.ts`. It gets the grid from `grid.ts` (116 by 40 pixels, exactly the letters) and the time in seconds, and has to begin and end as the plain word. `e2e/pixels.spec.ts` checks that. If it points at something famous, add a line above.
