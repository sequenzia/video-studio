# Video Studio

Video Studio brings local video production to Codex. Select Astra 6.3 in Codex, then start a new thread in any project and choose **Video Studio** from the skills picker. Codex exposes the main skill as `$video-studio:video-studio`. If your current window still shows the old skill list, restart the desktop app and open a new thread.

[Install from GitHub](../../README.md#install-video-studio) · [Project format](PROJECT.md) · [Editable example](../../examples/between-stations/studio.json)

Install Node.js 22.19 or newer with npm, uv and Google Chrome. For your first session, ask Codex to run Video Studio’s setup and doctor check. From a checkout you can run `node plugins/video-studio/bin/setup.mjs`. The original `bash plugins/video-studio/bin/setup.sh` command still works on macOS. Setup downloads the pinned dependencies into a private runtime outside your projects.

## Windows 11 x64

**Experimental.** Native Windows setup, export and the installed Codex plugin still need verification. Use PowerShell with the prerequisites above plus `ffmpeg.exe` and `ffprobe.exe` on PATH. Choose an FFmpeg build with the libx264 H.264 encoder. Blender is optional. No Bash, WSL, dedicated GPU or paid voice account is required for the editorial example.

Run these commands from the repository root. Stop if a command fails. The setup uses uv to provision Python 3.12 and Windows PowerShell to restrict access to the runtime. The doctor check prints the selected tools and tests a short H.264 encode.

```powershell
$plugin = (Resolve-Path .\plugins\video-studio).Path
$VS = Join-Path $plugin 'bin\studio.mjs'
node (Join-Path $plugin 'bin\setup.mjs')
node $VS doctor
node $VS init 'My film' --preset editorial --size hd --fps 30
Set-Location -LiteralPath 'My film'
node $VS build
node $VS check
node $VS stills
node $VS render draft
```

Expect a 6.2-second MP4 in `renders/` and a contact sheet and report in `review/`. Run `node $VS preview` and open the printed local URL. Press Ctrl+C to stop. Check headings and labels with the fonts available on your PC. Use forward slashes in project asset references such as `assets/radio.glb`.

For Blender shots use Cycles with `"device": "cpu"` or omit the device. The two promo projects request Metal. Change every Metal setting in a working copy before building on Windows. The Between stations example already defaults to CPU.

## First requests

> Use $video-studio:video-studio to turn my project into a 45-second documentary for newcomers. Find one specific example in the source material and explain it visually. Use a restrained editorial look. Give me a script and storyboard only.

> Use Video Studio to make a 12-second silent vertical product spot. Use Blender for the close-up and sync the titles to 120 BPM. Render a local draft and check the encoded frames.

> Use Video Studio to make a two-minute visual essay from my notes. Use local Kokoro voice bf_emma, original diagrams and my recorded footage. Show sources, label uncertainty and keep everything private.

> Use Video Studio to prepare an ElevenLabs narration plan for this approved script with voice ID MY_VOICE_ID. Show the exact text and character count. Do not send it yet.

For a distinctive result, share the audience, desired effect, length, shape, style references and rights-cleared assets. Ask for one representative frame early if the visual direction is uncertain. The starting layouts are intentionally editable. Replace their sample subjects and graphics.

## What ships

| Main skill or specialist | Work |
|---|---|
| Video Studio | Coordinates the production, selects techniques per shot and keeps revisions local |
| Creative Direction | Concepts, narrative treatment, research or product framing |
| Storyboard | Shot list, script, staging and timing |
| HyperFrames Compositing | Editable HTML timeline and MP4 exports |
| Motion Design | GSAP, Canvas graphics, local Three.js and GLB |
| Blender Shots | Background Cycles or EEVEE renders, tracked point labels and resumable caches |
| Audio Production | Local Kokoro, recorded audio, music, effects, opt-in ElevenLabs and scene captions |
| Video Review | Decoded stills, duration, streams, audio levels and optional authorized model review |

The 15 starters include editorial, documentary, cinematic, research, educational, explainer, product, commercial, software, social, art, music, narrative, data and a GLB model study. They share a customizable visual system. Six palettes and typography choices can be mixed with five frame sizes. Each starter is an editable starting point for the director. See [project fields and template guidance](PROJECT.md).

## Optional terminal workflow

From the root of a checkout of this repository, set VS once per terminal session. The installed Codex skill resolves its own path automatically.

```bash
VS="$PWD/plugins/video-studio/bin/studio.mjs"
node "$VS" doctor
node "$VS" presets
node "$VS" init my-film --preset editorial --size wide --fps 30
cd my-film
node "$VS" board
node "$VS" plan
node "$VS" build
node "$VS" check
node "$VS" stills
node "$VS" render draft
```

Use `node "$VS" preview` for the foreground local browser editor. Stop it with Control-C. Edit studio.json and design.html.in for durable changes. Every export has its own filename. Run `node "$VS" render delivery` for the final quality setting or `node "$VS" review /path/to/file.mp4` for a separate technical review. Inspect actual samples in review/, especially around cuts and text or camera changes. Captions are scene-level SRT files. Soundtrack analysis measures levels and stream integrity. It cannot judge speech or sync on its own.

## Voice and privacy

Kokoro runs locally. Try `node "$VS" voices` and `node "$VS" build --provider kokoro --voice am_michael`. Update studio.json to keep a profile for subsequent builds. A voice change will retime voice-driven shots. For a planning-only edit, work on a copy of the source inputs so the current cut remains valid.

For optional paid narration, create a restricted [ElevenLabs key](https://elevenlabs.io/docs/api-reference/authentication) with text-to-speech access and a usage cap. On Windows supply `ELEVENLABS_API_KEY` only to the calling process using your secret manager. On macOS you can store it in Keychain from your own Terminal at the hidden prompt. Keep -w last. Never paste a secret into a project or chat.

```bash
/usr/bin/security add-generic-password -a "$USER" -s video-studio.elevenlabs -T "" -w
```

A process-only ELEVENLABS_API_KEY takes precedence. The starter's research-video.elevenlabs Keychain item is also recognized. No key is needed for planning. The paid path uses the [ElevenLabs speech endpoint](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) directly, one uncached narration per request. The provider receives that text, the key, voice ID, model and audio format. Requests may cost credits and be retained. The plan is a character count, not a price quote.

```bash
node "$VS" plan --provider elevenlabs --voice YOUR_VOICE_ID
# After reviewing the narration and authorizing the expense
node "$VS" build --provider elevenlabs --voice YOUR_VOICE_ID --approve PLAN_CODE
```

The code checks for a changed plan. It does not establish permission on its own. The plugin does not retry failed requests. Check usage before retrying. Cached narration is reused until text or voice settings change.

The wrapper disables HyperFrames CLI and ONNX Runtime telemetry and HyperFrames update checks, drops inherited API keys from subprocesses, and uses a private runtime. It has no login, cloud-render or publish command. It is not a network firewall. Use trusted media, code and Blender files. Local builds still use Codex's configured model for authoring. Processing an entire video with Video Understanding can upload it to OpenAI. The workflow requires explicit permission for that review. Existing vendor skills and their defaults are unchanged. Select Video Studio explicitly for this workflow.

## Runtime and maintenance

The default runtime lives in `~/Library/Application Support/Video Studio/v1` on macOS and `%LOCALAPPDATA%\Video Studio\v1` on Windows. To move it, set `VIDEO_STUDIO_HOME` for both setup and use. Choose an absolute, private local directory outside projects. Use a new or empty folder without junctions or symlinks. Setup recognizes an existing installation by its `.video-studio` marker.

Override Chrome and Blender with absolute executable paths in `VIDEO_STUDIO_BROWSER` and `VIDEO_STUDIO_BLENDER`. On Windows the CLI checks system and per-user Chrome locations, then PATH. It checks PATH for Blender before searching versioned Blender Foundation folders. Video Studio prefers FFmpeg and FFprobe on PATH, with packaged Apple Silicon fallback binaries. For a current macOS system build use `brew install ffmpeg`. The first Kokoro run downloads about 340 MB of model data. macOS or Codex may request permission for local rendering, the shared runtime or Keychain.

After setup, run `node --test plugins/video-studio/tests/platform.test.mjs plugins/video-studio/tests/workflow.test.mjs` from the repo root. The paid voice tests use a mock. Run `node plugins/video-studio/tests/smoke.mjs` for an editorial draft or add `--kokoro` to test narration, caching and captions with the research preset. Each run leaves the temporary project in place for inspection. Keep credentials, caches and project outputs outside version control.

To uninstall this plugin, run `codex plugin remove video-studio@sequenzia`. If you no longer use any plugin from this marketplace, run `codex plugin marketplace remove sequenzia`. These commands leave the runtime and your projects in place.

See [OpenAI plugin packaging](https://developers.openai.com/plugins/build/plugins), [HyperFrames CLI](https://hyperframes.heygen.com/packages/cli), [Blender CLI rendering](https://docs.blender.org/manual/en/latest/advanced/command_line/render.html) and [Three.js model loading](https://threejs.org/docs/pages/GLTFLoader.html).
