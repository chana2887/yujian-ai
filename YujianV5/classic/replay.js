;(async()=>{
const Q=id=>document.getElementById(id), each=(s,f)=>document.querySelectorAll(s).forEach(f),sp=Q('space3'),film=Q('film3')
let running=false,f=36,hit=35,name='u2',rate=.5,cam='side',stop=()=>{},fit=()=>{}
function tab(on){
 pause();stop();Q('room').classList.toggle('sel',on);Q('work').classList.toggle('sel',!on)
 Q('lab').hidden=!on;Q('two').hidden=on
 if(on)fit();else if(clips.length===2)render()
 window.scrollTo(0,0)
}
Q('room').onclick=()=>tab(true);Q('work').onclick=()=>tab(false);window.tab3=tab
Q('real').onclick=()=>{tab(false);if(clips.length===2&&clips[0].source==='u2'&&clips[1].source==='u0')jump(clamp(f-clips[name==='u2'?0:1].idx,floor,ceil));else say('已保留你在双拍分析中选择的片段')}
Q('new').onclick=()=>{tab(false);upload(0)}
Q('log').addEventListener('click',()=>tab(false))
Q('credit3').onclick=()=>{Q('about').click();Q('content').insertAdjacentHTML('beforeend', '<p>三维渲染 · <a href="'+pathOf('vendor/LICENSE','text/plain')+'" target="_blank">Three.js · MIT 许可</a></p>')}
Q('technical').onclick=()=>dialog('三维复盘是怎么做的？','<h3>实拍与识别</h3><p>MultiSenseBadminton（CC0）同一位参与者的两次高远球，视频已做面部遮挡。MediaPipe 每秒采样 25 次，保存图像关键点、可见性和相对髋部的三维估计。没有检测到人时，原始记录留空。可在双拍分析查看识别结果。</p><h3>动画与人工校正</h3><p>按录像手工设计关键姿势，以髋部位移和肩部估计辅助调整躯干。两拍共用动作模板，逐拍调整时序与姿势。Blender 四肢使用连续网格和骨骼蒙皮，服装、头部和手脚单独建模，腿部使用逆向运动学。三维关节和拍头轨迹只描述动画，叠影按击球附近的人工选帧对齐，不能用来给选手打分。</p><h3>为什么两页的选帧可能不同？</h3><p>三维页人工选取 A 的 1.40 秒、B 的 1.48 秒作为挥拍锚点。二维页自动寻找持拍腕相对肩膀的高点，遮挡与左右手混淆会影响结果。两者都无法单独确认触球瞬间。</p><h3>球路与站位</h3><p>场地按 13.40 × 6.10 米搭建。球飞向后场的曲线、目标区与场上绝对位置均为教学示意，不提供真实球速、落点或高度。自选视频仅支持二维分析。</p><p class="small">Blender · Three.js r160（MIT） · MediaPipe Pose Landmarker　｜　素材链接见数据与许可。</p>')
const kbd=document.onkeydown
document.onkeydown=e=>{if(Q('lab').hidden)return kbd(e);if(Q('modal').open||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
 if(['ArrowRight','ArrowLeft',' '].includes(e.key)){e.preventDefault();Q(e.key===' '?'go3':e.key==='ArrowRight'?'nx3':'pr3').click()}}
Q('modal').addEventListener('toggle',()=>{if(Q('modal').open)stop()})
const three=pathOf('vendor/three.module.min.js'),T=await import(three)
const mod=(n,dep)=>URL.createObjectURL(new Blob([new TextDecoder().decode(bytes('vendor/'+n+'.js')).replaceAll("'three'","'"+three+"'").replaceAll("'../utils/BufferGeometryUtils.js'","'"+dep+"'")],{type:"text/javascript"}))
const {GLTFLoader}=await import(mod('GLTFLoader',mod('BufferGeometryUtils'))),{OrbitControls}=await import(mod('OrbitControls'))
const rig=(await new GLTFLoader().parseAsync(bytes('athlete.glb').buffer,'')).scene
const scene=new T.Scene(),eye=new T.PerspectiveCamera(42,1,.02,80),rr=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})
const V=(...p)=>new T.Vector3(...p), paint=()=>rr.render(scene,eye)
rr.setPixelRatio(Math.min(1.75,devicePixelRatio));sp.appendChild(rr.domElement);Q('load3').hidden=true
const orbit=new OrbitControls(eye,rr.domElement);orbit.enablePan=false;orbit.minDistance=1.2;orbit.maxDistance=26;orbit.maxPolarAngle=1.775;orbit.addEventListener('change',paint)
scene.background=new T.Color(0x0c1c29);scene.fog=new T.FogExp2(0x0e2231,.031)
scene.add(rig,new T.HemisphereLight(0xf8fdff,0xaed8e7,1.72))
function sun(p,c,v){let o=new T.DirectionalLight(c,v);o.position.set(...p);scene.add(o)}
sun([3,6,-4],0xfff3e5,2.1);sun([-5,3,4],0xaaeeff,1.8)
const ghost=rig.clone(true);scene.add(ghost)
const echo=new T.MeshBasicMaterial({color:0x68dffa,transparent:true,opacity:.36,depthWrite:false})
ghost.traverse(o=>{if(o.isMesh)o.material=echo})
for(const key of ['Court','CourtNet','Shuttle'])ghost.getObjectByName(key).visible=false
const A={},B={}
for(const k in tracks3.u2[0]){A[k]=rig.getObjectByName(k);B[k]=ghost.getObjectByName(k);if(!A[k])throw Error(k)}
function obj(g,m,p,group=scene){let o=new T.Mesh(g,m);o.position.set(...p);group.add(o);return o}
const basic=(color,opt={})=>new T.MeshBasicMaterial({color,...opt})
function floor(w,h,m,x,z,y=.006,group){let o=obj(new T.PlaneGeometry(w,h),m,[x,y,z],group);o.rotation.x=-Math.PI/2;return o}
const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d')
let gr=ctx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#000e');gr.addColorStop(.55,'#0005');gr.addColorStop(1,'#0000');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128)
const shade=basic(0x001321,{map:new T.CanvasTexture(cv),transparent:true,opacity:.64,depthWrite:false})
const feet=[floor(.43,.61,shade,0,5),floor(.43,.61,shade,0,5)];floor(1.8,1.15,shade,-.06,5,.004)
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
const route=new T.Group();scene.add(route)
const amber=basic(0xffd456),lime=basic(0xbffc67),white=basic(0xffffff)
function pos(p){return V(p[0],p[2],5-p[1])}
function quat(q){return new T.Quaternion(q[1],q[3],-q[2],q[0])}
function sweet(r){return V(0,.47,0).applyQuaternion(quat(r.Racket[1])).add(pos(r.Racket[0]))}
function move(map,r,shift=V()){
 for(let k in map){let [p,q,l]=r[k],o=map[k];o.position.copy(pos(p)).add(shift);o.quaternion.copy(quat(q));o.scale.set(1,l,1)}
}
function tube(pts,r,m,parent){return obj(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(32,pts.length*4),r,8,false),m,[0,0,0],parent)}
function dot(r,m,group){return obj(new T.SphereGeometry(r,16,12),m,[0,0,0],group)}
let track,trlength
function lines(){
 while(route.children.length){let o=route.children[0];o.geometry.dispose();route.remove(o)}
 const fs=tracks3[name],pts=fs.slice(hit).map(r=>pos(r.Shuttle[0])),end=pts.at(-1)
 tube(pts,.022,amber,route)
 const zone=floor(2,1.38,basic(0xffcd57,{opacity:.27,transparent:true,depthWrite:false}),end.x,-5.92,.008,route)
 let ring=obj(new T.RingGeometry(.21,.25,48),amber,[end.x,.02,end.z],route);ring.rotation.x=-Math.PI/2
 for(let j=0;j<pts.length;j+=2)dot(.042,white,route).position.copy(pts[j])
 for(let k of ['ShoeL','ShoeR'])tube(fs.filter((r,i)=>[0,15,18,23,36,46,59].includes(i)).map(r=>{let p=pos(r[k][0]);p.y=.02;return p}),.016,lime,route)
 if(track){scene.remove(track);track.geometry.dispose()}
 trlength=new T.CatmullRomCurve3(fs.slice(hit-7,hit+7).map(sweet)).getLengths(260)
 track=tube(fs.slice(hit-7,hit+7).map(sweet),.007,basic(0xccff6c,{transparent:true,opacity:.78,depthWrite:false}),scene)
}
// Geometry sampled from Blender's armature after dual-quaternion skinning.
const skinFrames=new Int16Array(bytes('skin.bin').buffer)
const indices=[]
for(let j=0;j<15;j++)for(let u=0;u<20;u++){
 let a=j*20+u,b=j*20+(u+1)%20;indices.push(a,b,b+20,a,b+20,a+20)
}
let skinColor
rig.traverse(o=>{if(o.isMesh&&o.material.name==='Skin')skinColor=o.material})
function buildSkin(material){
 return [0,1,2,3].map(()=>{
  let g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.BufferAttribute(new Float32Array(960),3))
  let o=new T.Mesh(g,material);o.frustumCulled=false;scene.add(o);return o
 })
}
const solid=buildSkin(skinColor||new T.MeshStandardMaterial({color:0xb86b44})),blueSkin=buildSkin(echo)
function setSkin(objs,id,k,armOnly=false,shift=V()){
 objs.forEach((o,j)=>{o.visible=k>=0&&k<60&&(!armOnly||!j);if(!o.visible)return
 let i=((k+(id==='u2'?60:0))*4+j)*960,attr=o.geometry.attributes.position
 for(let u=0;u<960;u++)attr.array[u]=skinFrames[i+u]/4000
 attr.needsUpdate=true;o.position.copy(shift)
 if(objs===solid)o.geometry.computeVertexNormals()
 })
}
const copies=[.4,.23,.105].map((opacity,i)=>{
 const copy=rig.clone(true),mat=basic(0x59dffa,{transparent:true,opacity,depthWrite:false})
 copy.traverse(o=>{if(o.isMesh){o.material=mat;o.renderOrder=4-i}})
 for(const k of ['Court','CourtNet','Shuttle'])copy.getObjectByName(k).visible=false
 let parts={};for(const k in A)parts[k]=copy.getObjectByName(k)
 scene.add(copy);return {copy,parts,skin:buildSkin(mat)}
})
const keys3=['UpperR','ForeR','HandR','UpperL','ForeL','HandL','ThighR','ShinR','ShoeR','ThighL','ShinL','ShoeL']
function residues(id,k){
 const armOnly=Q('extent').value==='arm',times=[]
 copies.forEach(({copy,parts,skin},i)=>{
 let f0=k-(i+1)*Number(Q('lag').value);copy.visible=active('past')&&f0>=0
 if(copy.visible){
 move(parts,tracks3[id][f0]);times.push('−'+(k-f0)*40)
 for(let p in parts)parts[p].visible=p!=='Shuttle'&&(!armOnly||['UpperR','ForeR','HandR','Racket'].includes(p))
 }
 setSkin(skin,id,copy.visible?f0:-1,armOnly)
 })
 Q('history3').textContent=times.length?'同拍残影　'+times.join(' / ')+' ms':''
 Q('history3').hidden=!times.length
}
const marks=keys3.map((_,i)=>{let o=dot(i===1?.026:.021,basic(i===1?0xffcf68:0xdcff8e,{depthTest:false}));o.renderOrder=10;return o})
const active=id=>Q(id).getAttribute('aria-pressed')==='true'
const set=(id,val)=>Q(id).setAttribute('aria-pressed',String(val))
const words=[['准备','先记住自己的站姿','观察双脚间距和球拍起始位置。原片没有完整拍到鞋底，模型里的脚步只帮助理解重心变化。'],['引拍','哪一侧肩膀先转向球网？','看非持拍手抬起的同时，持拍肩有没有向后转。可以切到背后，再打开叠影观察两拍的节奏。'],['挥拍','手肘和拍头谁先向前？','从侧面慢放，沿着肩、肘、腕依次看。拍头仍在身后时，注意肘部是否已经开始向前。'],['击球附近','手臂在哪一刻展开？','用左右键前后各看两帧，留意持拍手与头顶的位置。此处是人工选取的观察帧，原片无法确认精确触球时间。'],['随挥','挥拍后重心去了哪里？','观察持拍肩如何向前转，球拍怎样落向身体另一侧。回到原片核对，不用刻意模仿模型的关节角度。'],['还原','下一拍准备好了吗？','看球拍是否重新回到身前，再回看两次动作。下次拍摄时把双脚和拍头一起收进画面。']]
function show(n){
 f=clamp(Math.round(n),0,59);const d=f-hit,other=name==='u2'?'u0':'u2',bidx=d+(other==='u2'?35:37)
 let r=tracks3[name][f];move(A,r)
 ghost.visible=active('ghost3')&&bidx>=0&&bidx<60
 setSkin(solid,name,f);residues(name,f)
 if(ghost.visible){let b=tracks3[other][bidx],shift=A.Torso.position.clone().sub(pos(b.Torso[0]));move(B,b,shift);setSkin(blueSkin,other,bidx,false,shift)}
 else setSkin(blueSkin,other,-1)
 A.Shuttle.visible=route.visible=active('ball3');A.Shuttle.scale.setScalar(cam==='court'?3.2:1.3)
 track.visible=active('trace3')&&cam!=='court'&&d>=-7&&d<=9
 if(track.visible){let u=trlength[clamp(d+7,0,13)*20]/trlength[260];track.geometry.setDrawRange(0,Math.round(u*56)*48)}
 marks.forEach((o,i)=>{o.visible=i<Number(Q('joints3').value);o.position.copy(A[keys3[i]].position)})
 feet.forEach((o,i)=>{let p=A[i?'ShoeR':'ShoeL'].position;o.position.set(p.x,.007,p.z-.025)})
 const phase=d< -24?0:d< -6?1:d< -1?2:d<2?3:d<14?4:5
 Q('phase3').textContent=words[phase][0];Q('question3').textContent=words[phase][1];Q('tip3').textContent=words[phase][2]
 Q('scrub3').value=f;Q('clock3').textContent=(f/25).toFixed(2)+' / 2.36 s'
 Q('stamp3').textContent='F '+String(f+1).padStart(2,'0')+' / 60'
 const msg=[]
 if(route.visible)msg.push('教学球路 · 非实测落点')
 if(+Q('joints3').value){const [s,e,w]=marks.map(o=>o.position);msg.push('模型肘角 '+Math.round(s.clone().sub(e).angleTo(w.clone().sub(e))*180/Math.PI)+'°')}
 if(active('ghost3')&&!ghost.visible)msg.push('已超出参照片段')
 Q('caption3').textContent=msg.join('　/　')
 each('[data-f]',el=>el.classList.toggle('on',+el.dataset.f===[0,25,34,35,43,59][phase]))
 if(film.readyState>=1&&Math.abs(film.currentTime-f/25)>.002)film.currentTime=f/25
 paint()
}
function frame(n){firstPlay=false;stop();show(n)}
function view(id,init=true){
 cam=id
 each('[data-cam]',el=>el.classList.toggle('on',el.dataset.cam===id))
 if(init){set('ball3',id==='court');if(id==='court'){set('past',false);set('ghost3',false);Q('op3').hidden=true;Q('joints3').value='0'}else if(Q('joints3').value==='0')Q('joints3').value='6'}
 const p={side:[3.85,1.68,3.25],front:[.35,1.54,.78],back:[-.46,1.74,9.14],court:[11.9,9.1,8.5]}[id]
 orbit.target.set(0,id==='court'?.61:1.31,id==='court'?0:5)
 let extra=id==='court'?Math.max(1,1.48/eye.aspect):Math.max(1,.79/eye.aspect)
 eye.position.copy(V(...p).sub(orbit.target).multiplyScalar(extra).add(orbit.target));orbit.update();show(f)
}
fit=()=>{if(!sp.clientWidth)return;rr.setSize(sp.clientWidth,sp.clientHeight,false);eye.aspect=sp.clientWidth/sp.clientHeight;eye.updateProjectionMatrix();paint()}
function choose(id){
 stop();const d=f-hit;name=id;hit=id==='u2'?35:37
 film.src=pathOf('media/'+name+'.mp4','video/mp4');film.onloadedmetadata=()=>film.currentTime=f/25
 Q('source3').textContent='Sub01  /  '+(hit===35?'高远球 01':'高远球 02')
 Q('op3').firstChild.textContent=(hit===35?'B':'A')+' 拍叠影 '
 each('[data-clip]',el=>el.classList.toggle('on',el.dataset.clip===id));lines();show(hit+d)
}
let rid=0,firstPlay=true
stop=()=>{running=false;cancelAnimationFrame(rid);Q('go3').innerHTML=icon('play');Q('go3').ariaLabel='播放'}
Q('go3').onclick=()=>{
 if(running)return stop()
 running=true;if(f===59||firstPlay&&Math.abs(f-hit)<=1)show(0);firstPlay=false
 Q('go3').innerHTML=icon('pause');Q('go3').ariaLabel='暂停'
 let start=performance.now(),startF=f
 function tick(t){if(!running)return;let next=startF+Math.floor(Math.max(t-start,0)*.025*rate);if(next!==f)show(next);if(f===59)return stop();rid=requestAnimationFrame(tick)}
 rid=requestAnimationFrame(tick)
}
Q('pr3').onclick=()=>frame(f-1);Q('nx3').onclick=()=>frame(f+1);Q('reset3').onclick=()=>view(cam,false)
Q('scrub3').oninput=e=>frame(+e.target.value)
each('[data-rate]',el=>el.onclick=()=>{let old=running;stop();rate=+el.dataset.rate;each('[data-rate]',e=>e.classList.toggle('on',el===e));if(old)Q('go3').click()})
each('[data-f]',el=>el.onclick=()=>{let val=+el.dataset.f;frame(val===0||val===59?val:val+hit-35)})
each('[data-cam]',el=>el.onclick=()=>view(el.dataset.cam))
each('[data-clip]',el=>el.onclick=()=>choose(el.dataset.clip))
for(let k of ['ball3','past','trace3','ghost3'])Q(k).onclick=()=>{set(k,!active(k));if(k==='past'&&active(k))set('ghost3',false);if(k==='ghost3'&&active(k))set('past',false);Q('op3').hidden=!active('ghost3');show(f)}
for(const id of ['joints3','extent','lag'])Q(id).onchange=()=>{if(id!=='joints3'){set('past',true);set('ghost3',false);Q('op3').hidden=true}show(f)}
Q('op3').querySelector('input').oninput=e=>{echo.opacity=+e.target.value/100;paint()}
Q('expand3').onclick=()=>{stop();dialog('实拍原片 · '+(f/25).toFixed(2)+' s','<video id="big3" controls muted playsinline style="width:100%;max-height:67vh;background:#000"></video>');const v=Q('big3');v.src=film.src;v.currentTime=f/25;Q('modal').addEventListener('close',()=>{v.pause();frame(v.currentTime*25)},{once:true})}
new ResizeObserver(fit).observe(sp);fit();choose('u2');view('side')
window.replay3D={frame,view,choose,orbit,eye,paint,stop}
})().catch(e=>{console.error(e);$('load3').hidden=false;$('load3').textContent='三维视图未能加载。请使用开启硬件加速的 Chrome 或 Edge，也可以直接切换到双拍分析。'})
