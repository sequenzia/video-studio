# Video Studio

[Video Studio](plugins/video-studio/README.md) is a Codex plugin that turns scripts, footage and 3D scenes into editable videos on your computer.

[![Watch Video Studio turn a prompt into a 3D pocket synth ad on YouTube](examples/video-studio-promo/poster.jpg)](https://youtu.be/4yoQ8oDq1EE)

**[Watch the 40-second demo on YouTube](https://youtu.be/4yoQ8oDq1EE)** · [Explore the editable project](examples/video-studio-promo/) · [Browse the documentation](https://sequenzia.github.io/video-studio/)

## Install Video Studio

Use a current Codex CLI with `codex plugin` support. Run these commands once.

```bash
codex plugin marketplace add sequenzia/video-studio
codex plugin add video-studio@sequenzia
```

Open a new Codex thread, choose **Video Studio** from the skills picker and send this message.

> Use $video-studio:video-studio to set up the local runtime, run doctor and make a five-second silent motion study in a new folder. Use the editorial preset, render a draft and inspect the exported frames.

The CLI installs the plugin. The first setup separately downloads its rendering dependencies. Restart the desktop app if the skills picker has not refreshed. To verify registration, run `codex plugin list --marketplace sequenzia --json`.

**Requirements** — Tested on Apple Silicon macOS with Codex CLI 0.178.0. Install Node.js 22.19 or newer, npm, uv and Google Chrome. Setup installs HyperFrames, Three.js and Kokoro, with fallback FFmpeg tools on Apple Silicon. Blender is optional for shots made from Blender scenes.

**Windows 11 x64** — The checkout has an experimental [PowerShell workflow](plugins/video-studio/README.md#windows-11-x64). It requires FFmpeg with libx264 and FFprobe on PATH. Native Windows rendering and installation from a fresh Codex thread still need verification.

**Privacy and cost** — Rendering stays local and needs no HeyGen account. Codex uses your selected model for authoring. Kokoro runs locally after the model download. Optional ElevenLabs narration sends the approved script to ElevenLabs and may use credits. Full-video review with an upload-capable tool requires separate permission.

## What you can make

- Prepare a storyboard, then turn it into a narrated documentary or a captioned software walkthrough.
- Time a silent vertical video to music using beat-based cuts.
- Animate a GLB in Three.js or render a Blender scene with a tracked callout. Change the title without rerendering the 3D shot.

The [Video Studio guide](plugins/video-studio/README.md) covers all eight skills, voice options and the terminal workflow. The [project reference](plugins/video-studio/PROJECT.md) explains shot timing, layout, sound and caching.

## Rebuild Between stations

[![Three shots from Between stations, a short product film featuring an orange radio](examples/between-stations/frames.jpg)](examples/between-stations/)

The [Between stations project](examples/between-stations/) combines Blender, a local Three.js model, a Kokoro voice, an original score and animated titles. It requires Blender. From a checkout of this repository, run the following commands. Skip setup if the runtime is already installed.

```bash
bash plugins/video-studio/bin/setup.sh
VS="$PWD/plugins/video-studio/bin/studio.mjs"
node "$VS" doctor
cd examples/between-stations
node "$VS" build
node "$VS" check
node "$VS" render draft
```

The exported MP4 appears in `renders/`. Inspect the frames and audio report in `review/`. For a Blender-free example, run `node "$VS" init my-film --preset editorial` in a writable parent folder, then use the same build, check and render commands inside my-film.

## Marketplace

Codex reads the [marketplace catalog](.agents/plugins/marketplace.json). Each plugin lives in its own directory under `plugins/` with a manifest, skills and supporting files. See [OpenAI's plugin packaging guide](https://developers.openai.com/plugins/build/plugins) for the format.
