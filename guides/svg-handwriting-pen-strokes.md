# Scroll Ink by LinkedAIS: make SVG handwriting follow the pen strokes on scroll

**Scroll Ink** is LinkedAIS's free, MIT-licensed starter for drawing your own SVG handwriting and illustrations as the reader scrolls, then rewinding the same strokes on upward scroll. [Try the interactive examples](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-demo) or [download the existing seven-file starter](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-starter.zip). It uses authored centerline paths in pen order, not word-opacity fades or a typed-text-to-font generator. No framework, account or server is required for the starter.

A scroll-to-write effect should advance along the pen's route, not wipe a finished word from left to right. Use **one SVG path element per continuous pen stroke**, in the order the pen would actually move. Reveal each path by its length, then begin the next. A new pen position is a separate path, even when it belongs to the same letter.

## The problem: the crossbar appears too early

An SVG path can contain two independent subpaths. This looks fine when static, but stroke dashing starts again at each subpath ([SVG 2, Dashing strokes](https://www.w3.org/TR/SVG2/painting.html#StrokeDashing)). A reveal driven by one dash offset across the compound path can therefore draw the crossbar before the stem is finished.

For example, don't combine the two movements like this:

```html
<path data-ink-stroke d="M30 10 V70 M20 35 H40"/>
```

Split the pen lift into two elements:

```html
<svg viewBox="0 0 60 80" fill="none" stroke="currentColor"
     stroke-width="3" stroke-linecap="round" aria-hidden="true">
  <path data-ink-stroke d="M30 10 V70"/>
  <path data-ink-stroke d="M20 35 H40"/>
</svg>
```

That makes the stem a 60-unit stroke, the crossbar a 20-unit stroke, and the total 80 units. At 30 units of available ink, the stem is half drawn and the crossbar has zero ink. At 70 units, the stem is complete and the crossbar is half drawn. The effect uses actual path order; a dot or crossbar can instead be placed later if that is how the writer forms the word.

## Copy it into a scroll-driven story

Use the existing [MIT-licensed Scroll Ink starter](../scroll-ink/README.md). Replace its sample SVG with the two-path example in the existing figure, while retaining the surrounding scene markup, text alternative and skip link. The starter's [JavaScript](../scroll-ink/scroll-ink.js) measures each marked path, assigns a cumulative starting length, then calculates the dash offset from scroll progress. It draws at natural page-scroll speed and reverses when you scroll back.

For your own handwriting: trace the centerline of each continuous movement instead of converting a filled font outline into paths. Set `fill="none"` and a visible stroke. Avoid multiple move-to commands inside one marked path. Do not assume left-to-right order equals pen order. Adjust the scene's scroll distance in [the stylesheet](../scroll-ink/scroll-ink.css) for slower or faster pacing.

The starter's example is not perfect: its [original note](../scroll-ink/index.html) has 15 marked paths, and path 12 contains two explicit move-to commands for the letter *t*. Splitting those two subpaths is the same correction as the example above. The distributed starter is unchanged here; this guide documents the workaround rather than silently changing the mirrored download.

## Apply the exact fix to the full sample note

If you downloaded the current starter and want to keep the full handwritten note, you do not need to redraw any letters. Open `index.html`, find the existing *t* stroke, and replace this one line:

```html
<path data-ink-stroke="" d="M277 28 C273 40 266 54 273 56 C277 58 283 53 287 48 M267 40 L285 40"/>
```

with these two consecutive lines:

```html
<path data-ink-stroke="" d="M277 28 C273 40 266 54 273 56 C277 58 283 53 287 48"/>
<path data-ink-stroke="" d="M267 40 L285 40"/>
```

The original path coordinates and command order are unchanged; only the pen lift becomes a separate element. A source-level check against [the original sample](../scroll-ink/index.html) confirms 15 marked paths become 16, with exactly one move-to command in each marked path, and joining the two new path-data strings restores the original exactly. This is a copy/paste correction for your local copy, not a change to the mirrored starter or a browser-rendering claim. Keep your original file as rollback.

## How do I slow down a scroll-driven handwriting or drawing effect?

Give the sticky scene more scroll distance; do not add a timer or delay the page's scroll events. In the existing [Scroll Ink stylesheet](../scroll-ink/scroll-ink.css), change the enhanced scene's minimum height from `150svh` to, for example, `220svh`:

```css
[data-scroll-ink].ink-ready { min-block-size: 220svh; }
```

Keep this declaration in its original position, before the stylesheet's reduced-motion override. Keep the figure's sticky positioning and the ordinary text transcript. This is a local adaptation of the starter, not a change to the public demo.

The [progress function](../scroll-ink/scroll-ink.js) maps the scene's top coordinate to a fraction between zero and one. In the common horizontal writing mode, `svh` is based on the small viewport height ([CSS Values and Units Level 4](https://www.w3.org/TR/css-values-4/#viewport-relative-lengths)). The effective scroll distance from zero to full ink in the starter is the scene height minus the sticky panel height plus 12% of the JavaScript viewport height.

For a concrete calculation, assume an 800 CSS-pixel viewport, a measured 528px panel, and a scene that is exactly its minimum height:

| Scene height | Zero-to-full ink travel | Ink revealed after 384px of travel |
|---|---:|---:|
| 150svh (1,200px) | 768px | 50% |
| 220svh (1,760px) | 1,328px | 28.9% |

The longer scene takes about 1.73 times as much scroll distance to complete. These numbers are a **function-level test**, not measured browser timings: the existing exported `progressAt()` returned 0, 0.5, 1, 1, 0.25, and 0 at start, midpoint, end, beyond end, quarter-point rewind, and full rewind for both heights. On a phone, browser chrome, font sizing, content height and layout can change the actual distance. Verify the beginning, end, backward scroll and skip link on the intended device. Do not lengthen the scene so much that readers feel trapped.

## When should I use a font generator rather than authored pen paths?

If you need ordinary typed text to animate quickly, a dedicated font-to-stroke engine may save more time than drawing each path. [Tegaki](https://tegaki.ink/) documents multilingual font-based handwriting with selectable text and scroll-controlled time. The [svg-scroll-draw handwriting generator](https://svg-scroll-draw.vercel.app/handwriting-animation-generator) offers a short-text, single-stroke-font workflow with SVG and scroll output.

Use the Scroll Ink starter when the **specific drawing and its order are part of the story**: an individual letter, a scorecard, an annotation, or an illustrated reveal that should follow the marks you author. It takes more preparation, and it does not automatically turn arbitrary fonts into authentic handwriting. Try the [existing interactive examples](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-demo) to see that difference before choosing.

These comparisons describe documented workflows as of December 30, 2026, not a measured performance, accessibility, or quality comparison.

## How do I make two scroll-to-write scenes animate independently?

Duplicate the whole `[data-scroll-ink]` section, rather than putting both notes into one section. Give each section its own `.ink-lock`, ordered SVG paths, unique section ID, and an ordinary text transcript with a unique ID. Point each skip link to the corresponding transcript. Keep the script included once.

The starter already measures the paths **per section** and calculates progress from that section's position, not the document's total scroll percentage. For two notes with 60-unit and 20-unit strokes, at 50% of the first note the dash offsets are approximately `20, 20`, while the second note can still be untouched at `60, 20`. Later the first can be complete at `0, 0` while the second is halfway. Scrolling back through the second does not force the first to rewind.

An eight-case JavaScript check against the [existing source](../scroll-ink/scroll-ink.js) used simulated section geometry, path lengths, motion preference and intersection callbacks. Both scenes initialized independently; an invalid zero-length scene was skipped; the independent advance and rewind values matched within a numerical tolerance; reduced motion restored both static scenes; re-enabling redrew them; and an offscreen scene updated when it reentered. This was a simulated DOM/geometry test, not a rendered mobile browser, assistive-technology or performance test. Test the real layout, scroll jumps, unique IDs and skip links on the devices your readers use.

## Check the result before publishing

- At the start, the ink is hidden; at the end, every path is complete.
- At the moment the stem finishes, its crossbar has not yet begun.
- Scroll backward and confirm the same movement reverses.
- Test the complete text and navigation with JavaScript disabled and reduced motion enabled. Test keyboard and mobile behavior separately.
- Keep an ordinary readable transcript. The animated drawing is enhancement, not the only way to get essential information.

The 60/20-unit example is a geometric demonstration of the existing algorithm, not a measured browser performance or accessibility result. The W3C stroke rule explains why a compound path is unsafe for strict stroke timing.

[Try Scroll Ink on LinkedAIS](https://www.linkedais.com/scroll-ink?utm_source=github&utm_medium=referral&utm_campaign=scroll_ink_pen_strokes#note) · [Live handwriting and illustrated examples](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-demo) · [Free tool library](https://linkedais-tools.bertday.chatgpt.site/)

License: the starter code is MIT; the illustrative paths above are provided for reuse under the same [MIT license](../scroll-ink/LICENSE).
