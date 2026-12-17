"""PULSE • original pocket instrument. Run from project root in background Blender."""
import bpy as b, math, sys, os
from math import sin,cos,pi,radians,exp
from mathutils import Vector, Quaternion
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.render.resolution_x=1920
sc.render.resolution_y=1080
sc.render.fps=30
sc.render.use_persistent_data=True
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.compression=10
sc.frame_end=420
sc.view_settings.view_transform='Standard'
sc.cycles.max_bounces=4
sc.cycles.diffuse_bounces=2
sc.cycles.glossy_bounces=3
sc.cycles.sample_clamp_indirect=2
sc.cycles.use_denoising=True
sc.cycles.use_adaptive_sampling=False
sc.cycles.samples=10
def rgb(h):
    c=[int(h[i:i+2],16)/255 for i in range(0,6,2)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(name,c,metal=0,rough=.38,lit=0):
    m=b.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',rgb(c)),('Metallic',metal),('Roughness',rough),('Emission Color',rgb(c)),('Emission Strength',lit)]:bs.inputs[k].default_value=v
    m.diffuse_color=rgb(c)
    return m
def put(data,name):
    o=b.data.objects.new(name,data);sc.collection.objects.link(o);return o
def mesh(name,verts,faces,loc,m,parent=None,smooth=False):
    me=b.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    me.update()
    obj=put(me,name)
    obj.parent=parent;obj.location=loc; me.materials.append(m)
    for poly in me.polygons:poly.use_smooth=smooth
    return obj
def box(name,xyz,dim,r,bevel,m,parent=None):
    w,h,d=dim
    v=[];faces=[]
    q=6 if bevel>.009 else 3
    sides=10 if r>.05 else 4
    for sign in [-1,1]:
        for j in range(q+1):
            a=(j/q if sign==1 else 1-j/q)*pi/2
            rad=r-bevel*(1-cos(a))
            z=sign*(d/2-bevel*(1-sin(a)))
            for i in range(4):
                x=(w/2-r)*[1,-1,-1,1][i]
                y=(h/2-r)*[1,1,-1,-1][i]
                for k in range(sides+1):
                    p=(i+k/sides)*pi/2
                    v.append((x+rad*cos(p),y+rad*sin(p),z))
    n=4*(sides+1)
    for i in range(len(v)-n):
        k=i+1 if i%n<n-1 else i+1-n
        faces.append((i,k,k+n,i+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
    return mesh(name,v,faces,xyz,m,parent,True)
def ring(name,xyz,r,d,bevel,m,parent=None,flutes=0):
    n=flutes*6 or (96 if r>.1 else 32)
    v=[];f=[]
    for s in [-1,1]:
        for j in range(5):
            a=j*pi/8 if s==1 else (4-j)*pi/8
            rad=r-bevel*(1-cos(a))
            for i in range(n):
                t=2*pi*i/n
                rr=rad-(.006*(1+cos(t*flutes))*cos(a) if flutes else 0)
                v.append((rr*cos(t),rr*sin(t),s*(d/2-bevel*(1-sin(a)))))
    for i in range(len(v)-n):
        k=i+1 if i%n<n-1 else i+1-n
        f.append((i,k,k+n,i+n))
    f.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
    return mesh(name,v,f,xyz,m,parent,True)
def line(name,p,rad,m,parent=None):
    c=b.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=rad;c.bevel_resolution=2
    s=c.splines.new('POLY');s.points.add(len(p)-1)
    for v,pt in zip(s.points,p):v.co=(*pt,1)
    c.materials.append(m);o=put(c,name);o.parent=parent;return o
def label(text,x,y,z,size,m,parent=None,anchor='CENTER'):
    t=b.data.curves.new('Print','FONT');t.body=text;t.size=size;t.align_x=anchor;t.align_y='CENTER';t.space_character=1.055
    t.materials.append(m);o=put(t,text);o.parent=parent;o.location=(x,y,z);return o
def key(obj,prop,fr,val):
    setattr(obj,prop,val);obj.keyframe_insert(data_path=prop,frame=fr)
porcelain=mat('Frost enamel','e3edff',.17,.32)
cobalt=mat('Echo Cobalt','122cd0',.135,.254,.085)
ink=mat('Silkscreen','040c32',0,.6)
dark=mat('Graphite','0d1a39',.42,.365)
rubber=mat('Gasket','030819',.04,.58)
metal=mat('Machined nickel','bfcbcc',.945,.23)
chrome=mat('Polished bevel','c4cecf',.965,.13)
keywhite=mat('Pearl','f6fbff',.04,.26)
cyan=mat('Glacier','0bcaff',.08,.3)
glow=mat('Phosphor','40e2ff',0,.4,1.7)
diode=mat('Indicator','496fff',0,.5,1.6)
lcd=mat('OLED','03092e',.04,.4)
grid=mat('Reticle','103a81',0,.5,.65)
# Three shells with a thin isolation joint
box('Base',(0,0,-.407),(6.0,3.48,.36),.37,.135,dark)
box('Joint',(0,0,-.244),(6.006,3.486,.077),.372,.026,rubber)
box('Deck',(0,0,-.103),(6.04,3.52,.214),.39,.073,porcelain)
for x in [-2.71,2.71]:
    for y in [-1.48,1.48]:
        ring('Recess',(x,y,.005),.064,.012,.005,ink)
        ring('Steel',(x,y,.009),.054,.015,.006,metal)
        box('Slot',(x,y,.017),(.074,.013,.005),.006,.002,ink).rotation_euler[2]=x*y
for i in range(17):
    o=box('Vents',(-2.36+i*.122,-1.74,-.384),(.065,.035,.142),.017,.012,rubber)
    o.rotation_euler[0]=pi/2
for x in [1.63,2.15]:
    for r,m,d in [(.139,rubber,0),(.117,metal,.015),(.078,ink,.026),(.061,rubber,.037)]:
        o=ring('Output',(x,-1.735-d,-.38),r,.052,.007,m);o.rotation_euler[0]=pi/2
box('Index',(0,-1.746,-.372),(.52,.103,.045),.04,.018,cobalt).rotation_euler[0]=pi/2
# Oscilloscope and marquee
box('Screen well',(-1.398,.604,.01),(2.637,1.298,.042),.143,.018,rubber)
box('Glass',(-1.398,.604,.024),(2.575,1.243,.035),.124,.016,lcd)
for i in range(13):
    x=-2.552+i*.192
    line('X',[(x,.215,.044),(x,.934,.044)],.0024,grid)
for i in range(5):
    y=.215+i*.18
    line('Y',[(-2.56,y,.044),(-.237,y,.044)],.0024,grid)
label('P U L S E',-1.905,1.432,.006,.24,ink)
label('P O C K E T   S Y N T H   /   0 1',-.663,1.423,.006,.079,ink)
for i in range(3):
    box('Brand bar',(-2.602+i*.066,1.43,.008),(.041,.172,.004),.009,.001,cobalt).rotation_euler[2]=-.32
label('OSC  1     /     SINE',-2.555,1.063,.047,.113,glow,None,'LEFT')
label('120.0   BPM',-.255,1.063,.047,.118,glow,None,'RIGHT')
for i in range(40):
    box('Memory',(-2.532+i*.058,.136,.046),(.04,.025,.005),.005,.002,diode if i<13 else grid)
scope=line('Live trace',[(0,0,0)]*128,.013,glow)
for fr in range(1,422,4):
    for i,pt in enumerate(scope.data.splines[0].points):
        u=i/127
        key(pt,'co',fr,(-2.552+u*2.304,.574+.31*sin(u*17+fr*.22)*sin(u*pi)**.4*(.72+.26*sin(fr*.14+u*10))+.046*sin(u*41-fr*.22),.06,1))
# Knob carriers, ribs, polished rings, pointers and printed scales
def dial(x,y,r,name,cap,large=False):
    h=.49 if large else .34
    root=put(None,name);root.location=(x,y,0)
    ring('Shadow',(x,y,.022),r+.039,.054,.022,rubber)
    ring('Collet',(x,y,.048),r+.022,.058,.012,chrome)
    ring('Knurl',(0,0,h/2+.067),r,h,.03,cap,root,72 if large else 50)
    ring('Polished lip',(0,0,h+.062),r-.029,.037,.011,chrome if large else dark,root)
    ring('Face',(0,0,h+.077),r-.05,.033,.014,cap,root)
    if large:
        for i in range(5):
            line('Lathe',[(cos(t*pi/64)*(.14+.036*i),sin(t*pi/64)*(.14+.036*i),h+.093) for t in range(129)],.00145,cap,root)
    box('Pointer',(0,r*.63,h+.096),(.049,r*.43,.007),.021,.002,keywhite,root)
    count=32 if large else 16
    for i in range(count+1):
        a=radians(-137+274*i/count)
        p=r+(.114 if large else .083)
        q=p+(.09 if i%4==0 else .034)
        line('Tick',[(sin(a)*k,cos(a)*k,.006) for k in [p,q]],.011 if i%4==0 else .006,ink)
    label(name.upper(),x,y-r-.099,.006,.124 if large else .094,ink)
    for f in range(1,422,3):
        a=.55+sin(f*.051+x)*1.1 if large else .6*sin(f*.043+y)
        key(root,'rotation_euler',f,(0,0,a))
dial(1.921,.78,.598,'Filter',cobalt,True)
dial(.507,1.198,.277,'Tone',dark)
dial(.507,.271,.277,'Level',dark)
# Lamp row. Each key has a separate animated cap and print.
for i in range(8):
    x=(i-3.5)*.66
    y=-.926
    box('Inset',(x,y,.006),(.636,1.027,.031),.122,.014,rubber)
    o=put(None,'PLAY' if i==7 else 'Pad '+str(i+1));o.location=(x,y,.135)
    m=[keywhite,dark,keywhite,dark,keywhite,keywhite,cyan,cobalt][i]
    box('Keycap',(0,0,0),(.58,.972,.261),.1,.062,m,o)
    if i<6:label('0'+str(i+1),-.154,.334,.132,.112,keywhite if m==dark else ink,o)
    elif i==6:
        box('Stop',(0,0,.132),(.171,.171,.004),.012,.001,dark,o)
    else:
        mesh('Play',[(-.111,-.158,.132),(.151,0,.132),(-.111,.158,.132)],[(0,1,2)],(0,0,0),keywhite,o)
    box('Lamp well',(x,-.253,.01),(.537,.065,.014),.032,.005,dark)
    led=box('Step',(x,-.253,.021),(.478,.032,.018),.016,.007,diode if i==7 else glow)
    for f in range(1,422):
        pushed=0
        if f<61 and i==7:pushed=exp(-((f-44)/3.85)**4)
        elif f>=61 and i<7:
            ph=(f-1)%60
            for j,jj in enumerate([2,0,4,1,5,3,6,4]):
                if i==jj:pushed=max(pushed,exp(-((ph-j*7.5-2)/2.1)**2))
        key(o,'location',f,(x,y,.135-.11*pushed))
        key(led,'scale',f,(1,1,1) if (i==7 or (i==int((f-1)/7.5)%7)) else (.001,)*3)
for i in range(32):
    x=(i-15.5)*.156
    line('Micro scale',[(x,-1.53,.006),(x,-1.53-(.062 if i%4==0 else .03),.006)],.005,ink)
# Separate visible backdrop from the illumination in the room.
world=b.data.worlds.new('Soundstage')
world.use_nodes=True
sc.world=world
tree=world.node_tree
bg=tree.nodes.get('Background')
bg.inputs[0].default_value=rgb('afbfd6')
bg.inputs[1].default_value=.19
ray=tree.nodes.new('ShaderNodeLightPath')
mix=tree.nodes.new('ShaderNodeMixShader')
visible=tree.nodes.new('ShaderNodeBackground')
tree.links.new(ray.outputs['Is Camera Ray'],mix.inputs[0])
tree.links.new(bg.outputs[0],mix.inputs[1])
tree.links.new(visible.outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],tree.nodes.get('World Output').inputs[0])
def panel(name,pos,dims,power,color,target=(0,0,0)):
    data=b.data.lights.new(name,'AREA');o=put(data,name)
    o.location=pos
    o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    data.shape='RECTANGLE';data.size,data.size_y=dims;data.energy=power*.535;data.color=rgb(color)[:3]
panel('Silk',(-4.3,-3.7,7.6),(5,3),615,'fffcfa')
panel('Strip',(2,4.4,3.4),(7,1.35),515,'f0f8ff')
panel('Cool edge',(5.2,-1.3,1.28),(1.8,4),240,'bbdaff')
panel('Cobalt edge',(-5,1,.05),(1.1,3.7),315,'4165ff')
panel('Kicker',(-.4,-3,-3),(4,.9),225,'66f1fe')
c=b.data.cameras.new('Prime');cam=put(c,'Camera');sc.camera=cam
c.lens=62
cam.rotation_mode='QUATERNION'
c.dof.use_dof=True
def frame(f,target,angle,elev,roll,span,offset,hue,fstop=16,dy=0):
    a,e=radians(angle),radians(elev)
    view=Vector((sin(a)*cos(e),-cos(a)*cos(e),sin(e)))
    D=span*c.lens/36
    key(cam,'location',f,Vector(target)+view*D)
    key(cam,'rotation_quaternion',f,(-view).to_track_quat('-Z','Y')@Quaternion((0,0,1),radians(roll)))
    key(c,'shift_x',f,-offset)
    key(c,'shift_y',f,dy)
    key(c.dof,'focus_distance',f,D)
    key(c.dof,'aperture_fstop',f,fstop)
    key(visible.inputs[0],'default_value',f,rgb(hue))
for i in range(60):
    t=i/59
    frame(i+1,(2.31,-.926,.244),-41+t*56,36+36*t,-9+18*t,2.95-1.46*t-.34*t**10,0,'122cd0',.52)
for i in range(180):
    t=i/179
    u=1-(1-t)**3.5
    frame(i+61,(0,0,-.03),-72+100*u+7*t-38*t**5,11+68*u-33*t**3,-8+13*u-33*t+33*t**6,8.94+4.87*u-1.18*t,.152+.011*u,'050e30',6)
for i in range(60):
    t=i/59
    frame(i+241,(0,0,-.12),49-74*t,22+18*t,18-20*t,10.47+1.56*t,.149,'66f1fe',6)
for i in range(45):
    t=i/44
    frame(i+301,(1.921,.78,.425),-63+93*t,21+41*t,-11+30*t,3.95-1.41*t,.07,'122cd0',.81)
for i in range(75):
    t=i/74
    frame(i+346,(0,0,-.16),-22+39*t,12+54*(1-(1-t)**3),-30+27*t,7.33+7.04*(1-(1-t)**6),.006,'122cd0',8,.075)
sc.frame_set(1)
sc.render.resolution_percentage=100
sc.render.image_settings.color_mode='RGB'
sc.cycles.device='CPU'
b.ops.wm.save_as_mainfile(filepath=str(Path('assets/pulse.blend').resolve()),compress=True)
if '--' in sys.argv:
    sc.render.resolution_percentage=40
    sc.cycles.samples=4
    for k in sys.argv[sys.argv.index('--')+1:]:
        sc.frame_set(int(k))
        sc.render.filepath=str(Path('review/preflight/'+k+'.png').resolve())
        b.ops.render.render(write_still=True)
