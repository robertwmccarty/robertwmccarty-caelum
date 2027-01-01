# Scroll Ink: make handwriting appear as you scroll

Scroll Ink is a free, dependency-free starter that draws ordered SVG handwriting strokes as the reader scrolls. It works with ordinary page scrolling, reverses naturally on scroll back, and shows the completed note when motion is reduced or JavaScript is unavailable.

## Try it / integrate it

1. Unzip and open `index.html` directly in a modern browser.
2. Copy `scroll-ink.css` and `scroll-ink.js` into your project. Include the stylesheet and load the script with `defer`.
3. Copy the example `[data-scroll-ink]` section with its `.ink-lock` child. Replace the SVG with your own ordered single-line paths marked `data-ink-stroke`. Use stroked paths, not filled text outlines. Split multi-stroke letters into separate paths to dictate their order.
4. Replace the plain-text transcript and the figure caption with your own note. Keep the skip link if the scene takes up significant scroll distance.
5. Change the scroll distance in `scroll-ink.css` to tighten or extend the reveal. Avoid overflow containers around the sticky scene unless intentionally testing nested scroll.
6. Before releasing an adaptation, test mobile Safari and Android, keyboard and screen reader navigation, prefers-reduced-motion, and JavaScript disabled.

**Drawing example (optional, outside the original starter ZIP):** [try the free Sketch to Scroll Ink browser tool](https://linkedais-tools.bertday.chatgpt.site/tools/sketch), load the wave, and save a static SVG. This [three-stroke wave SVG](../scroll-ink-examples/wave.svg) was exported from that public tool, then given `data-ink-stroke` on its three paths and a descriptive title; the drawing geometry is unchanged. Copy its inline SVG into the starter scene (not an external `<img>`), and supply a matching caption or transcript. It is complete without animation. The real browser export and keyboard operations were checked; the adapted inline scene still needs its own browser and accessibility tests.

This is an animation helper, not a handwriting generator. The kit makes no network calls of its own. It ships with original vector lettering and a fictional one-line note; no manuscript or handwriting samples are included. Browse the static [tool description](tool.json) for discovery and reuse.

## Verify integration behavior

In a repository checkout, run `node scroll-ink/runtime-check.cjs` (no dependencies). The [nine controlled runtime checks](runtime-check.cjs) execute the actual animation script with DOM stand-ins: initial hiding, ordered reveal and rewind, coalesced scroll/resize, initial and live reduced-motion preference, unsupported features and invalid paths, draw failures, and offscreen-to-visible recovery. All nine passed on the current starter. These checks do **not** replace real browser, mobile, keyboard, or screen-reader validation. The harness is outside the original starter ZIP.
