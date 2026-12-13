const el=$('space'),Q=$
let T,V,eye,orbit,scene,view='angle',paint=()=>{},resize=()=>{},renderRig,actors=[],shades=[],traces=[],lookAt=0,focusTarget
async function setup(){
const three=pathOf('vendor/three.module.min.js');T=await import(three)
const mod=(n,dep)=>URL.createObjectURL(new Blob([new TextDecoder().decode(bytes('vendor/'+n+'.js')).replaceAll("'three'","'"+three+"'").replaceAll("'../utils/BufferGeometryUtils.js'","'"+dep+"'")],{type:"text/javascript"}))
const {GLTFLoader}=await import(mod('GLTFLoader',mod('BufferGeometryUtils'))),{OrbitControls}=await import(mod('OrbitControls'))
const rig=(await new GLTFLoader().parseAsync(bytes('athlete.glb').buffer,'')).scene
scene=new T.Scene();eye=new T.PerspectiveCamera(39,1,.02,80);const rr=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})
V=(...p)=>new T.Vector3(...p);paint=()=>rr.render(scene,eye)
rr.setPixelRatio(Math.min(1.75,devicePixelRatio));el.appendChild(rr.domElement);Q('wait').hidden=true
orbit=new OrbitControls(eye,rr.domElement);orbit.enablePan=false;orbit.minDistance=1.2;orbit.maxDistance=26;orbit.maxPolarAngle=1.775;orbit.addEventListener('change',paint)
scene.background=new T.Color(0x0c1c29);scene.fog=new T.FogExp2(0x0e2231,.031)
scene.add(new T.HemisphereLight(0xf8fdff,0xaed8e7,1.72))
function sun(p,c,v){let o=new T.DirectionalLight(c,v);o.position.set(...p);scene.add(o)}
sun([3,6,-4],0xfff3e5,2.1);sun([-5,3,4],0xaaeeff,1.8)
function obj(g,m,p,group=scene){let o=new T.Mesh(g,m);o.position.set(...p);group.add(o);return o}
const basic=(color,opt={})=>new T.MeshBasicMaterial({color,...opt})
function floor(w,h,m,x,z,y=.006,group){let o=obj(new T.PlaneGeometry(w,h),m,[x,y,z],group);o.rotation.x=-Math.PI/2;return o}
const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d')
let gr=ctx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#000e');gr.addColorStop(.55,'#0005');gr.addColorStop(1,'#0000');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128)
const shade=basic(0x001321,{map:new T.CanvasTexture(cv),transparent:true,opacity:.64,depthWrite:false})
const board=document.createElement('canvas');board.width=1536;board.height=200
let g=board.getContext('2d');g.fillStyle='#112735';g.fillRect(0,0,1536,200);g.fillStyle='#2a4855';g.fillRect(0,187,1536,5)
g.fillStyle='#b5f866';g.font='italic 900 76px Arial';g.fillText('///   YUJIAN',130,124);g.fillStyle='#8babb7';g.font='bold 35px Arial';g.fillText('B A D M I N T O N     /     0 1',810,115)
const logos=new T.CanvasTexture(board);logos.colorSpace=T.SRGBColorSpace
const wall=basic(0xffffff,{map:logos,side:T.DoubleSide}),stripe=basic(0x357880)
for(const s of [-1,1]){
 for(let i=-1;i<=1;i++){let p=obj(new T.PlaneGeometry(6.5,.845),wall,[s*6.8,.43,i*6.51]);p.rotation.y=-s*Math.PI/2}
 for(let i=-1;i<=1;i++){let p=obj(new T.PlaneGeometry(5,.65),wall,[i*5.01,.335,s*9.9]);p.rotation.y=s<0?0:Math.PI}
 for(let j=0;j<3;j++)floor(.019,21,stripe,s*(4.75+.12*j),0,.003)
}

