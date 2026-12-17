# Editable projects

Run `node "$VS" init film --preset editorial --size wide` from the parent. Then work in film. The absolute path in VS should point to bin/studio.mjs in the installed plugin. Use a separate folder per video. You can keep the user’s existing repo, dependencies and style guide.

## Production files

- **studio.json** holds one ordered scene list. **brief.md** holds creative intent, references, rights and sources. **assets/** contains trusted media. Keep credentials outside all three.
- **design.html.in** controls the visual design. It is ordinary HTML, CSS and timeline code. The CLI copies a starting point. Change the design to support each story. Assets for the standard scene fields get staged automatically. Use local files with simple names under assets/ and no parent paths. Keep forward slashes in project paths on Windows.
- **video/** is generated for HyperFrames. Only required media is copied in for a new build. Old staged files can remain during iteration. Never share that folder without checking it. Preview in a trusted local environment. Preserve manual changes to video/index.html and merge back into the template before rebuilding.
- **.studio/** holds a generation lock, build metadata, voice WAVs and rendered shots. Retain approved audio privately if later regeneration would be costly. If interrupted, inspect the PID in .studio/busy.lock before removing your stale lock.
- **review/** contains a storyboard when requested, timeline.json and scene-level captions.srt on build, and reports with frame samples after rendering. **renders/** contains local MP4 exports.

## Example studio.json

```json
{
  "version": 1,
  "title": "Light and sound",
  "preset": "editorial",
  "style": "folio",
  "size": "wide",
  "fps": 30,
  "voice": {"provider":"kokoro","voice":"af_heart"},
  "bpm": 120,
  "scenes": [
    {"id":"prologue","timing":"fixed","seconds":3,"heading":"First light","graphic":"orbit"},
    {"id":"listen","timing":"voice","narration":"Close your eyes. What do you hear first?","hold":0.5,"heading":"Listen.","graphic":"waves"},
    {"id":"end","timing":"beats","beats":8,"heading":"Daybreak","layout":"center"}
  ]
}
```

Preset is a creative label. Selecting it at init seeds fields and examples. Changing its name later does not replace existing shots. See [formats](presets/formats.json) and [styles](presets/styles.json). Sizes are hd (1280 × 720), wide (1920 × 1080), vertical (1080 × 1920), portrait (1080 × 1350), square (1080 × 1080) and uhd (3840 × 2160). Frame rates are 24, 25, 30, 50 and 60. Scene IDs must be unique, start with a lowercase letter and use lowercase letters, digits, underscores or hyphens.

## Scene timing and audio

| timing | Required fields | Behavior |
|---|---|---|
| fixed | seconds | Rounded to frames |
| voice | narration or audio | Measured length plus optional hold, default 0.3 seconds |
| clip | clip | Remaining footage after offset, down to a whole frame |
| beats | beats and project bpm | Beat boundaries rounded cumulatively, default 120 BPM |

All modes allow optional narration or a recorded audio file. Fixed shots must fit the whole narration. Voice settings are per project. An explicit CLI override lasts for a single build. The local WAV cache uses text, voice, model, speed and format. Plan a voice switch before a paid build. Clip audio defaults to muted. Set sourceVolume from 0 through 1 to retain it. Use caption to override the SRT line, including an empty string to suppress it. Captions are a sidecar, with one cue per annotated scene. For on-screen captions author a separate visual layer.

Optional top-level audio fields can look like this.

```json
{
  "music":{"file":"assets/theme.wav","volume":0.14,"offset":0},
  "effects":[{"scene":"end","file":"assets/bell.wav","at":0.2,"volume":0.4}]
}
```

Sound cues use seconds relative to their scene. Audio is clipped to the end of the film. A short music track ends naturally. Mix levels are constant unless you add your own audio automation. Beat timing uses the supplied tempo and starts on the timeline grid. Trim lead-in silence and align offsets deliberately.

## Visuals

Use heading, eyebrow and subhead for copy. Layout options are left, center, bottom or clean. Choose one background field per scene.

| Field | Example | Notes |
|---|---|---|
| graphic | "orbit" | Also waves, bars, grid. The included grid explicitly illustrates 80 + 4 out of 100. Change the drawing for other values. |
| image | "assets/still.jpg" | Cover crop |
| clip | "assets/demo.mp4" | H.264 MP4 recommended. Set offset in seconds. |
| glb | "assets/model.glb" | Self-contained local Three.js model with optional first animation. Use one WebGL context per scene sparingly. |
| blender | object below | Isolated Blender subprocess and frame cache |

```json
{
  "id":"turn",
  "timing":"fixed",
  "seconds":3.2,
  "heading":"Pocket Radio",
  "blender":{
    "file":"assets/radio.blend",
    "engine":"cycles",
    "device":"cpu",
    "samples":6,
    "first":1,
    "motionFrames":61,
    "anchor":{"object":"Volume","point":[0,0,0.073],"label":"Volume"}
  }
}
```

Use the product preset to get the radio scene. The Blender process uses the active camera and project resolution and frame rate, with the chosen first frame. Default Cycles uses 24 samples on CPU. For Windows use CPU or omit the device field. Metal requires Cycles on a compatible Mac. Use engine eevee with the default device for rasterization. Samples controls Cycles only. motionFrames caps the source animation and holds the last pose through the remainder. Leave it out to render the whole shot. Only packed, self-contained scenes are recommended. List external assets in blender.dependencies to track changes. Video Studio disables automatic scripts, the sequencer and Blender post-compositing. Bake dynamics before rendering. Each frame is saved independently for resumption. Label and copy revisions reuse the plate. Anchors track a named object's local point and do not test occlusion.

## Authoring beyond the examples

The wrapper replaces {{title}}, {{width}}, {{height}}, {{fps}}, {{total}}, {{body}}, {{scenes}}, {{modelScript}} and style fields. Use {{start:ID}} and {{duration:ID}} inside the template for custom elements. Keep the root composition and paused GSAP timeline. No fetches to third-party assets or wall-clock animation. Keep user-supplied text as escaped data. If the wrapper detects an edited generated output, save it elsewhere and reconcile with the template. Check the output after every meaningful revision. A text storyboard and a plan do not synthesize speech, start Blender or write a movie.
