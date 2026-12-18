---
title: Using Codex
description: Write a production brief, choose a Video Studio skill, and keep revisions focused.
---

Choose **Video Studio** in the skills picker or mention `$video-studio:video-studio` in a new thread. Give Codex an audience, a running time, a frame shape, and the material it can use. Say what you want to review first.

## Start with a brief

A useful brief states what the viewer should notice. For example, the radio in [Between stations](../examples/between-stations/) has a moving volume dial. A tracked label can explain the control while the camera moves.

> Make a ten-second product film for someone seeing this pocket radio for the first time. Start with the sound of tuning, then follow the volume dial. Use the supplied radio and music files. Show me a script and three-shot board only.

For factual videos, point to the source material, specify which claims need citations, and record uncertainty and asset rights in `brief.md`.

## Pick a skill

The main skill coordinates the specialists. You can also select one directly when you need a specific pass over a project.

| Skill | Ask it to… |
| --- | --- |
| Video Studio | Take a brief through an editable draft and review. |
| Creative Direction | Compare two ways to open the story or revise the script. |
| Storyboard | Map a line of narration to an action, duration, and cut. |
| HyperFrames Compositing | Assemble footage, titles, and sound on the HTML timeline. |
| Motion Design | Animate a diagram or orbit a local GLB model. |
| Blender Shots | Light a scene, move the camera, or track a label. |
| Audio Production | Set the voice, place effects, and prepare captions. |
| Video Review | Inspect an exported MP4 and report issues with timestamps. |

## Revise one thing at a time

Name the scene and the elements to preserve. This gives you a clear comparison between drafts.

> In the tune scene, change the label to “Volume knob.” Keep the existing camera move, audio, and timing. Rebuild, check the cached Blender shot, then render a new local draft and show me the cut into the next scene.

## Choose what leaves your machine

Codex uses your selected model for authoring. Video Studio renders locally without a HeyGen account. Setup and the first Kokoro voice run download dependencies. Use trusted media, templates, and Blender scenes.

- For **local narration**, request Kokoro or supply your own recording.
- For **ElevenLabs**, [review the text and request count](../guides/audio/#optional-elevenlabs-narration) before authorizing a paid build.
- For **review**, request local frame and audio checks. Authorize any upload for a full-video review separately.
