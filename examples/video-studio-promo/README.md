# Video Studio promo

This is the editable project for the [40-second Video Studio promo](https://youtu.be/4yoQ8oDq1EE), narrated by Hope using ElevenLabs v4. It includes the six-second PULSE commercial. See [the creative brief](brief.md) for the shot and sound map.

For locally generated narration, try the [Kokoro version](../video-studio-promo-kokoro/).

## Narration

The twelve recordings use **Hope – Nonchalant Host**, voice ID `xGUHhh2nTjMT9ipYdJSa`, on `eleven_v4`. The [spoken script](narration.md) and [original generation settings](elevenlabs.json) document the takes. For normal builds [studio.json](studio.json) plays the leveled recordings locally. A provider of “none” in the build report means there is no synthesis step.

The optional [mastering script](master_voice.py) reads the cached originals listed in review/raw-lines.txt. It levels the clips, removes 147 ms of trailing silence from “Cue the beat”, rebuilds the voice waveform and writes a time-aligned narration stem. The speaking speed is unchanged. Running it overwrites studio.json from elevenlabs.json. Use a copy if you have other changes.

The original narration is included for private editing. No key or authorization code is stored here. A new voice generation requires a fresh plan and separate approval.

## Revise the film

- **Copy and motion.** Edit [design.html.in](design.html.in). The two pack-shot titles are controlled by `originalTitle` and `revisedTitle`. The end card draws [the Video Studio repository](https://github.com/sequenzia/video-studio) from `repoURL`. The icon uses paths from [the original SVG](assets/mark.svg) in `mark()`. Its three layers fan into place independently. The prompt and timeline are illustrations.
- **Voice and timing.** Edit [studio.json](studio.json). All 15 shots use beat lengths at 120 BPM. Each line must fit its shot. Build regenerates the SRT. The waveform drawn in `voiceShot()` uses the peaks of the supplied voice line.
- **3D.** Edit [the Blender master](assets/pulse.blend). Its frame ranges are 1–60 for the play key, 61–240 for the orbit and track, 241–300 for the wide shot, 301–345 for the dial and 346–420 for the pack shot. The revision reuses those last 75 frames and holds the final pose. The anchor on Filter drives the callout.
- **Music.** The mixed music and effects track is [voltage.wav](assets/voltage.wav). It includes level changes around the narration. Its generator reads the built shot timings from review/timeline.json. The existing WAV and Blender master are sufficient for normal builds.

## Rebuild locally

Use Video Studio 1.0.2 with the Mac runtime and Blender. Set VS to the absolute path of the installed plugin’s bin/studio.mjs. In this directory run the following commands.

```sh
node "$VS" doctor
node "$VS" board
node "$VS" plan
node "$VS" build
node "$VS" check
node "$VS" stills
node "$VS" render delivery
```

The master uses Cycles with Metal. On a Mac without Metal support, change each Blender device field to `cpu` in studio.json. The working project and the source ZIP keep the reusable Blender clips and original ElevenLabs WAV files in .studio. The finished takes live in assets/hope. The ZIP omits the large individual frame files. A change to Blender or the render settings can trigger a fresh render. The output movie goes to renders and the caption file goes to review/captions.srt.

The optional source generators [synth.py](synth.py) and [score.py](score.py) overwrite the corresponding assets. Use them in a copy when re-creating the original scene or score. The Blender generator uses the background Python environment in Blender 5.3.1. The score uses NumPy and SoundFile from the Video Studio runtime.

## Cover artwork

[cover.py](cover.py) renders frame 103 of the active Blender scene on a transparent background. It builds a separate cover layout from the film's colors, icon, fonts and waveform drawing. Run it from the film directory with the installed Blender application and the trusted local scene.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --offline-mode --disable-autoexec assets/pulse.blend --python-exit-code 1 --python cover.py
cd review/cover
node "$VS" build
node "$VS" check
node "$VS" stills
```

The full-size cover is the first PNG in the new stills directory.
