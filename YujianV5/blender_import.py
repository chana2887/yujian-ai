"""Use Blender 4.5 background mode. No changes to the template or the input JSON."""
import bpy,sys,json,math
from pathlib import Path
from mathutils import Vector as V, Quaternion as Q, Matrix as M
root=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
fn=Path(args[0]).resolve() if args else root/'Yujian-motion-A.json'
target=Path(args[1]).resolve() if len(args)>1 else fn.with_suffix('.blend')
assert target.suffix=='.blend' and not target.exists(),'Select a new .blend filename'
data=json.loads(fn.read_text(encoding='utf-8-sig'))
assert data['format']=='yujian-5' and 1<=len(data['frames'])<=300
bpy.ops.wm.open_mainfile(filepath=str(root/'classic'/'Yujian-Athlete-3.blend'),load_ui=False)
sc=bpy.context.scene
rig=bpy.data.objects['Limb rig']
O=bpy.data.objects
sc.frame_start=1;sc.frame_end=len(data['frames']);sc.render.fps=25
sc['description']='Yujian 5.0 | '+data['method']+' | Estimated racket and depth. No tracked shuttle.'
sc['source_start_seconds']=data['frames'][0]['t']
sc.timeline_markers.clear()
first=next(f['pose'] for f in data['frames'] if f['pose'])
parts=list(first.keys())
meshes=[O[k] for k in parts]+[o for o in O if o.name.startswith('Surface_')]
for o in meshes+[rig]:o.animation_data_clear()
O['Shuttle'].animation_data_clear();O['Shuttle'].hide_viewport=True;O['Shuttle'].hide_render=True
for obj in O:
 if obj.name.startswith('Teaching path'):obj.hide_viewport=True;obj.hide_render=True
rig.animation_data_clear()
previous={}
def continuous(key,q):
 if key in previous and previous[key].dot(q)<0:q.negate()
 previous[key]=q.copy()
 return q
def key(o,i,*keys):
 for k in keys:o.keyframe_insert(data_path=k,frame=i)
def pose(f,i):
 for name,(p,q) in f.items():
  ob=O[name];ob.location=V(p);ob.rotation_mode='QUATERNION'
  ob.rotation_quaternion=continuous(name,Q(q));ob.scale=(1,1,1)
  key(ob,i,'location','rotation_quaternion')
 for tag in 'RL':
  for a,b in [('Upper','Fore'),('Thigh','Shin')]:
   for name in [a+tag,b+tag]:
    bone=rig.pose.bones[name];bone.rotation_mode='QUATERNION'
    p,q=f[name]
    rot=Q(q)@Q((1,0,0),math.pi/2)
    goal=M.LocRotScale(V(p),rot,V((1,1,1)))
    if name==a+tag:bone.matrix_basis=rig.data.bones[name].matrix_local.inverted()@goal
    else:bone.matrix_basis=rig.data.bones[name].convert_local_to_pose(goal,rig.data.bones[name].matrix_local,parent_matrix=par,parent_matrix_local=rig.data.bones[a+tag].matrix_local,invert=True)
    par=goal;bone.rotation_quaternion=continuous('bone'+name,bone.rotation_quaternion.copy())
    key(bone,i,'location','rotation_quaternion','scale')
if data.get('anchors'):
 for f,t in data['anchors']:
  if t in [0,25,26,35,38,43,55,59]:sc.timeline_markers.new({0:'Ready',25:'Load',26:'Load',35:'Overhead - estimated',38:'Drive',43:'Follow',55:'Recover',59:'End'}[t],frame=f+1)
lastFlag=None
for i,f in enumerate(data['frames'],1):
 visible=bool(f['pose'])
 for o in meshes:
  o.hide_viewport=o.hide_render=not visible or (o.name=='Racket' and not data['racket'])
  key(o,i,'hide_viewport','hide_render')
 if visible:pose(f['pose'],i)
 flag='Missing' if not visible else 'Interpolated' if f['estimated'] else f.get('flag')
 if flag and flag!=lastFlag:sc.timeline_markers.new(flag,frame=i)
 lastFlag=flag
cam=sc.camera;cam.animation_data_clear()
if data['corners']:
 cam.location=(8,-12,9);cam.rotation_euler=(V((0,0,.5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=28
elif data.get('anchors'):
 p=V((0,first['Torso'][0][1]+.28,1.28))
 cam.location=p+V((-4.48 if data.get('facing')=='left' else 4.48,2.1,.52))
 cam.rotation_euler=(p-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=32
else:
 for i,f in enumerate(data['frames'],1):
  if not f['pose']:continue
  p=V(f['pose']['Torso'][0]);p.z=1.22
  cam.location=p+V((-2.22,-3.34,.84));cam.rotation_euler=(p-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=28
  key(cam,i,'location','rotation_euler')
for ob in O:
 if ob.type=='LIGHT':
  ob.location.y+=1.6
  ob.rotation_euler=(V((0,-3.4,1.0))-ob.location).to_track_quat('-Z','Y').to_euler()
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   s=area.spaces.active;s.region_3d.view_perspective='CAMERA';s.overlay.show_overlays=False;s.shading.color_type='MATERIAL'
sc.frame_set(next(i for i,f in enumerate(data['frames'],1) if f['pose']))
err=0
for i,f in enumerate(data['frames'],1):
 if not f['pose']:continue
 sc.frame_set(i)
 for name in ('UpperR','UpperL','ForeR','ForeL','ThighL','ThighR','ShinR','ShinL'):
  expected=V(f['pose'][name][0]);actual=rig.pose.bones[name].head
  err=max(err,(expected-actual).length)
print('maximum bone origin discrepancy',err)
assert err<.0005
sc.frame_set(min([i for i,f in enumerate(data['frames'],1) if f['pose']],key=lambda i:abs(i-29)))
sc.render.filepath='//frames/video-replay-'
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
