---
name: video-studio
description: "Direct and produce local videos across genres. Use for Video Studio requests, film or motion design projects, editable clips, and work combining HyperFrames, Blender, Kokoro or approved ElevenLabs narration."
---

# Video Studio

Use the active Codex model as the director. No separate model API key. Take the user’s requested creative role, from brainstorming through delivery. A request for advice or a script does not authorize an export. A request for a finished film includes local generation, review and iteration.

Resolve the installed plugin root two levels above this skill, set VS to its absolute `bin/studio.mjs` path and run `node "$VS" COMMAND`. The parent of skills/ contains [the project format](../../PROJECT.md) and [example shots](../../presets/formats.json). Use the installed wrapper, never a same-named binary in the user's project.

- Keep renders, previews and media processing local. Do not use the upstream HyperFrames or media-use skills, their login and reporting steps, hosted rendering, publishing or external generation tools. Trust only reviewed templates, Blender files and assets. Downloading packages or models may require network access. There is no network firewall.
- Never infer permission for paid narration from a request for high quality. Use Kokoro when narration is requested without a provider. Use silence, music or existing footage when those fit the brief. For ElevenLabs consult [audio](../studio-audio/SKILL.md) first. Do not send drafts to Video Understanding unless the user authorizes upload.
- Keep credentials and private source notes out of the served video directory. Leave application settings, other skills and project dependencies alone.

## First run

On a request that needs video tools, run `node "$VS" doctor`. If the runtime is missing and downloads are authorized, run the installed plugin's `bin/setup.mjs` once and repeat the check. In PowerShell use `node (Join-Path (Split-Path -Parent $VS) 'setup.mjs')`. In a macOS shell use `node "$(dirname "$VS")/setup.mjs"`. Installation uses Node 22.19+, npm, uv and Chrome. The first local narration downloads about 340 MB of Kokoro models. Blender is optional unless rendering a .blend scene. No dependencies are needed to draft a script in chat. Do not run setup on every request.

Windows 11 x64 is experimental. Use native PowerShell and require FFmpeg with libx264 and FFprobe on PATH. Use Cycles CPU for Blender shots. If a project requests Metal, explain the incompatibility and use a working copy for CPU changes. Check line breaks and label positions with the available fonts. On Windows, optional ElevenLabs access uses a process-only `ELEVENLABS_API_KEY`.

## Direct

Find project-specific guidance, style references, assets, pronunciations and publication constraints. Preserve existing work. Pick an audience, one central idea, an emotional arc and a visual device. Avoid generic sequences of title cards. Load [direction](../studio-direction/SKILL.md) for concepts and scripts or [storyboarding](../studio-board/SKILL.md) for a shot list. With a complete brief, proceed. Ask only when a missing choice materially affects the result.

## Produce

1. Run `doctor` and `presets`. In the parent folder, `init NEW_DIR --preset NAME --size wide` creates an example. Change to that folder. In existing projects read studio.json, design.html.in and brief.md first. Never initialize over a project.
2. Replace sample content. Use studio.json for shots and timings, design.html.in for the project's own look. Use creative layouts appropriate to the content. The examples are starting points. The actual template is editable code. Write source notes in brief.md. Run `board` for a text storyboard and `plan` for voice usage.
3. Choose per shot. [HyperFrames](../studio-composite/SKILL.md) assembles the timeline. [Motion](../studio-motion/SKILL.md) handles animated typography, custom diagrams and Three.js. [Blender](../studio-blender/SKILL.md) handles modeling, materials, lighting, simulation and tracked labels. [Audio](../studio-audio/SKILL.md) handles speech and mixing. Reuse the same assets and cached shots across revisions.
4. Run `build` then `check` and `stills`. Examine representative frames, correct issues and rebuild. Offer `preview` if interactive local review is useful. For an export use `render draft` or `render delivery`, then [review](../studio-review/SKILL.md) the actual file. Report the rendered path, duration, voice choice, known limitations, source folder and any material assumptions.
