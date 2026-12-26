# The art

Every look has a set of pictures. The icons and small pictures matter most: they show up on every screen, right where people are reading.

| File in `public/art` | What it is | Size |
|---|---|---|
| `name-scene.webp` | One big picture for the page | About 1500 pixels wide, under 350 KB |
| `name-icons.webp` | Nine icons side by side, clear background | 1512 × 168 (nine squares) |
| `name-pick.webp` | Small picture shown until someone picks a day | Clear background |
| `name-booked.webp` | Small picture for "You're booked" | Clear background |
| `name-favicon.png` | The browser tab icon | 96 × 96 |

Icon order, left to right: calendar, clock, globe, video camera, telephone, map pin, envelope, paintbrush, check mark.

## The eight looks

Set `theme` in [booking.config.ts](../booking.config.ts).

| `lake` Still water | `clay` Show and tell | `bloom` Night garden | `slab` Plain concrete |
|---|---|---|---|
| ![](../public/art/lake-thumb.webp) | ![](../public/art/clay-thumb.webp) | ![](../public/art/bloom-thumb.webp) | ![](../public/art/slab-thumb.webp) |
| **`neon` Red room** | **`wool` Folk stitch** | **`ridge` High trail** | **`chrome` Loud chrome** |
| ![](../public/art/neon-thumb.webp) | ![](../public/art/wool-thumb.webp) | ![](../public/art/ridge-thumb.webp) | ![](../public/art/chrome-thumb.webp) |

## Which tool to use

| Tool | Best at | Trade-off |
|---|---|---|
| **One of the eight** | Ready now, free | Someone else may pick the same one |
| **Midjourney** | The richest pictures, and keeping nine icons in one style | Paid, and you download the pictures yourself |
| **ChatGPT images** | Following detailed instructions, see-through backgrounds | The style drifts unless you attach the first picture each time |
| **Gemini (Nano Banana)** | Keeping one style from an example, editing a photo you have | Every picture carries an invisible watermark |
| **Claude, as SVG** | Free, no other app, sharp at any size | Flat and graphic. Not for painting or photos |

## Midjourney: three prompts

Decide the style first, in one phrase, and use the same words in all three. For example: *handmade plasticine, chunky rounded shapes, visible thumbprints, cobalt, tomato red and mint*.

1. **The scene.** `[what it shows], [your style], large empty space on the right --ar 16:9 --no text, letters, numbers, frame, border`
2. **The icons, all at once.** This is the trick that makes them match. `icon set of nine separate objects in a neat three by three grid, evenly spaced, nothing touching, plain flat white background: a blank calendar, a clock, a globe on a stand, a video camera, a telephone, a map pin, a sealed envelope, a paintbrush, a check mark, [your style] --ar 1:1 --no text, letters, numbers, frame, border`
3. **The two small pictures.** `two separate pictures side by side with wide space between them, plain flat white background: on the left [one thing], on the right [another], [your style] --ar 2:1 --no text, letters, numbers, frame, border`

You get four versions of each. Pick the one where all nine objects are whole and easy to recognise. If a later picture is off-style, add `--sref` and the address of one you liked.

Save them in `art-inbox` and tell Claude: "Use these for my booking page."

## ChatGPT or Gemini

Same three prompts without the `--` parts. Say the shape in words ("wide", "square"). Make the scene first, then attach it to the other two and add "same style, colours and texture".

## Claude, as SVG

Ask for the same set: a wide scene, nine icons in one strip (`viewBox="0 0 1512 168"`), two small pictures and a browser tab icon. Four or five colours and one line thickness keep them matching.

## Add it to the page

1. Name the five files after your look, such as `tin-scene.webp`, and put them in `public/art`. The table at the top lists them.
2. In `src/themes/themes.ts`, copy the block of the look whose layout is closest, rename it `tin`, and change its fonts and colours. Set `art: art("tin")`, or `art("tin", "svg")` for drawings.
3. Set `theme: "tin"` in `booking.config.ts` and run `npm run check`.

## Notes for Claude

- Cut each icon out on its own. Trim it, centre it in a 168 px square, then join the nine into one strip.
- Check every cutout enlarged on the theme's card colour. Look for halos, leftover shadow, clipped edges and holes.
- Take the theme colours from the pictures. `npm test` fails if any text is hard to read.
- No icons? Leave `icons` out of the theme and the page uses plain line icons. `pick`, `booked` and `favicon` can be left out too.
- Keep the raw downloads out of git (`art-inbox` already is).
