"""Run only inside Blender in background mode on a reviewed .blend file."""
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
import bpy, json, sys
job_path = Path(sys.argv[sys.argv.index("--") + 1])
job = json.loads(job_path.read_text(encoding="utf-8"))
scene = bpy.context.scene
if not scene.camera:
    raise ValueError("The active Blender scene needs a camera")
scene.render.engine = "CYCLES" if job["engine"] == "cycles" else "BLENDER_EEVEE"
scene.render.resolution_x, scene.render.resolution_y = job["size"]
scene.render.resolution_percentage = 100
scene.render.pixel_aspect_x = scene.render.pixel_aspect_y = 1
scene.render.fps, scene.render.fps_base = job["fps"], 1
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.film_transparent = False
scene.render.use_border = False
scene.render.use_sequencer = False
scene.render.use_compositing = False
scene.render.use_persistent_data = True
scene.render.use_file_extension = True
if job["engine"] == "cycles":
    scene.cycles.samples = job["samples"]
    scene.cycles.use_denoising = True
    scene.cycles.device = "CPU"
    if job["device"] == "metal":
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = 'METAL'
        prefs.refresh_devices()
        if not any(d.type=="METAL" for d in prefs.devices):
            raise RuntimeError("Metal unavailable. Choose cpu or check Blender device access")
        for device in prefs.devices:
            device.use = device.type == "METAL"
        scene.cycles.device = "GPU"
if job["device"] == "metal" and job["engine"] != "cycles":
    raise ValueError("Metal device selection applies to Cycles")
anchor = job.get("anchor")
obj = scene.objects[anchor["object"]] if anchor else None
track = []
for i in range(job["count"]):
    scene.frame_set(job["first"] + i)
    if obj:
        p = world_to_camera_view(scene, scene.camera, obj.matrix_world @ Vector(anchor["point"]))
        track.append([round(p.x*job["size"][0],3),round((1-p.y)*job["size"][1],3),p.z>0])
    target = job_path.parent / f"frame-{i:06}.png"
    if target.exists() and target.stat().st_size > 0:
        continue
    staged = target.with_name("pending.png")
    scene.render.filepath = str(staged)
    bpy.ops.render.render(write_still=True)
    staged.replace(target)
(job_path.parent/"track.json").write_text(json.dumps(track))
