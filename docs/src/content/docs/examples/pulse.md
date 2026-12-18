---
title: PULSE synth demo
description: Follow the 40-second promo, compare the recorded and local narration versions, and change a title without rerendering the synth.
---

[![Video Studio demo cover featuring a blue and white PULSE pocket synthesizer](../../../../../examples/video-studio-promo/poster.jpg)](https://youtu.be/4yoQ8oDq1EE)

[Watch the 40-second demo](https://youtu.be/4yoQ8oDq1EE) and look for the six-second commercial inside it. All 15 scenes use beat timing at 120 BPM. The commercial cuts from a wide view to the filter dial, then to the product name.

## Choose a voice version

- [Recorded Hope version](https://github.com/sequenzia/video-studio/tree/main/examples/video-studio-promo) uses finished audio under `assets/hope/` for private editing. The normal build plays local recordings. A voice plan of `none` is expected even though the film has narration.
- [Local Kokoro version](https://github.com/sequenzia/video-studio/tree/main/examples/video-studio-promo-kokoro) synthesizes the script with `af_heart`. Use this version to experiment with a different local voice.

Both projects include the Blender scene and the mixed music and effects track. The optional generator scripts can overwrite assets. You can rebuild directly from the supplied files.

## Rebuild the recorded version

Start from [a checkout](../../installation/#set-up-a-checkout) with `VS` set and Blender installed. Both projects request Cycles with Metal. On a machine without Metal support, work on a copy and change every `"device": "metal"` to `"device": "cpu"` in `studio.json` before running the commands.

```bash
cd examples/video-studio-promo
node "$VS" plan
node "$VS" build
node "$VS" check
node "$VS" stills
node "$VS" render draft
```

The first build renders the 3D shots. In `review/timeline.json`, locate `orbit` and `pin`. The orbit starts at Blender frame 61, then the label tracks the Filter object from frame 166.

## Change the pack shot

Open `design.html.in` in a working copy. Search for `originalTitle` and `revisedTitle`. Change `revisedTitle` from `PULSE 01` to `PULSE MINI`, then build, check, and render again.

The revision uses the same Blender frames 346–420 and holds the last pose. Compare the two drafts for title fit and confirm that the camera, dial, and sound stay in sync. For a new camera move, edit `assets/pulse.blend` and expect new [Blender renders](../../guides/3d/).
