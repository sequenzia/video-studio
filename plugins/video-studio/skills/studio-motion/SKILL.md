---
name: studio-motion
description: "Design local motion graphics, diagrams, responsive titles and Three.js model shots for Video Studio."
---

# Motion design

Follow [Video Studio](../video-studio/SKILL.md) and the [project contract](../../PROJECT.md). Art-direct design.html.in for the project. Use an animated path for a journey, a camera move for scale, matching geometry to connect ideas, and motion that explains cause and effect. Do not keep an unrelated preset graphic. Recheck text fitting and contrast at delivery size.

Use seekable GSAP or explicit functions of timeline time. Keep all visual state reproducible on arbitrary frame jumps. Freeze measurement before tween callbacks. Avoid unseeded randomness, wall clocks, autoplay and perpetual animation loops. Animate children of timed nodes. For recorded footage, compare both sides of cuts.

A self-contained GLB can use the model preset. Its renderer fits the model, plays the first animation and uses a camera arc synchronized to the shot. Inspect backwards seeks and the final export for WebGL errors. For complex shader materials, simulations or exact camera replication use a [Blender plate](../studio-blender/SKILL.md).
