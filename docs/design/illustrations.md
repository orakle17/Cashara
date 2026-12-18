# Cashara illustrations

All illustrations share one style so the app looks like a set. They are made with an AI image tool (we use Canva), then shrunk for phones and stored in `public/illustrations/`.

## Rules

- **Style:** flat 2D vector, thick dark navy outlines, clean rounded shapes, no gradients.
- **People:** smiling young Nigerian people in everyday clothes; different people on different screens is fine.
- **Colours:** lilac purple, warm gold, deep green, mint, dark navy outlines.
- **Background:** one plain colour that exactly matches the header the picture sits on, with no scenery. This lets it blend in with no visible edge.
- **No text, numbers or logos** inside the picture.
- **Size in the app:** portrait 3:4, stored as a 360×480 WebP of about 15 KB, shown at 156×208. Every `<img>` needs alt text describing the scene.

## Current set

| File                  | Screen                                                        | Background      | Alt text                                                                      |
| --------------------- | ------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------- |
| `tips-climb.webp`     | Tips header                                                   | mint `#C9F5DE`  | A smiling woman climbing steps towards a green flag                           |
| `build-jar.webp`      | Build credit header                                           | lilac `#E2DBFF` | A smiling man dropping a coin into a savings jar with a plant growing from it |
| `offers-gift.webp`    | Your offers header                                            | peach `#FFDCC7` | A smiling woman unlocking a gift box with a key                               |
| `disputes-check.webp` | Report → Disputes, "No disputes yet" (landscape 4:3, 360×270) | white `#FFFFFF` | A woman checking a document with a magnifying glass                           |

## Still to make

Paste each prompt as it is. If the tool accepts a reference image, attach `tips-climb.webp` to keep the style consistent.

**Money guides header** (light blue, portrait 3:4, `guides-book.webp`, alt: "A man reading a book next to a calculator and coins"). Until it's made, the Guides header shows the title only.

```
Flat 2D vector illustration, thick dark navy outlines, clean rounded shapes, no gradients. A smiling young Nigerian man with short hair, wearing a green shirt with lilac geometric pattern, sitting cross-legged and reading an open book. Beside him floats a simple calculator and a small stack of gold coins. Colours: lilac purple, warm gold, deep green, mint, dark navy outlines. Plain solid light blue background, colour #CFE6FF, no other scenery. No text, no numbers, no logos. Portrait 3:4, centred with space around.
```

**Sign-up header** (violet, square)

```
Flat 2D vector illustration, thick dark navy outlines, clean rounded shapes, no gradients. A smiling young Nigerian woman with long braids, wearing a gold top with lilac geometric embroidery. Colours: warm gold, lilac, bright green, white, dark navy outlines. Scene: she holds a smartphone in one hand; beside her floats a large green shield with a white tick mark, showing her details are safe. A few small white sparkles. Plain solid violet background, colour #5B3DF5, no other scenery. No text, no numbers, no logos. Square 1:1, centred with space around.
```

**Report: Searches card** (light blue, square, optional)

```
Flat 2D vector illustration, thick dark navy outlines, clean rounded shapes, no gradients. A smiling young Nigerian woman with long braids, wearing a lilac top with gold geometric embroidery. Colours: lilac purple, warm gold, deep green, light blue, dark navy outlines. Scene: she sits relaxed, looking at her phone, while two small bank buildings in the background each hold up a small magnifying glass towards her. Calm and friendly. Plain solid light blue background, colour #CFE6FF, no other scenery. No text, no numbers, no logos. Square 1:1, centred with space around.
```

## Prompt pattern for new ones

```
Flat 2D vector illustration, thick dark navy outlines, clean rounded shapes, no gradients. A smiling young Nigerian [woman/man] with [hair], wearing [clothes in lilac, gold or green]. Colours: lilac purple, warm gold, deep green, mint, dark navy outlines. Scene: [one simple action that shows the screen's idea]. A few small white sparkles. Plain solid [colour name] background, colour [#HEX of the header], no other scenery. No text, no numbers, no logos. Portrait 3:4, centred with space around.
```
