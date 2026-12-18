---
title: Project files
description: Understand studio.json fields, template tokens, source files, build outputs, caches, and asset paths.
---

Each video has its own folder. Keep the creative brief, scene list, visual template, and original media together. Rebuild from those sources when a cut changes.

## Folder layout

| Path | What it contains |
| --- | --- |
| `brief.md` | Audience, direction, references, rights, and source notes |
| `studio.json` | Ordered scenes, timing, speech settings, and mix |
| `design.html.in` | Editable HTML, CSS, and animation code |
| `assets/` | Local media and 3D source files |
| `video/` | Generated HyperFrames composition and staged media |
| `.studio/` | Build metadata, job lock, speech WAVs, and cached Blender frames |
| `review/` | Board, timeline, captions, stills, and export reports |
| `renders/` | Timestamped MP4 exports |

Generated media from earlier builds can remain in `video/`. Check the contents before sharing any folder. Keep credentials outside the project and preserve valuable cached takes privately.

## A complete scene list

Create a project with `init` first. Replace its `studio.json` with this example for a silent six-second cut that needs no additional assets.

```json title="studio.json"
{
  "version": 1,
  "title": "Daybreak",
  "preset": "editorial",
  "style": "folio",
  "size": "hd",
  "fps": 30,
  "bpm": 120,
  "scenes": [
    {
      "id": "light",
      "timing": "fixed",
      "seconds": 2,
      "heading": "First light",
      "graphic": "orbit"
    },
    {
      "id": "listen",
      "timing": "beats",
      "beats": 8,
      "heading": "Listen.",
      "graphic": "waves"
    }
  ]
}
```

## Project fields

| Field | Meaning |
| --- | --- |
| `version` | The project format version, currently `1` |
| `title` | Film title used in the template and board |
| `preset` | Starter name retained for reference |
| `style`, `size` | A [style and frame size](../presets/) from the plugin |
| `fps` | 24, 25, 30, 50, or 60 frames per second |
| `bpm` | Tempo from 10 through 500, default 120 |
| `scenes` | A nonempty array in playback order |
| `voice` | Optional `provider`, `voice`, and provider-specific `speed` or `model` |
| `music`, `effects` | Optional [music object and list of sound cues](../../guides/audio/#mix-music-and-effects) |

## Scene fields

- **Identity.** Use a unique `id` of up to 48 characters. Start with a lowercase letter and continue with lowercase letters, digits, underscores, or hyphens.
- **Timing.** Choose `fixed`, `beats`, `clip`, or `voice` and add the corresponding [timing fields](../../guides/storyboarding/#choose-the-clock).
- **Copy.** Set `eyebrow`, `heading`, and `subhead`. Choose a `layout` of `left`, `center`, `bottom`, or `clean`.
- **Visual.** Choose at most one of `graphic`, `image`, `clip`, `glb`, or `blender`. A clip can have an `offset` in seconds and `sourceVolume` from 0 to 1.
- **Voice.** Use `audio` for a recording or `narration` for 1–2400 characters of text. Use `caption` for an explicit subtitle cue.

Keep asset paths relative to the project, such as `assets/radio.glb`. Use forward slashes and simple filenames with letters, digits, spaces, underscores, periods, or hyphens. Parent paths and links outside `assets/` are rejected.

## Template tokens

The builder fills placeholders in `design.html.in` before writing `video/index.html`. Keep these six required tokens in the template.

| Token | Replacement |
| --- | --- |
| `{{body}}` | Generated scene and media elements |
| `{{scenes}}` | Data for the animation code, including shot times |
| `{{width}}`, `{{height}}` | Frame dimensions in pixels |
| `{{fps}}` | Frame rate |
| `{{total}}` | Total duration in seconds |

Use `{{title}}` for the title and `{{modelScript}}` for the local Three.js bundle. Style values include `{{ink}}`, `{{accent}}`, `{{background}}`, `{{tone}}`, and `{{font}}`. The Daybreak example also exposes `{{start:listen}}` and `{{duration:listen}}` in seconds. See [Motion graphics](../../guides/motion/#animate-a-title) for a timed tween.
