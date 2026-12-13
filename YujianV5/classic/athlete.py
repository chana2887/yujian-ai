import bpy,math,json,sys,os,pathlib
from math import sin,cos,pi,sqrt
from mathutils import Vector as V,Quaternion as Q,Matrix as M
from pathlib import Path
root=Path(__file__).resolve().parent
media=root/'media'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=25;sc.frame_start=1;sc.frame_end=60
colours=dict(Skin='B86B44',Bronze='92442B',Lip='5C3028',Eye='17202A',Hair='142335',HairHi='253549',Band='ADFA40',Ice='E9F5FB',Top='135B69',Marine='133449',Stripe='B7F942',Side='078F88',Pants='142339',Hem='25616A',Sole='AFC5CC',Grip='33495F',Carbon='567180',Coral='FF7A38',String='CBD7DB',Floor='0A1F2C',Court='066965',Court2='08736B',Line='B2DED8',Net='1B3641',Post='D2FE56',White='FFFFFF',Feather='F5F8ED')
mats={}
for name,s in colours.items():
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 col=[(int(s[j:j+2],16)/255)**2.2 for j in [0,2,4]]+[1]
 mat.diffuse_color=col;node=next(x for x in mat.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
 node.inputs['Base Color'].default_value=col;node.inputs['Roughness'].default_value=.38 if name in ['Carbon','Post','Sole'] else .68
 mats[name]=mat
O={}
def start():
 global vs,fs,ms,soft
 vs=[];fs=[];ms=[];soft=[]
def face(f,m,sm=True):fs.append(f);ms.append(m);soft.append(sm)
def done(name):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
 li=list(dict.fromkeys(ms))
 for m in li:me.materials.append(mats[m])
 for p,m,s in zip(me.polygons,ms,soft):p.material_index=li.index(m);p.use_smooth=s
 ob=bpy.data.objects.new(name,me);sc.collection.objects.link(ob);O[name]=ob;ob.rotation_mode='QUATERNION';start();return ob
def rings(rows,mat,sm=True,closed=False):
 n=len(rows[0]);base=len(vs)
 for r in rows:vs.extend(r)
 for k in range(len(rows)-1+closed):
  a=base+k*n;b=base+((k+1)%len(rows))*n
  for j in range(n):face([a+j,a+(j+1)%n,b+(j+1)%n,b+j],mat(k,j) if callable(mat) else mat,sm)
 if not closed:
  face([base+j for j in reversed(range(n))],mat(0,0) if callable(mat) else mat,False)
  face([base+(len(rows)-1)*n+j for j in range(n)],mat(len(rows)-2,0) if callable(mat) else mat,False)
def loft(m,rows,n=20):
 seq=[]
 for row in rows:
  z,w,d,*q=row;x,y=(q+[0,0])[:2]
  seq.append([(x+w*cos(j*2*pi/n),y+d*sin(j*2*pi/n),z) for j in range(n)])
 rings(seq,m)
def oval(m,p,r,n=16,h=10):
 x,y,z=p;a,b,d=r
 loft(m,[(z+d*sin(t),a*cos(t),b*cos(t),x,y) for t in [(j/h-.5)*3.13 for j in range(h+1)]],n)
def tube(m,a,b,r,r2=None,n=10):
 a=V(a);b=V(b);u=(b-a).normalized();side=u.orthogonal().normalized();up=u.cross(side)
 rings([[p+rad*(side*cos(j*2*pi/n)+up*sin(j*2*pi/n)) for j in range(n)] for p,rad in [(a,r),(b,r if r2 is None else r2)]],m)
def box(m,x,y,z,w,d,h):
 rings([[(x+a*w/2,y+b*d/2,z+k*h/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for k in [-1,1]],m,False)
def arc(m,pts,r):
 for a,b in zip(pts,pts[1:]):tube(m,a,b,r,n=8)
start()
# Seam-shaped jersey around the pelvis; +Y forward, Z vertical.
def fabric(k,j):
 if k==1:return 'Stripe'
 if (j+2)%16<4:return 'Side'
 return 'Top' if j<16 else 'Marine'
loft(fabric,[(-.045,.172,.119),(-.028,.171,.12),(-.021,.17,.12),(.004,.165,.117),(.045,.16,.11),(.076,.166,.116),(.105,.155,.105),(.17,.149,.103),(.235,.155,.112),(.31,.174,.119,0,.006),(.39,.204,.126,0,.006),(.45,.219,.112),(.48,.209,.098),(.504,.154,.088),(.53,.072,.074)],32)
loft('Skin',[(.465,.074,.067),(.53,.059,.06),(.595,.061,.064),(.63,.077,.07)])
loft('Marine',[(.51,.132,.084),(.531,.083,.077),(.535,.075,.071)])
loft('Stripe',[(.53,.09,.078),(.536,.076,.074)])
for sign in [-1,1]:
 arc('Ice',[(sign*.088,.04,.529),(sign*.145,.052,.506),(sign*.201,.052,.474)],.006)
for i in range(3):tube('Stripe',(.07+i*.013,.12,.385),(.062+i*.013,.121,.402+i*.003),.0036)
# Formed shorts waist
loft('Pants',[(-.123,.171,.116),(-.09,.186,.126),(-.045,.178,.124),(.022,.158,.109)])
# Back of the jersey, number 07 with cut line details
for x in [-.059,.059]:
 for dx in [-.034,.034]:
  if x<0 or dx>0:box('Ice',x+dx,-.119,.339,.016,.008,.122)
 box('Ice',x,-.119,.399,.083,.008,.016)
 if x<0:box('Ice',x,-.119,.278,.083,.008,.016)
for j in range(3):box('Stripe',(j-1)*.035,-.12,.438,.025,.008,.009)
done('Torso')
# Hair cap, headband, ears, sculpted face
loft('Skin',[(-.014,.035,.041,0,.035),(.003,.059,.067,0,.024),(.038,.079,.081,0,.012),(.085,.09,.095,0,.003),(.133,.09,.098),(.167,.083,.09),(.203,.061,.065),(.214,.03,.036)],24)
for side in [-1,1]:
 oval('Skin',(side*.088,0,.084),(.016,.011,.024))
 oval('Eye',(side*.036,.091,.094),(.009,.004,.005),10)
 tube('Hair',(side*.014,.096,.107),(side*.054,.083,.11),.004,.002)
oval('Skin',(0,.094,.072),(.013,.016,.017))
tube('Lip',(-.018,.093,.038),(.018,.093,.038),.002)
loft('Hair',[(.025,.06,.045,0,-.03),(.069,.093,.076,0,-.027),(.127,.099,.104,0,-.006),(.167,.096,.107),(.207,.076,.092,0,.006),(.229,.046,.056),(.236,.018,.028)],24)
loft('Band',[(.116,.099,.108,0,-.004),(.124,.101,.109,0,-.004),(.145,.1,.11,0,-.004)],24)
for j in range(9):
 a=(j-4)/4;oval('HairHi' if j in [2,7] else 'Hair',(.072*a,.055+.011*cos(j),.197-.023*a*a),(.028,.049,.037+.012*sin(j)),10,7)
oval('Hair',(0,-.091,.157),(.046,.052,.046))
done('Head')
for s in [-1,1]:
 tag='R' if s==1 else 'L'
 # upper arm, folded cuff and contrast seams
 loft(lambda k,j:'Stripe' if k==5 else 'Top',[(-.069,.02,.022),(-.051,.058,.058),(-.02,.077,.077),(.043,.08,.081),(.109,.077,.075),(.138,.07,.072),(.15,.071,.071),(.161,.071,.07)])
 done('Upper'+tag)

 loft('Ice',[(.188,.033,.032),(.21,.032,.031),(.239,.029,.029)])
 loft('Band',[(.2,.034,.033),(.212,.033,.032)])
 done('Fore'+tag)
 oval('Skin',(0,0,.037),(.036,.039,.057))
 for j in range(4):oval('Skin',((j-1.5)*.016,.025,.066),(.012,.024,.023),10,6)
 oval('Skin',(s*.027,.026,.051),(.014,.027,.016),10,7)
 done('Hand'+tag)
 loft(lambda k,j:'Hem' if k==5 else ('Side' if j in [0,19] else 'Pants'),[(-.07,.063,.082),(-.023,.089,.11),(.037,.096,.116),(.115,.099,.112),(.18,.095,.103),(.206,.094,.102),(.214,.096,.103),(.229,.096,.1)])
 done('Thigh'+tag)

 loft(lambda k,j:'Marine' if k in [1,3] else 'Ice',[(.228,.045,.047),(.245,.044,.046),(.254,.043,.045),(.266,.04,.042),(.275,.039,.042),(.37,.034,.037),(.418,.035,.036)])
 done('Shin'+tag)
 # Shoes have flat soles, lacing, lateral panels and segmented footbed
 loft('Sole',[(-.084,.049,.13,0,.054),(-.08,.055,.142,0,.055),(-.06,.057,.145,0,.055)])
 loft('Ice',[(-.062,.057,.144,0,.055),(-.042,.057,.143,0,.055),(-.029,.053,.138,0,.051),(-.014,.049,.091,0,.012),(.012,.044,.062,0,-.01),(.023,.036,.049,0,-.008)])
 for d in [-1,1]:
  arc('Top',[(d*.05,-.004,-.01),(d*.057,.037,-.048),(d*.049,.111,-.035)],.006)
 for j in range(4):tube('Marine',(-.025,.053+j*.014,.008-j*.009),(.025,.053+j*.014,.008-j*.009),.0025)
 box('Stripe',0,-.076,-.034,.05,.016,.023)
 done('Shoe'+tag)
# Racket: grip origin, strings, grommet rim
tube('Grip',(0,0,-.072),(0,0,.108),.015,.011)
for i in range(11):tube('Carbon',(0,0,-.062+.014*i),(0,0,-.058+.014*i),.015-i*.00029)
tube('Band',(0,0,-.078),(0,0,-.066),.017)
tube('Ice',(0,0,.105),(0,0,.339),.007,.005)
tube('Stripe',(0,0,.116),(0,0,.19),.007)
tube('Carbon',(0,0,.32),(0,0,.353),.006,.009)
def rim(t):return (.103*sin(t),0,.47-.133*cos(t))
for i in range(60):
 a=i*2*pi/60;b=(i+1)*2*pi/60
 tube('Stripe' if 22<i<37 or 4<i<10 or 49<i<55 else 'Carbon',rim(a),rim(b),.0068,n=8)
for j in range(-9,10):
 a=j/10;d=sqrt(1-a*a)
 tube('String',(.103*a,0,.47-.133*d),(.103*a,0,.47+.133*d),.0007,n=5)
 tube('String',(-.103*d,0,.47+.133*a),(.103*d,0,.47+.133*a),.0007,n=5)
done('Racket')
# Shuttlecock local +Z toward cork
oval('Feather',(0,0,.007),(.013,.013,.014))
tube('Top',(0,0,-.006),(0,0,.001),.013)
for j in range(16):
 a=2*pi*j/16
 tube('Feather',(.011*cos(a),.011*sin(a),-.005),(.031*cos(a),.031*sin(a),-.064),.001,.006,n=6)
done('Shuttle')
# Scene geometry
box('Floor',0,0,-.085,15.8,22,.15)
box('Court',0,0,-.01,6.1,13.4,.02)
box('Court2',0,0,.0003,5.18,13.38,.0005)
for x in [-3.03,-2.57,2.57,3.03]:box('Line',x,0,.001,.04,13.4,.002)
for y in [-6.68,-5.94,-1.98,1.98,5.94,6.68]:box('Line',0,y,.001,6.1,.04,.002)
for s in [-1,1]:box('Line',0,4.34*s,.001,.04,4.72,.002)
done('Court')
for s in [-1,1]:
 tube('Post',(s*3.05,0,0),(s*3.05,0,1.55),.029)
 box('Marine',s*3.13,0,.046,.23,.44,.092)
for j in range(123):
 x=(j-61)*.05;box('Net',x,0,1.15,.004,.004,.76)
for j in range(16):box('Net',0,0,.776+.05*j,6.1,.004,.004)
box('Ice',0,0,1.522,6.14,.012,.036)
box('Ice',0,0,.78,6.1,.009,.009)
done('CourtNet')

# Original movement study. Key poses manually blocked against side-view footage.
def unit(a):return V(a).normalized()
UP=V((0,0,1))
def direction(v):return UP.rotation_difference(unit(v))
def yaw(deg):return Q(UP,math.radians(deg))
def interp(table,t):
 for i in range(1,len(table)):
  if t<=table[i][0]:
   a,b,c,d=[table[max(0,min(len(table)-1,j))] for j in [i-2,i-1,i,i+1]]
   f=min(1,max(0,(t-b[0])/(c[0]-b[0])))
   return [v+(w-v)*(3-2*f)*f*f+((w-u)*(1-f)-(x-v)*f)*.5*f*(1-f) for u,v,w,x in zip(a[1:],b[1:],c[1:],d[1:])]
 return table[-1][1:]
# phase, hipY, hipZ, shoulder yaw, torso lean, lean toward left, gaze pitch, upper arm vector, forearm vector, racket vector, non-playing arm
keys=[
[0,-.15,.91,-8,4,0,3, .22,.18,-1, .03,1,.38, .14,.22,1, -.25,.3,-1,.2,1,.4],
[7,-.14,.91,-13,3,0,5, .3,.09,-1, .04,1,.4, .1,.14,1, -.28,.35,-1,.22,1,.34],
[12,-.115,.89,-35,0,3,13, .67,-.48,-.63, .06,.6,.98, -.14,-.17,1, -.12,.92,-.28,.05,1,.16],
[18,-.075,.87,-57,-8,4,23, .49,-.94,-.09, .12,.14,1, -.14,-.8,.79, -.09,1,.31,0,1,.46],
[25,-.05,.856,-61,-13,6,30, .43,-1,.05, .17,.06,1, -.12,-.91,.45, -.11,1,.37,.13,1,.49],
[28,-.026,.862,-55,-14,7,32, .52,-.95,.1, .17,-.2,1, -.18,-1,.25, -.13,1,.43,.13,1,.56],
[31,.012,.882,-36,-12,9,32, .59,-.51,.62, .12,-.94,.62, -.12,-.86,-.45, -.3,1,.11,.74,.67,.35],
[33,.039,.898,-15,-6,9,32, .4,.18,.97, .07,-.76,.7, -.26,-.99,-.23, -.47,.78,-.51,.79,.47,.33],
[34,.055,.91,-3,-2,10,28, .3,.38,1,.02,-.27,1, -.18,-.79,.66, -.57,.73,-.76,.78,.36,.37],
[35,.07,.916,9,2,10,23, .18,.42,1,-.03,.12,1, -.1,.28,1, -.56,.58,-.8,.94,.24,.46],
[36,.084,.904,20,8,11,18, .03,.78,.73, -.17,.77,.64, -.15,1,.2, -.63,.44,-.9,.89,.3,.42],
[38,.112,.878,36,14,9,11, -.3,1,.12, -.39,.95,-.13, -.51,.68,-.62, -.57,.22,-1,.62,.78,.39],
[42,.14,.871,44,16,6,6, -.48,.76,-.64, -.78,.15,-.64, -.94,.14,-.5, -.66,.22,-1,.38,.99,.37],
[46,.146,.875,43,14,5,5, -.44,.52,-.84,-.96,.1,-.57,-.81,.13,-.61,-.56,.19,-1,.22,.95,.13],
[53,.13,.887,23,9,3,4, -.17,.57,-.91,-.7,.66,-.74,-.35,.59,-.77,-.47,.03,-1,.21,.69,-.77],
[59,.104,.898,9,7,1,5,.13,.53,-.96,-.21,.91,-.46,-.1,1,-.33,-.45,.27,-1,.4,.9,-.4]]
def curve(s):
 s=min(1,max(0,s));return s*s*(3-2*s)
def solve(i,which):
 # Guide the weight shift from tracked pelvis, suppress sudden landmark switches.
 B=which=='u0'
 U=records[which]
 phase=interp([[0,0],[8,9],[22,21],[31,28],[37,35],[45,43],[59,59]],i)[0] if B else i
 T=interp(keys,phase)
 y,h,turn,lean,bank,look=T[:6];motion={}
 def put(n,v,q=Q(),scale=1):
  motion[n]=[list(V(v)),list(q),scale]
 samples=[f for f in U[max(i-2,0):i+3] if f['world'] and min(f['p'][k]['v'] for k in [11,12,23,24])>.52]
 if samples:
  sx=sum((f['world'][11][0]+f['world'][12][0])/2 for f in samples)/len(samples)
  lean+=max(-4,min(4,sx*50))
  y+=max(-.028,min(.028,(sum((f['p'][23]['x']+f['p'][24]['x'])/2 for f in samples)/len(samples)-.53)*.3))
 if B:turn*=.87;lean*=.88;bank*=.9
 rootp=V((.012-.065*curve((phase-27)/15),y,h))
 torso=Q((1,0,0),math.radians(-lean))@Q((0,1,0),math.radians(-bank))@yaw(turn)
 hp=yaw(turn*.58)
 put('Torso',rootp,torso)
 neck=rootp+torso@V((0,.006,.57))
 put('Head',neck,Q((1,0,0),math.radians(look))@yaw(turn*.21))
 for s,tag in [(1,'R'),(-1,'L')]:
  # Ankle targets and analytic knee pole
  left=s<0
  hip=rootp+hp@V((s*.093,0,-.035))
  step=curve((phase-12)/10);push=curve((phase-30)/10)
  z=.085+(.068*sin(step*pi) if left else .061*push)
  ankle=V((s*(.157+.017*step),-.13+.477*step if left else -.225+.044*push,z))
  reach=ankle-hip;d=reach.length;axis=reach.normalized()
  pole=yaw(-8 if left else -47+41*push)@V((0,1,0))
  pole=(pole-axis*pole.dot(axis)).normalized()
  knee=(hip+ankle)*.5+pole*sqrt(max(.001,.419**2-(d*.5)**2))
  for base,A,Bp,L in [('Thigh',hip,knee,.422),('Shin',knee,ankle,.413)]:
   put(base+tag,A,direction(Bp-A),(Bp-A).length/L)
  put('Shoe'+tag,ankle,yaw(-4 if left else -52+44*push)@Q((1,0,0),-.38*(0 if left else push)))
  shoulder=rootp+torso@V((s*.196,0,.446))
  upper=unit(T[15:18] if left else T[6:9]);fore=unit(T[18:21] if left else T[9:12])
  if B and not left:
   fore=Q((1,0,0),.25*sin(pi*curve((phase-26)/15)))@fore
  elbow=shoulder+upper*.303;wrist=elbow+fore*.266
  put('Upper'+tag,shoulder,direction(upper))
  put('Fore'+tag,elbow,direction(fore))
  put('Hand'+tag,wrist,direction(fore))
  if not left:
   grip=wrist+fore*.058
   shaft=unit(T[12:15])
   side=V((1,0,0));side=(side-shaft*shaft.dot(side)).normalized()
   rot=M((side,shaft.cross(side),shaft)).transposed().to_quaternion()@yaw(-23+28*curve((phase-32)/4))
   put('Racket',grip,rot)
   sweet=grip+shaft*.47
 return motion
records={s:json.loads((root/'tracking'/(s+'.json')).read_text(encoding='utf8'))['frames'] for s in ['u2','u0']}
tracks={n:[solve(i,n) for i in range(60)] for n in records}
def sweet(state):
 p,q,l=state['Racket'];return V(p)+Q(q)@V((0,0,.47))
for name,frames in tracks.items():
 hit=35 if name=='u2' else 37
 a=sweet(frames[hit])
 print('impact proxy',name,a)
 for i,f in enumerate(frames):
  t=(i-hit)/(25 if i<hit else 59-hit)
  if t<0:
   pos=a+V((.18,-4.8,-2.1))*t+V((0,0,-1.05*t*t))
   vel=V((-.18,-4.8,-2.1-2.1*t))
  else:
   pos=a+V((.65,10.9,0))*(1-(1-t)**1.8)+V((0,0,10*t*(1-t)-a.z*t))
   vel=V((.65,10.9,0))*1.8*(1-t)**.8+V((0,0,10-20*t-a.z))
  f['Shuttle']=[list(pos),list(direction(vel)),1]
(root/'tracks.json').write_text(json.dumps(tracks,separators=(',',':')),encoding='utf8')
for i,f in enumerate(tracks['u2']):
 for key,(p,q,l) in f.items():
  o=O[key];o.location=V(p)+V((0,-5,0));qr=Q(q)
  if i and qr.dot(o.rotation_quaternion)<0:qr.negate()
  o.rotation_quaternion=qr;o.scale.z=l
  for prop in ['location','rotation_quaternion','scale']:o.keyframe_insert(data_path=prop,frame=i+1)
for number,label in [(1,'Ready'),(26,'Load'),(34,'Acceleration'),(36,'Contact estimate'),(44,'Follow through'),(60,'Recover')]:sc.timeline_markers.new(label,frame=number)
sc.frame_set(36)
sc.world=bpy.data.worlds.new('Studio');sc.world.color=(.17,.21,.25)
for p,power,size in [((4,-3,7),780,5),((-3,-7,4),440,4)]:
 light=bpy.data.lights.new('Softbox','AREA');light.energy=power;light.shape='DISK';light.size=size
 obj=bpy.data.objects.new('Softbox',light);sc.collection.objects.link(obj);obj.location=p;obj.rotation_euler=(V((0,-5,1))-V(p)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.objects.new('Replay',bpy.data.cameras.new('Replay'));sc.collection.objects.link(cam);cam.location=(4.42,-1.67,2.02);cam.rotation_euler=(V((0,-5,1.37))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=43;sc.camera=cam
sc.render.resolution_x=1200;sc.render.resolution_y=1000;sc.render.resolution_percentage=100
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   s=area.spaces.active;s.region_3d.view_perspective='CAMERA';s.overlay.show_overlays=False;s.shading.color_type='MATERIAL'
sc.render.fps=25
sc['description']='Yujian 3.0 | MultiSenseBadminton Sub01 • manually corrected performance study • illustrative shuttle path'
bpy.ops.export_scene.gltf(filepath=str(root/'athlete.glb'),export_format='GLB',export_animations=False,export_yup=True,export_cameras=False,export_lights=False)
print('GLB READY')
# Continuous surfaces from sleeve to wrist and shorts to sock, dual-quaternion deformation.
import struct
arm=bpy.data.armatures.new('Yujian athlete')
rig=bpy.data.objects.new('Limb rig',arm);sc.collection.objects.link(rig)
rig.show_in_front=False;rig.hide_render=True
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
segments=[]
for side in ['R','L']:
 for upper,lower,L,R in [('Upper','Fore',.303,.266),('Thigh','Shin',.422,.413)]:
  a=upper+side;b=lower+side
  x=(1 if side=='R' else -1)*(.2 if upper=='Upper' else .1)
  z=1.38 if upper=='Upper' else .9
  p=V((x,-5,z))
  bone=arm.edit_bones.new(a);bone.head=p;bone.tail=p+V((0,0,-L))
  tip=arm.edit_bones.new(b);tip.head=bone.tail;tip.tail=tip.head+V((0,0,-R));tip.parent=bone;tip.use_connect=True;tip.inherit_scale='NONE'
  segments.append((a,b,L,R,p))
bpy.ops.object.mode_set(mode='OBJECT')
parts=[];specs=[]
for a,b,L,R,p in segments:
 hand=a.startswith('Upper')
 samples=[(.116,.06),(.146,.056),(.17,.054),(.20,.052),(.25,.044),(.277,.041),(.292,.04),(.303,.041),(.314,.04),(.33,.043),(.363,.046),(.395,.041),(.448,.035),(.48,.03),(.53,.025),(.574,.024)] if hand else [(.175,.084),(.217,.078),(.26,.071),(.317,.063),(.37,.055),(.397,.053),(.41,.052),(.422,.053),(.434,.051),(.45,.05),(.489,.056),(.529,.06),(.565,.055),(.607,.049),(.637,.044),(.676,.038)]
 n=20
 rings([[p+V((r*cos(-j*2*pi/n),r*1.03*sin(-j*2*pi/n),-z)) for j in range(n)] for z,r in samples],'Skin')
 obj=done('Surface_'+a);parts.append(obj);specs.append(a)
 g1=obj.vertex_groups.new(name=a);g2=obj.vertex_groups.new(name=b)
 for k,(z,r) in enumerate(samples):
  t=curve((z-L+.048)/.096)
  ids=list(range(k*n,(k+1)*n));g1.add(ids,1-t,'REPLACE');g2.add(ids,t,'REPLACE')
 mod=obj.modifiers.new('Sport skin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
# Each pair shares an elbow or knee. The POSE matrix is in scene metres.
def poseone(f):
 for a,b,L,R,p in segments:
  for name in (a,b):
   pos,q,l=f[name]
   bone=rig.pose.bones[name];bone.rotation_mode='QUATERNION'
   rot=Q(q)@Q((1,0,0),pi/2)
   target=M.LocRotScale(V(pos)+V((0,-5,0)),rot,V((1,l,1)))
   if name==a:bone.matrix_basis=arm.bones[a].matrix_local.inverted()@target
   else:
    bone.matrix_basis=arm.bones[b].convert_local_to_pose(target,arm.bones[b].matrix_local,parent_matrix=par,parent_matrix_local=arm.bones[a].matrix_local,invert=True)
   par=target
baked=bytearray()
prev={}
for group in ['u0','u2']:
 for i,f in enumerate(tracks[group]):
  poseone(f)
  if group=='u2':
   for bone in rig.pose.bones:
    if bone.name in prev and bone.rotation_quaternion.dot(prev[bone.name])<0:bone.rotation_quaternion.negate()
    prev[bone.name]=bone.rotation_quaternion.copy()
    for prop in ('location','rotation_quaternion','scale'):bone.keyframe_insert(data_path=prop,frame=i+1)
  bpy.context.view_layer.update()
  dg=bpy.context.evaluated_depsgraph_get()
  for obj in parts:
   ev=obj.evaluated_get(dg)
   for v in ev.data.vertices:
    x,y,z=v.co;baked.extend(struct.pack('<hhh',round(4000*x),round(4000*z),round(-4000*y)))
   assert len(ev.data.vertices)==320
(root/'skin.bin').write_bytes(baked)
sc.frame_set(36)
rig.hide_set(True)
rig.select_set(False)
print('SKIN READY',len(baked))


# Standalone Blender review tools, excluded from GLB to let the browser toggle its own overlays.
cam2=bpy.data.objects.new('Court overview',bpy.data.cameras.new('Court overview'))
sc.collection.objects.link(cam2);cam2.location=(14,-9,11);cam2.data.lens=39
cam2.rotation_euler=(V((0,0,.85))-cam2.location).to_track_quat('-Z','Y').to_euler()
path=[V(f['Shuttle'][0])+V((0,-5,0)) for f in tracks['u2'][35:]]
arc('Coral',path,.015)
for j,p in enumerate(path):
 if j%2==0:oval('Ice',p,(.03,.03,.03))
p=path[-1]
arc('Stripe',[(p.x+.26*cos(j*pi/16),p.y+.26*sin(j*pi/16),.02) for j in range(33)],.02)
done('Teaching path - illustrative only')
O['Teaching path - illustrative only'].hide_set(True)
O['Teaching path - illustrative only'].hide_render=True
sc.render.filepath='//frames/replay-'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Yujian-Athlete-3.blend'),compress=True)
