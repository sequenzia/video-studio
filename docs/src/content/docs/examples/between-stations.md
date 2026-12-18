---
title: Between stations
description: Rebuild the radio film with a Blender close-up, a local GLB, Kokoro narration, and a timed click.
---

[Open the project on GitHub](https://github.com/sequenzia/video-studio/tree/main/examples/between-stations) to see how three rendering techniques fit into the same cut.

![Contact sheet showing the opening waves, a tracked Volume label on the orange radio, and the final model turn](../../../../../examples/between-stations/frames.jpg)

## Follow the shots

| Scene | What to look for |
| --- | --- |
| `signal` | Kokoro voice `bf_emma` sets the opening length. The animated waves continue for a 0.42-second hold. |
| `tune` | A Blender camera move tracks the radio’s Volume control. A click lands 0.4 seconds into the 3.5-second shot. |
| `object` | A local GLB turns for six beats at 96 BPM. The cut falls on the nearest frame to 3.75 seconds. |

## Rebuild locally

Install [the checkout runtime](../../installation/#set-up-a-checkout) and Blender. From the repository root with `VS` set, use the following commands. The first narration build can download Kokoro model data.

```bash
node "$VS" doctor
cd examples/between-stations
node "$VS" board
node "$VS" plan
node "$VS" build
node "$VS" check
node "$VS" stills
node "$VS" render draft
```

Look in `renders/` for the film and `review/` for the captions, contact sheet, and audio levels. Listen for the click relative to the transition into `tune`.

## Try a revision

In a working copy, change `scenes[1].blender.anchor.label` to `Volume knob`. Keep `object` and `point` unchanged. Build again and look for the cached Blender shot message. Render a second draft and compare the label position as the radio turns.

If you don't have Blender, try the [GLB-only version of the radio](../../guides/3d/#orbit-a-glb) using the `model` preset.
