---
title: Motion graphics
description: Work with the HyperFrames template, stage local footage, and add a title animation that follows a scene.
---

The starter builds a HyperFrames composition from `studio.json` and `design.html.in`. Set the content in JSON and edit the template to control how it looks and moves. A build writes the result to `video/index.html`.

## Choose a background

Use at most one visual source per scene. Keep project media in `assets/` and use forward slashes, including on Windows.

| Field | What the starter does |
| --- | --- |
| `graphic` | Draws `orbit`, `waves`, `bars`, or `grid` on a canvas. |
| `image` | Fills the frame with a cover crop. Check the edges at your output size. |
| `clip` | Plays a local video. Try H.264 MP4 for recorded footage. |
| `glb` or `blender` | Displays a [3D model or rendered shot](../3d/). |

The sample `grid` draws 80 original and four extra cells out of 100. If you change the data, update the drawing as well as the text.

## Add a screen recording

Place your recording at `assets/demo.mp4`. Run `node "$VS" inspect assets/demo.mp4` to check the duration and streams. Replace a scene in `studio.json` with this object.

```json
{
  "id": "replay",
  "timing": "clip",
  "clip": "assets/demo.mp4",
  "offset": 1.5,
  "layout": "bottom",
  "heading": "Choose a moment",
  "sourceVolume": 0
}
```

This skips the first 1.5 seconds and plays the rest muted. Choose `left`, `center`, or `bottom` to place the standard text. Use `clean` to hide the default copy and let the footage fill the frame.

## Animate a title

In [After hours](../../first-video/), find the paused GSAP timeline in `design.html.in`. Add this tween just before the final `timeline.set('#stage'…` call. It changes the spacing of the closing headline as it arrives.

```js
timeline.from(
  '#shot-close h1',
  { letterSpacing: '0.04em', duration: 0.6, ease: 'power2.out' },
  {{start:close}}
);
```

The build replaces `{{start:close}}` with the scene's start in seconds. Use `{{duration:close}}` for its length. If you rename the shot, update both the selector and the token.

Keep the root composition and paused timeline. Animate child elements so the timeline still controls when each scene is visible. Use timeline time for canvas drawing and avoid wall clocks, random values, or external asset fetches.

## Test a revision

Run `build`, `check`, and `stills`, then use `preview` to seek forward and backward through the title. Compare the same frame after each seek. Inspect the first and last frames of the movement for cropping. Copy any changes made in the generated page back to the template before rebuilding.