scene.add(rig.getObjectByName('Court'),rig.getObjectByName('CourtNet'))
rig.getObjectByName('Shuttle').visible=false
let skin
rig.traverse(o=>{if(o.isMesh&&o.material.name==='Skin')skin=o.material})
let skinMat=skin||new T.MeshStandardMaterial({color:0xb86b44})
const Y=V(0,1,0),lime=basic(0xc1ff71,{depthTest:false,depthWrite:false,transparent:true}),cyan=basic(0x74defa,{depthTest:false,depthWrite:false,transparent:true}),gold=basic(0xffbb69,{depthTest:false,depthWrite:false,transparent:true})
const jointsGeom=new T.SphereGeometry(.022,12,9)
const rings=[[.116,.060],[.145,.056],[.17,.054],[.205,.052],[.25,.044],[.277,.041],[.292,.04],[.303,.041],[.314,.04],[.33,.043],[.363,.046],[.395,.041],[.448,.035],[.48,.03],[.53,.025],[.572,.024]]
const leg=[[.176,.084],[.217,.078],[.26,.071],[.317,.063],[.37,.055],[.397,.053],[.41,.052],[.422,.053],[.434,.051],[.45,.05],[.489,.056],[.529,.06],[.565,.055],[.607,.049],[.637,.044],[.676,.038]]
function sleeve(group,legged,mat){
 const geo=new T.BufferGeometry(),profile=legged?leg:rings,idx=[],segs=16
 for(let j=0;j<profile.length-1;j++)for(let k=0;k<segs;k++){let a=j*segs+k,b=j*segs+(k+1)%segs;idx.push(a,b,b+segs,a,b+segs,a+segs)}
 geo.setIndex(idx);let attr=new T.BufferAttribute(new Float32Array(3*profile.length*segs),3);geo.setAttribute('position',attr)
 const mesh=obj(geo,mat,[0,0,0],group);mesh.frustumCulled=false
 return (a,b,c)=>{
 let dir=b.clone().sub(a).normalize(),tip=c.clone().sub(b).normalize(),rot=new T.Quaternion().setFromUnitVectors(dir,tip),axis=V(1,0,0)
 if(Math.abs(dir.x)>.8)axis.set(0,0,1)
 let tangent=axis.cross(dir).normalize(),L=legged?.422:.303
 profile.forEach(([d,r],j)=>{
 let t=clamp((d-L+.047)/.094,0,1),qt=new T.Quaternion().slerp(rot,t*t*(3-2*t))
 let x=tangent.clone().applyQuaternion(qt),z=dir.clone().applyQuaternion(qt),y=z.cross(x)
 let p=d<=L?a.clone().addScaledVector(dir,d):b.clone().addScaledVector(tip,d-L)
 for(let k=0;k<segs;k++){
 let th=2*Math.PI*k/segs,pt=p.clone().addScaledVector(x,Math.cos(th)*r).addScaledVector(y,Math.sin(th)*r)
 attr.setXYZ(j*segs+k,pt.x,pt.y,pt.z)
 }})
 attr.needsUpdate=true;geo.computeVertexNormals()
 }}
function actor(i,alpha=0){
 let body=rig.clone(true),group=new T.Group(),parts={},limbs=[],balls=[],feet=[]
 group.add(body);scene.add(group)
 let mat=alpha?basic(0x62deff,{opacity:alpha,transparent:true,depthWrite:false,side:T.DoubleSide}):skinMat
 body.traverse(o=>{if(o.isMesh){
 if(alpha)o.material=mat
 else if(o.material.name==='Carbon'){let m=o.material.clone();m.color.set(0x91c6d3);o.material=m}
 else if(i&&['Top','Stripe','Side'].includes(o.material.name)){let c=o.material.clone();c.color.set(o.material.name==='Stripe'?0xffffff:0x487adb);o.material=c}
 }})
 for(let key of ['Torso','Head','UpperR','UpperL','ForeR','ForeL','HandR','HandL','ThighL','ThighR','ShinL','ShinR','ShoeR','ShoeL','Racket'])parts[key]=body.getObjectByName(key)
 for(let k of [12,11,24,23])limbs.push([k,sleeve(group,k>=23,mat)])
 if(!alpha){
 for(let k of ids)balls[k]=obj(jointsGeom,i?cyan:lime,[0,0,0],group)
 for(let k of [27,28])feet[k]=floor(.5,.64,shade,0,0,.004,group)
 }
 return (f,hd)=>{
 group.visible=!!f?.pose;if(!group.visible)return
 const only=alpha&&!$('whole').checked
 for(let [k,o] of Object.entries(parts)){
 let [p,r]=f.pose[k];o.position.copy(p);o.quaternion.copy(r);o.visible=k==='Racket'?$('racket').checked:!only||['Upper','Hand','Fore'].includes(k.slice(0,-1))&&k.endsWith(hd)
 }
 for(let [k,fn] of limbs)fn(f.pts[k],f.pts[k+2],f.pts[k+4])
 group.children.slice(1,5).forEach((o,j)=>o.visible=!only||j===(hd==='R'?0:1))
 if(!alpha){
 for(let k of ids){let o=balls[k];o.renderOrder=6;o.visible=$('dots').checked;o.position.copy(f.pts[k]);o.material=f.mask[k]?(i?cyan:lime):gold}
 for(let k of [27,28]){let p=f.pts[k];feet[k].position.set(p.x,.006,p.z)}
 }
 }}
