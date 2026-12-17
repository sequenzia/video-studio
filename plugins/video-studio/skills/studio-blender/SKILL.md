---
name: studio-blender
description: "Create, cache and combine local Blender shots, camera tracks or GLB models with Video Studio."
---

# Blender shots

Read [Video Studio](../video-studio/SKILL.md) and [the Blender fields](../../PROJECT.md). Use reviewed .blend files or construct the scene with bpy in a fresh background process. Use the actual Blender application binary. Pass --background --factory-startup --offline-mode --disable-autoexec before opening files and --python-exit-code 1 before a reviewed script. Never run an unknown project script, enable an add-on, open a live MCP listener or reset the user's interactive scene. Offline mode is not a security sandbox.

Block camera and lighting first. Make a low-cost still from each important viewpoint. Inspect object proportions, contact, motion continuity and framing. Use Cycles CPU on Windows. Metal requires a compatible Mac and Cycles. Use EEVEE for rasterized looks. Choose the shot's final frame rate before animating. Bake simulations and pack resources. List external dependency files in blender.dependencies so the cache knows when they change.

The plugin renders isolated PNGs and encodes a local clip. Change the overlay label or title without recomputing 3D. The animation's anchor uses object-local coordinates projected to pixels. Check visibility, occlusion and label margins manually. For a moving camera or vertical crop, revisit the source composition. No automatic occlusion detection. Use model shots for portable self-contained GLBs. Keep the .blend master as the editable authority.
