---
title: Storyboards and timing
sidebar:
  label: Storyboards & timing
description: Turn a brief into an ordered shot list and choose fixed, voice, clip, or beat timing.
---

Start with what changes on screen. For a product reveal, a wide view establishes the object, a close-up shows the control, and a final title gives the viewer its name. Give each action its own scene in [studio.json](../../reference/project/).

## Write the board

Keep the audience, references, sources, and rights in `brief.md`. Put the shots in playback order in `scenes`. Use stable IDs like `wide`, `dial`, and `title` so sound cues and custom animations keep pointing to the right shot when you reorder them.

Run these [CLI commands](../../reference/cli/) inside the project.

```bash
node "$VS" board
node "$VS" plan
```

Read `review/board.md` alongside the voice plan. Check that each spoken line has a visible subject and that every cut has a purpose. You can revise both before generating speech or starting Blender. Save edits in the source files because the next `board` replaces the generated Markdown.

## Choose the clock

| Set `timing` to | Supply | Where the scene ends |
| --- | --- | --- |
| `fixed` | `seconds` | Nearest frame to the requested duration |
| `voice` | `audio` or `narration` | End of speech rounded up to a frame, plus `hold` (default 0.3 seconds) |
| `clip` | `clip` | Last full frame remaining after `offset` |
| `beats` | `beats` | Beat boundary at the project `bpm`, default 120 |

Any mode can include a recording or narration. Speech must fit inside the scene. If you want a longer pause after a line, use `voice` with a larger `hold`. Only voice timing accepts that field.

## Cut to a beat

At 120 BPM a beat lasts half a second. Replace the `scenes` array in an initialized project with the following two shots and set the top-level `bpm` to `120`.

```json
[
  { "id": "count", "timing": "beats", "beats": 4, "graphic": "bars", "heading": "Count in" },
  { "id": "drop", "timing": "beats", "beats": 8, "graphic": "waves", "heading": "Drop" }
]
```

At 30 fps the second scene starts at frame 60 and the film ends after 180 frames. Change `bpm` to `90` and build again. The same 12 beats now take eight seconds.

Video Studio adds the exact beat lengths and rounds the running total to whole frames. This prevents repeated rounding from moving a long sequence off the beat. It doesn't detect tempo. Trim silence or set [the music offset](../audio/#mix-music-and-effects) so the first beat lands at the start.

## Verify the timing

Run `node "$VS" build` and read `review/timeline.json`. Each shot includes its starting `frame`, length in `frames`, and `start` and `duration` in seconds. If you switch voices, rebuild and check every downstream cut that follows a voice-timed shot.
