---
name: studio-composite
description: "Assemble local Video Studio media, overlays, timed HyperFrames scenes, source clips and editable exports."
---

# HyperFrames compositing

Use [Video Studio](../video-studio/SKILL.md) and [project fields](../../PROJECT.md). Limit the server to the video subdirectory through the plugin CLI. Use local files. Keep design.html.in authoritative. If someone edited video/index.html in Studio, preserve it first, merge those changes back into the template, and move the edited file aside before rebuilding.

Keep one root composition and paused GSAP timeline. Each timed visual has a stable ID, start, positive duration and lane. Timed videos are siblings of the overlay, never inside another timed element. Set sourceVolume only when keeping source audio. Check trim points, overlays and sound across cuts. Build placeholders for static assets inside the project and reference them locally.

Use `build` after every input change. `preview` runs a local foreground server and prints a URL. Stop it when no longer needed. It offers vendor controls, which are outside the local workflow. Use the plugin's render command to export. Keep caches and renders out of published paths. Review the result with [local checks](../studio-review/SKILL.md).
