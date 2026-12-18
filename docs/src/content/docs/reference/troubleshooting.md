---
title: Troubleshooting
description: Resolve missing tools, stale builds, timing errors, interrupted jobs, and voice plan problems.
---

Start with `node "$VS" doctor` after [setting the CLI path](../cli/#set-the-cli-path). In Codex, ask Video Studio to run the same check and show the first error.

## The skill is missing

Run `codex plugin list --marketplace sequenzia --json`. If Video Studio is missing, repeat [the registration steps](../../installation/#install-in-codex). If it is installed, open a new thread. Restart the desktop app if the picker hasn't refreshed.

## Doctor cannot find a tool

| Symptom | Try this |
| --- | --- |
| Missing or incomplete runtime | Run `node plugins/video-studio/bin/setup.mjs` from the checkout root. If you moved the runtime, check `VIDEO_STUDIO_HOME` in this session. |
| Missing FFmpeg or FFprobe | Put both executables on `PATH`. For an H.264 encode failure, use an FFmpeg build with libx264. |
| Chrome unavailable | Set `VIDEO_STUDIO_BROWSER` to the absolute path of the Chrome executable. On Windows point to the `.exe` file. |
| Blender unavailable | For `.blend` shots, set `VIDEO_STUDIO_BLENDER` to the absolute executable path. You can continue with `editorial` without Blender. |
| Metal requires Cycles on macOS | Set every Blender device to `"cpu"` in a working copy or remove the device fields. |

Run `doctor` again to check the selected paths. The first Kokoro synthesis can still require a model download after the library check passes.

## The build is out of date

**Run build first** or **Source changed since build** means the project inputs need a fresh build. Confirm you're in the folder that contains `studio.json`. Run `build` and `check` again.

**Generated video/index.html changed** means the generated page differs from the last build. Save a copy outside `video/`. Merge the desired edits into `design.html.in`, then move the edited generated file aside and rebuild.

**Another job holds .studio/busy.lock** means a build or render may still be running. Read the PID in the lock and check the process in Activity Monitor or Task Manager. Clear only a stale lock after confirming the job ended. Keep `.studio/shots/` for the next build.

## A scene fails timing checks

- **Speech runs past a scene.** Shorten the line, extend the shot, or use voice timing. Check the measured recording length with `inspect`.
- **Video ends before a scene.** Reduce the source offset or use `"timing": "clip"` to match the available footage.
- **Effect starts outside a scene.** Set `at` to a time in seconds from the start of the named scene, before its end.
- **Media must be a relative path under assets/.** Copy the file into the project and use `assets/demo.mp4`, including on Windows.

## The voice plan changed

Run `plan` again with the same provider, voice, and model you intend to build with. Cached takes, script edits, and profile changes affect the remaining jobs. If there are new paid requests, [review them again](../../guides/audio/#optional-elevenlabs-narration). Never reuse an old approval code.
