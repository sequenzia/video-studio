---
title: Audio and captions
sidebar:
  label: Audio & captions
description: Use a recorded take, synthesize Kokoro narration, mix music and effects, and plan optional ElevenLabs requests.
---

Choose a recording or a generated line for each scene. You can mix both approaches across a film. A single scene accepts either `audio` or `narration`.

## Use a recording

Copy a WAV to `assets/intro.wav` and add this scene to `studio.json`.

```json
{
  "id": "intro",
  "timing": "voice",
  "audio": "assets/intro.wav",
  "caption": "Somewhere between the stations.",
  "hold": 0.4,
  "graphic": "waves"
}
```

The scene lasts for the measured recording plus a short pause. Use `caption` for the transcript of a recording. Setting `audio` skips synthesis even if the project has a voice profile.

## Generate local narration

For speech without recording a take, replace the `audio` and `caption` fields with one `narration` string. The default profile uses local Kokoro with `af_heart` at speed 1. The first use downloads about 340 MB of model files.

```bash
node "$VS" voices
node "$VS" plan --provider kokoro --voice bf_emma --speed 1
node "$VS" build --provider kokoro --voice bf_emma --speed 1
```

Flags apply to one invocation. To keep the voice, put this object in the top-level `voice` field.

```json
{ "provider": "kokoro", "voice": "bf_emma", "speed": 1 }
```

Kokoro accepts speeds from 0.5 to 2. A voice change can move later cuts. Check the rebuilt timeline and the fit of every fixed or beat-timed line.

## Mix music and effects

Add these fields at the top level of the project, alongside `scenes`. This example assumes you have the two WAVs and a scene named `intro`.

```json
{
  "music": { "file": "assets/theme.wav", "volume": 0.14, "offset": 0 },
  "effects": [
    { "scene": "intro", "file": "assets/click.wav", "at": 0.4, "volume": 0.52 }
  ]
}
```

Music starts with the film. Its `offset` skips seconds at the start of the file. Short tracks end naturally. The click starts 0.4 seconds **into the scene** and can ring across the next cut. Both stop at the end of the film.

Volume ranges from 0 to 1. Music defaults to 0.16 and effects to 0.6. Video clips start muted. Set `sourceVolume` to retain part of a clip's own soundtrack. Listen for competing voices before delivery.

## Check captions

Each build writes `review/captions.srt`. The default cue uses the narration text. Override it with `caption` or use an empty string to suppress a cue. A cue ends with speech when present, otherwise at the scene boundary. The SRT is a separate file. For visible captions in the MP4, add a text layer to [the template](../motion/).

## Optional ElevenLabs narration

Start with a plan. It needs no key and sends no narration. Substitute the actual voice ID.

```bash
node "$VS" plan --provider elevenlabs --voice YOUR_VOICE_ID
```

Compare `uncached` with the exact lines in `studio.json`. Review the destination, model, request count, and character count. Identical lines with the same voice settings share a cached WAV. The character count does not predict a price.

:::caution[Approve the text and expense first]
An uncached paid build sends the text, voice ID, model, format, and authentication to ElevenLabs. It can use credits. Get explicit approval before sending anything. The `approvalCode` only detects changes to the plan.
:::

Provide a restricted key as `ELEVENLABS_API_KEY` to the calling process or use the `video-studio.elevenlabs` Keychain item on macOS. Keep credentials out of chat, project files, and version control.

When approved, repeat the same flags and substitute the current `approvalCode` for `PLAN_CODE`.

```bash
node "$VS" build --provider elevenlabs --voice YOUR_VOICE_ID --approve PLAN_CODE
```

If `requests` is zero, omit `--approve`. If a request fails, check provider usage and run `plan` again before retrying. Video Studio does not automatically retry failed requests.