actors=[actor(0),actor(1)]
shades=[.19,.095,.045].map(a=>actor(0,a))
let path=new T.Group();scene.add(path)
const clean=()=>{while(path.children.length){let t=path.children[0];path.remove(t);t.geometry.dispose()}}
// A grip-to-centre indicator keeps the racket readable edge-on without rotating the face.
let marker=obj(new T.SphereGeometry(.019,20,12),basic(0xddff86),[0,0,0])
let outline=new T.Mesh(new T.RingGeometry(.955,1.047,52),basic(0xe2ff8e,{side:T.DoubleSide,transparent:true,opacity:.86}))
scene.add(outline)
const glow=basic(0xc0ff72,{transparent:true,opacity:.84})
renderRig=(k)=>{
 clean()
 for(let i=0;i<2;i++)actors[i](between(tracks[i],k),hands[i])
 let sel=tracks[lookAt],f=between(sel,k),wrist=hands[lookAt]==='R'?16:15
 outline.visible=!!f?.pose&&$('racket').checked&&$('trace').checked
 marker.visible=outline.visible;if(outline.visible){
  let [p,q]=f.pose.Racket
  outline.position.copy(V(0,.47,0).applyQuaternion(q).add(p))
  marker.position.copy(outline.position);outline.quaternion.copy(q)
  outline.scale.set(.103,.133,1)
 }
 const lag=+$('lag').value
 shades.forEach((fn,j)=>{
 let prev=k-lag*(j+1),ok=lag&&prev>=0&&(!f?.guided||f.phase>11&&f.phase<51)&&sel.slice(prev,k+1).every(z=>z.pose&&z.ok&&!z.fill)
 fn(ok?between(sel,prev):null,hands[lookAt])})
 if($('trace').checked&&f?.pose){
 let pts=[]
 for(let j=k;j>=Math.max(0,k-14);j--){
 let a=between(sel,j);if(!a.pose||a.fill||!a.ok)break
 let point=$('racket').checked?V(0,.47,0).applyQuaternion(a.pose.Racket[1]).add(a.pose.Racket[0]):a.pts[wrist]
 if(!pts.length||point.distanceTo(pts.at(-1))>.003)pts.push(point)}
 if(pts.length>=2)obj(new T.TubeGeometry(new T.CatmullRomCurve3(pts),pts.length*4,.007,6,false),glow,[0,0,0],path)
 }
 if(f?.pose&&!f.guided&&view!=='court'&&view!=='overhead'){
 let p=f.pose.Torso[0].clone();p.y=1.24
 let diff=p.clone().sub(orbit.target);eye.position.add(diff);orbit.target.copy(p);orbit.update()
 }
 paint()
}
resize=()=>{let w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;rr.setSize(w,h,false);eye.aspect=w/h;eye.updateProjectionMatrix();camera(view)}
new ResizeObserver(resize).observe(el);resize()
}
function camera(id){
 if(!eye)return
 view=id
 let wide=['court','overhead'].includes(id)
 const a=tracks[lookAt]?.[idx]?.pose?.Torso?.[0]||V(0,.9,3.4)
 let fitted=!!tracks[lookAt]?.[idx]?.guided
 let t=wide?V(0,.44,0):fitted?V(0,1.28,tracks[lookAt][0].pose.Torso[0].z-.28):V(a.x,1.24,a.z)
 let off={angle:[-1.98,.65,3.02],native:[0,.38,3.74],side:[3.78,.55,0],reverse:[0,.5,-3.8],court:[7.2,8.7,12.8],overhead:[0,19.96,.02]}[id]
 if(fitted&&!wide)off=({angle:[3.82,.49,-1.88],native:[4.21,.18,0],side:[0,.5,4.22],reverse:[0,.5,-4.22]})[id]
 if(fitted&&customFit?.sign===-1&&['angle','native'].includes(id))off[0]*=-1
 if(!fitted&&!wide){
  let yaw=raws[lookAt]?.heading||0
  off=({angle:[-2.4,.65,3.5],native:[0,.35,4.2],side:[4.2*Math.sin(yaw),.5,4.2*Math.cos(yaw)],reverse:[-4.2*Math.sin(yaw),.5,-4.2*Math.cos(yaw)]})[id]
 }
 let adjust=wide?Math.max(1,1.48/eye.aspect):Math.max(1,(fitted?1.22:.82)/eye.aspect)
 orbit.maxDistance=42;eye.position.copy(t).addScaledVector(V(...off),adjust);orbit.target.copy(t);orbit.update();paint()
 document.querySelectorAll('[data-cam]').forEach(b=>b.classList.toggle('on',b.dataset.cam===id))
}
