---
title: CLI reference
description: Find the working directory, arguments, flags, and outputs for each Video Studio command.
---

The installed Codex skill finds the CLI automatically. To run it yourself, use a [checkout with the runtime installed](../../installation/#set-up-a-checkout).

## Set the CLI path

From the repository root, set `VS` once per terminal session. Use the absolute path so it remains valid inside a film project.

```bash title="macOS"
VS="$PWD/plugins/video-studio/bin/studio.mjs"
```

```powershell title="Windows PowerShell"
$VS = (Resolve-Path .\plugins\video-studio\bin\studio.mjs).Path
```

Prefix every command below with `node "$VS"`. Run `node "$VS" --help` for the built-in summary.

## Tools and media

| Command | Result |
| --- | --- |
| `doctor` | Prints selected tools, tests a short H.264 encode, and checks the runtime. |
| `presets` | Lists formats, styles, and output sizes. |
| `voices` | Lists Kokoro voices. |
| `inspect MEDIA` | Prints media stream metadata as JSON. |
| `review MOVIE` | Samples a video and writes a sheet and report under `review/` in the current directory. |

## Initialize a project

Run `init` in a writable parent directory. The target folder must not exist.

```bash
node "$VS" init my-film --preset editorial --style folio --size wide --fps 30
cd my-film
```

All four flags are optional. `--preset` defaults to `editorial`. Style and size come from the chosen [preset](../presets/) unless overridden. `--fps` defaults to 30 and accepts 24, 25, 30, 50, or 60.

## Work inside a project

These commands expect a `studio.json` in the current directory.

| Command | Result |
| --- | --- |
| `board` | Writes a text storyboard to `review/board.md`. |
| `plan` | Prints the voice settings, uncached jobs, character count, and remote request count. |
| `build` | Generates missing speech and Blender shots as needed, schedules scenes, and writes the composition, timeline, and SRT. |
| `check` | Runs HyperFrames checks on the current composition. |
| `stills` | Captures one sample per shot under `review/stills-…/`. |
| `preview` | Prints the local editor URL and stays in the foreground until Control-C. |
| `render draft` | Exports a draft MP4 and [reviews it](../../guides/rendering/#read-the-report). |
| `render delivery` | Exports a new MP4 at delivery quality and reviews it. |

After changing project inputs, run `build` again before `check`, `stills`, `preview`, or `render`.

## Voice options

`plan` and `build` accept overrides for a single invocation. An override leaves the saved `voice` object unchanged.

| Flag | Values |
| --- | --- |
| `--provider` | `kokoro` or `elevenlabs` |
| `--voice` | A voice ID for the selected provider |
| `--speed` | Kokoro only, 0.5 to 2 |
| `--model` | ElevenLabs only, defaults to `eleven_multilingual_v2` |
| `--approve` | Only for `build --provider elevenlabs` after [explicit approval](../../guides/audio/#optional-elevenlabs-narration) of the current plan |

A plan with `selected.provider` set to `none` means that no scene requires synthesis. A film can still have recorded voices, music, and effects.
