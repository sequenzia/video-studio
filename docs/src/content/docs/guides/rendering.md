---
title: Rendering and review
sidebar:
  label: Rendering & review
description: Check composition stills, preview a timeline, export an MP4, and read the technical report.
---

Run these [CLI commands](../../reference/cli/) from the project folder. Review any [paid narration plan](../audio/#optional-elevenlabs-narration) before building.

## Preview the composition

```bash
node "$VS" build
node "$VS" check
node "$VS" stills
node "$VS" preview
```

`build` prepares the media and timeline. `check` runs HyperFrames checks. `stills` saves one frame 60% into each scene under `review/stills-…/`. Check line breaks, missing media, and cropped labels.

Open the local URL printed by `preview`. Seek through cuts and compare the first and last pose of each camera move. Stop the server with Control-C. Save revisions in `studio.json` and `design.html.in` before rebuilding.

## Render a draft

```bash
node "$VS" render draft
```

The MP4 lands in `renders/` with a timestamp. Every export also creates a new `review/run-…/` folder. Its samples come from the **encoded video**. For short films, the sheet shows frames near 15%, 55%, and 90% of each shot. Longer films get up to 36 samples in total.

## Read the report

Open `report.json` in the same folder as `sheet.jpg`.

| Field | How to use it |
| --- | --- |
| `seconds`, `frames`, `fps` | Compare the encoded length with `review/timeline.json`. |
| `width`, `height` | Verify the delivery dimensions. |
| `audio`, `levels` | Check for a soundtrack and read its peak and mean levels in dB. A silent film can have `levels: null`. |
| `issues` | Investigate mismatches with the build, such as missing expected audio. These fail the render check. |
| `warnings` | Listen for peaks near full scale or an unusually quiet track. |
| `sampleTimes` | Locate each sampled frame when you replay the movie. |

Play the full draft at normal speed. Look between samples for flashes, check whether words land on the intended action, and listen for cut-off syllables. Stream data and volume readings alone cannot establish sync or intelligibility.

## Deliver the film

After changes, build and check again. Run `node "$VS" render delivery` and inspect the new MP4 and its report. Pair the movie with `review/captions.srt` if you need a subtitle file. Save that copy before another build replaces the captions.

## Review an existing MP4

From a writable folder, run `node "$VS" review "/path/to/movie.mp4"`. This standalone check samples nine frames across the file and measures audio when present. It has no build to compare against. All these checks run locally. A separate review that uploads a movie needs your permission.
