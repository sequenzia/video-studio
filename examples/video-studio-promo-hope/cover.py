"""Build a companion Video Studio cover from the film and its active Blender scene.

Run from the project directory inside offline background Blender with assets/pulse.blend
open. The optional --layout-only flag refreshes the layout using a prior render.
"""
from pathlib import Path
import json, sys
poster = Path('review/cover')
art = poster / 'assets' / 'product.png'
art.parent.mkdir(parents=True, exist_ok=True)
(poster / 'video').mkdir(exist_ok=True)
if '--layout-only' not in sys.argv:
    import bpy
    scene = bpy.context.scene
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 40
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    scene.cycles.device = 'CPU'
    scene.frame_set(103)
    scene.render.filepath = str(art.resolve())
    bpy.ops.render.render(write_still=True)
if not art.is_file():
    raise FileNotFoundError('Run the cover generator with the Blender scene open first.')
film = Path('design.html.in').read_text()
base = film.split('function brand(t,last)')[0]
base = base.replace('.pin{display:none}', '.pin{display:none} .plate{filter:drop-shadow(15px 44px 40px #00031ab0);transform:translate(37px,-17px) rotate(-1deg);transform-origin:62% 48%}')
(poster/'design.html.in').write_text(base+"""
const el=document.getElementById('shot-cover');
const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;canvas.className='surface';
canvas.setAttribute('data-layout-allow-overflow','');
el.prepend(canvas);c=canvas.getContext('2d');c.lineJoin='round';c.lineCap='round';
const gl=c.createRadialGradient(1210,439,0,980,580,1280);
gl.addColorStop(0,'#163CE1');gl.addColorStop(.61,royal);gl.addColorStop(1,ink);bg(gl);
at(0,-84,0,1,()=>ribbon(1.33,false));
at(0,21,0,1,()=>ribbon(3.9,true));
mark(110,166,170);
text('Video',99,565,221,paper,'left',700,-.042);
text('Studio',99,771,221,linear(0,604,0,793,ice,cyan,blue),'left',700,-.042);
util('A PLUGIN FOR CODEX',116,879,36,paper,'left',600,.091);
for(let i=0;i<18;i++){
 let x=710+noise(i+71)*1110,y=72+noise(i+61)*865;
 circle(x,y,2+i%4,i%2?cyan:iris);
}
star(909,276,67,4,.19,cyan,.23);star(857,208,25,4,.2,paper,.23);
finish(1.5);
timeline.set('#stage',{opacity:1},{{total}});
window.__timelines={main:timeline};
</script></body></html>
""")
config = dict(version=1,title='Video Studio | Echo in Cobalt',preset='commercial',style='studio',
              size='wide',fps=30,scenes=[dict(id='cover',timing='fixed',seconds=2,
              layout='clean',heading='Video Studio',image='assets/product.png')])
(poster/'studio.json').write_text(json.dumps(config,indent=2)+'\n')
(poster/'brief.md').write_text('# Video Studio cover\n\nThe Echo in Cobalt mark and PULSE from frame 103 of the original 3D scene.\n')
