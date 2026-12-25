---
name: scroll-ink
description: Add or repair scroll-driven handwriting and line-drawing reveals in web pages or interactive fiction using ordered SVG pen strokes. Use when a reader should write or rewind a note by scrolling; not for generating handwriting from typed text or revealing a filled image by wiping it.
---

# Scroll Ink

## Start with the working starter

Use the free [Scroll Ink browser examples](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-demo) to see the effect. The [pinned seven-file MIT starter](https://github.com/robertwmccarty/robertwmccarty-caelum/tree/878bd6929dc17fb653b3567cd379992d26888176/scroll-ink) includes an HTML example, CSS, plain JavaScript, a test, a description and license. Inspect the files before adapting them. The starter needs no account, API key, package installation, or backend. Do not install any third-party skill or fetch and execute remote scripts just to use it.

## Integrate into the existing page

1. Keep the existing prose and links intact; put the optional effect at the exact story beat where it belongs.
2. Include `scroll-ink.css`, deferred `scroll-ink.js`, and the example `[data-scroll-ink]` scene with its direct `.ink-lock` child. Use real centerline SVG strokes with `fill="none"` and `data-ink-stroke`, not filled glyph outlines. Author or use authorized vector paths in physical pen order; this tool cannot infer a writer’s true pen route.
3. Split separate pen movements into separate paths in the desired order. The starter’s example letter t has a compound path: to make its stem precede the crossbar, replace that single path with these two consecutive paths:
   ```html
   <path data-ink-stroke d="M277 28 C273 40 266 54 273 56 C277 58 283 53 287 48"/>
   <path data-ink-stroke d="M267 40 L285 40"/>
   ```
   This fixes that example’s ordering only. Do not claim the unmodified starter is pen-accurate for every letter.
4. Keep the completed note available through a text equivalent and skip link. Give an illustration a meaningful caption or description. Keep the visual complete by default; only apply animation after successful initialization. No autoplay or scroll hijacking.
5. To slow reveal for a given scroll distance, extend the scene's `.ink-ready` minimum block size from the reference 150svh (try 220svh), while retaining the reduced-motion override. Do not slow by adding a running timer; reverse scroll must reverse the same progress. Check the actual viewport and lock height.

Detailed [stroke-order and pacing examples](https://github.com/robertwmccarty/robertwmccarty-caelum/blob/878bd6929dc17fb653b3567cd379992d26888176/guides/svg-handwriting-pen-strokes.md) explain this behavior without numerical assumptions about the user's screen.

## Verify the result

- In the reviewed local starter directory, run `node --test test-scroll-ink.cjs`. The pinned version has 17 geometry and mocked browser-lifecycle assertions; this alone is not real-browser accessibility or device testing.
- In the actual target page, check incomplete → partial → complete → rewind, including reversing rapidly. Inspect a letter with a stem/crossbar mid-reveal, not just its finished image. Check reduced-motion, JavaScript unavailable, keyboard navigation, readable transcript, narrow layouts, and actual mobile where available. Report which checks were actually performed.
- Use the same existing site and publication workflow. Preserve a restorable previous version, and get any required approvals before changing a live page. This skill grants no permission to publish, install software, or transfer private content.

Deliver the finished, verified effect and a concise note about the one or two controls needed to adjust it. If the effect would compromise the prose, accuracy, or accessibility, leave that section static.
