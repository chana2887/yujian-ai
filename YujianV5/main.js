const ids=[11,12,13,14,15,16,23,24,25,26,27,28],edges=[[11,12],[11,23],[12,24],[23,24],[11,13],[13,15],[12,14],[14,16],[23,25],[25,27],[24,26],[26,28]]
let vid,raw,idx=0,az=-34,tilt=8,box,selected,stage,rect,temp,play=false,busy=false,stamp=0
const allBox=[0,0,1,1],color=i=>i%2?'#68dfec':'#bdff7a'
function surface(id){const el=$(id),w=el.clientWidth,h=el.clientHeight;el.width=2*w;el.height=2*h;let g=el.getContext('2d');g.scale(2,2);return{g,w,h}}
function line(g,a,b,c,width,dashed=false){g.strokeStyle=c;g.lineWidth=width;g.lineCap='round';g.setLineDash(dashed?[3,6]:[]);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.setLineDash([])}
function joint(g,p,r,c){let grd=g.createRadialGradient(p.x-r*.32,p.y-r*.35,0,p.x,p.y,r);grd.addColorStop(0,'#ffffff');grd.addColorStop(.45,c);grd.addColorStop(1,c+'77');g.fillStyle=grd;g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill()}
function quality(f){return ids.filter(j=>visible(f.p[j])).length}

let originalData=[],facing=['auto','auto'],boxes=[],raws=[],corners=null,hands=['R','R'],tracks=[],mode='A',rects=[],anchors=[],idNow=''
function paintSource(){
 const {g,w,h}=surface('original'),s=Math.min(w/vid.videoWidth,h/vid.videoHeight),W=s*vid.videoWidth,H=s*vid.videoHeight,x=(w-W)/2,y=(h-H)/2
 g.drawImage(vid,x,y,W,H)
 $('original').style.cursor=editing?'crosshair':'zoom-in'
 if(editing&&activeGuide()){
 let [a,b]=guideAt(idx);g.beginPath();g.arc(x+W*a,y+H*b,8,0,7);g.strokeStyle='#e8fb73';g.lineWidth=2;g.stroke()
 }
 if(!$('pose2').checked)return
 if(corners){let q=corners.map(([a,b])=>({x:x+a*W,y:y+b*H}));q.forEach((a,i)=>line(g,a,q[(i+1)%4],'#e4df8888',1))}
 raws.forEach((r,i)=>{
 let f=r.frames[idx],[u,v,c,d]=boxes[i],p=f.p.map(q=>q&&({x:x+(u+c*q.x)*W,y:y+(v+d*q.y)*H}))
 const tint=i?'#68dfec':'#bdff7a'
 for(let [a,b] of edges)if(visible(f.p[a])&&visible(f.p[b])){line(g,p[a],p[b],'#131c22ad',4);line(g,p[a],p[b],tint,1.8)}
 for(let a of ids)if(visible(f.p[a]))joint(g,p[a],3.6,tint)
 })
}
let marks=[],customFit=null,historyGrip=[],editing=false,matched=null
const originalGuides=structuredClone(guides)
const activeGuide=()=>guides[idNow]||customFit?.guide
function stageName(p){return p<8?'准备':p<20?'侧身抬臂':p<29?'引拍':p<34?'加速':p<36?'过顶':p<47?'随挥':'还原'}
function events(){
 let node=$('events');node.replaceChildren()
 function button(label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{stop();fn()};node.append(b)}
 let g=activeGuide()
 if(g){
  for(let [k,n] of [[0,'起始'],[25,'引拍'],[35,'过顶'],[40,'随挥'],[59,'末帧']]){
   if(k&&k<59&&g.phase.at(-1)[1]<k)continue
   let z=k===59?raw.frames.length-1:k?Math.round(spline(g.phase.map(([a,b])=>[b,a]),k)[0]):0
   button(n+'　F'+(z+1),()=>set(z))
  }
  button(editing?'取消标腕':'校正手腕',()=>{editing=!editing;events();paintSource()})
  if(editing){let tip=document.createElement('span');tip.textContent='请点原片中的持拍手腕';node.append(tip)}
  if(historyGrip.length)button('撤销标腕',()=>{g.arms=historyGrip.pop();solve();update()})
  if(customFit)button('恢复自动估计',()=>{customFit=null;marks=[];historyGrip=[];editing=false;solve();update();camera('native')})
 }else if(!idNow&&!corners&&raw.frames.length>=14){
  let note=document.createElement('span');note.textContent='单次侧拍高远球校准　';node.append(note)
  for(let [j,n] of ['引拍','过顶','随挥'].entries())button(n+(marks[j]!=null?' F'+(marks[j]+1):' ＋'),()=>{marks[j]=idx;events();resetChart()})
  button('按三帧拟合',()=>{let [a,b,c]=marks
   if(!(a>0&&b-a>=2&&c-b>=2&&c<raw.frames.length-1))return info('需要三个动作位置','依次暂停在引拍、过顶和随挥，点击下方对应按钮。两处相邻标记至少间隔两帧，并保留首尾各一帧。')
   let res=manualGuide(raw,a,b,c);if(!res)return info('无法校准','这一段躯干或脚踝信息不足，请选择单人全身侧拍。')
   customFit=res;solve();update();camera('native')
  })
 }
}
function update(phase=idx){
 let f=tracks[lookAt][idx],q=f.count
 $('timeText').textContent='F '+(idx+1)+' / '+raw.frames.length+'　'+f.time.toFixed(2)+' s'
 $('count').textContent=q+' / 12';$('elbow').textContent=finite(f.angle)?Math.round(f.angle)+'°':'—'
 $('where').textContent=f.guided?'V2 约束拟合':corners?'四点标定 · 脚下估计':'单目估计'
 $('status').textContent=f.guided?stageName(f.phase):'AB'[lookAt]+'  '+(!f.pose?'证据不足':f.jump?'关节需复核':f.fill?'短缺口插值':q===12?'主要关节可见':'部分关节存疑')
 $('message').hidden=!!f.pose
 $('message').textContent='选手 '+'AB'[lookAt]+'  的有效观测不足，已暂停显示'
 $('tip').textContent=f.guided?(customFit?'手动三帧定时，躯干与移动来自录像，四肢按侧拍高远球拟合。':f.phase>=29&&f.phase<38?'手腕经过遮挡区，借助前后帧拟合。过顶帧仅用于对齐，不代表触球。':activeGuide().phase.at(-1)[1]<30?'原片只包含准备或引拍，未补入挥拍动作。':'实拍定位头部和重心，按手工核对的腕部与步法拟合。肘角来自模型。'):!f.pose?'请缩小选区或换清楚的全身片段。':f.fill?'短缺口用邻帧插值。':!f.ok?'手臂识别不稳，请对照原片。':'侧拍高远球可在下方标三帧校准遮挡。通用模式按前臂估算球拍。'
 $('bar').value=idx;paintSource();renderRig(phase)
}
function stop(){play=false;stamp++;vid?.pause();$('play').textContent='播放'}
let waiting=false,requested=0
async function set(i){requested=clamp(Math.round(i),0,raw.frames.length-1);if(waiting)return; waiting=true
 try{do{let j=requested;await seek(vid,raw.frames[j].t+.0002);idx=j;update()}while(idx!==requested)}finally{waiting=false}}
function resetChart(){
 const {g,w,h}=surface('quality'),s=w/raw.frames.length
 raw.frames.forEach((f,i)=>{let k=quality(f);g.fillStyle=!tracks[lookAt][i].pose?'#c7855b':marks.includes(i)||tracks[lookAt][i].phase===35?'#bafa74':'rgba(104,223,236,'+(.14+k/14)+')';g.fillRect(s*i,0,Math.max(.8,s-1),h)})}
function solve(){
 let g=activeGuide()
 raws=originalData.map((r,i)=>orient(r,facing[i]))
 tracks=raws.map((r,i)=>transport(g?fitClip(r,g,OBS[idNow]||customFit.obs,hands[i]):reconstruct(r,boxes[i],corners,i,hands[i],$('smooth').checked,false)))
 raw=raws[lookAt]
 for(let id of ['smooth','face','hand'])$(id).disabled=!!g
 $('face').value=g&&customFit?.sign===-1?'left':g?'right':facing[lookAt]
 $('bad').textContent=g&&g.phase.at(-1)[1]>=35?'过顶帧 ↗':'最弱帧 ↗'
 let avail=tracks[lookAt].filter(f=>f.pose&&!f.fill).length
 $('total').textContent=(g?(customFit?'三帧校准':'人工核帧')+'　'+raw.frames.length+' 帧':'选手 '+'AB'[lookAt]+'　有效 '+avail+' / '+raw.frames.length+' 帧')+'　·　25 fps'
 events();resetChart()
}
async function startClip(v,items,crops,title,n,court=null,id=''){
 stop();while(waiting)await new Promise(r=>setTimeout(r,20))
 if(vid&&vid.src!==urls["media/"+idNow+".mp4"]&&vid!==v)URL.revokeObjectURL(vid.src)
 idNow=id;vid=v;originalData=items;facing=['auto','auto'];boxes=crops;corners=court;lookAt=0;idx=n;hands=['R','R'];marks=[];customFit=null;editing=false;historyGrip=[]
 if(guides[id])guides[id]=structuredClone(originalGuides[id])
 $('select').value=id;$('source').textContent=title.slice(0,48);$('source').title=title
 $('bar').max=items[0].frames.length-1;$('player').options[1].disabled=items.length<2;$('player').value=0;$('hand').value='R'
 solve();await set(n);camera(items.length===2?'court':guides[id]?'angle':'native')
}
$('play').onclick=async()=>{if(play)return stop()
 if(idx===raw.frames.length-1)await set(0)
 const t=++stamp;play=true;$('play').textContent='暂停'
 vid.playbackRate=+$('speed').value
 try{await vid.play()}catch(e){if(t===stamp)stop();return}
 function tick(){
  if(!play||stamp!==t)return
  let end=raw.frames.length-1,x=clamp((vid.currentTime-raw.frames[0].t)*25,0,end),j=Math.floor(x+.00001)
  if(vid.ended||x>=end){stop();set(end);return}
  if(j!==idx){idx=j;update(x)}else renderRig(x)
  requestAnimationFrame(tick)
 }
 tick()
}
$('prev').onclick=()=>{stop();set(idx-1)};$('next').onclick=()=>{stop();set(idx+1)};$('bar').oninput=e=>{stop();set(+e.target.value)}
$('bad').onclick=()=>{stop();let hit=tracks[lookAt].findIndex(f=>f.phase===35);if(hit>=0)return set(hit);let a=tracks[lookAt].map((f,i)=>!f.pose?-1:f.count);set(a.indexOf(Math.min(...a)))}
$('pose2').onchange=paintSource;
$('speed').onchange=stop
$('quality').onclick=e=>{stop();set(Math.floor(e.offsetX/e.target.clientWidth*raw.frames.length))}
$('player').onchange=()=>{stop();lookAt=+$('player').value;$('face').value=facing[lookAt];$('hand').value=hands[lookAt];solve();update();camera(view)}
$('face').onchange=()=>{stop();facing[lookAt]=$('face').value;solve();update();camera(view)}
$('hand').onchange=()=>{stop();hands[lookAt]=$('hand').value;solve();update()}
$('smooth').onchange=()=>{stop();solve();update()}
for(let k of ['dots','racket','lag','trace','whole'])$(k).onchange=()=>renderRig(idx)
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>camera(b.dataset.cam))
$('reset').onclick=()=>camera(view)
$('home').onclick=()=>camera('angle')
window.addEventListener('resize',()=>{if(raw){paintSource();resetChart()}})
document.onkeydown=e=>{if(!raw||!$('old').hidden||document.querySelector('dialog[open]')||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
 if(['ArrowRight','ArrowLeft',' '].includes(e.key)){e.preventDefault();$(e.key===' '?'play':e.key==='ArrowRight'?'next':'prev').click()}}
function info(title,html,wide=false){
 stop();$('info').classList.toggle('wide',wide);$('title').textContent=title;$('text').innerHTML=html;$('info').showModal();$('info').scrollTop=0
}
$('dismiss').onclick=()=>$('info').close()
$('original').onclick=e=>{
 if(!editing||!activeGuide())return $('enlarge').click()
 let w=e.target.clientWidth,h=e.target.clientHeight,s=Math.min(w/vid.videoWidth,h/vid.videoHeight),W=s*vid.videoWidth,H=s*vid.videoHeight
 let x=(e.offsetX-(w-W)/2)/W,y=(e.offsetY-(h-H)/2)/H
 if(x>=0&&y>=0&&x<=1&&y<=1){stop();editing=false;editWrist(x,y)}
}
$('enlarge').onclick=()=>{
 info('实拍原帧　'+raw.frames[idx].t.toFixed(2)+' s','<canvas id="zoom"></canvas>',true)
 let c=$('zoom');c.width=vid.videoWidth;c.height=vid.videoHeight;c.getContext('2d').drawImage(vid,0,0)}
$('why').onclick=$('guide').onclick=()=>info('从录像到球场',`<h3>1　实拍对照</h3><p>前四段有完整挥拍，后三段只到准备或引拍。按空格播放，左右键逐帧，点「同向」对比原片，点「斜侧」观察挥拍。轨迹显示拍头中心，关掉球拍后改为手腕。点击「校正手腕」，在右侧画面标出手腕。标记会平滑影响邻近帧，可撤销。开启残影，可以查看之前三次采样的位置。</p>
<h3>2　示例如何拟合</h3><p>用遮脸块与短裤的移动定位头部和髋部，人工核对双腕、步法与挥拍时刻。V2 骨架提供转体与深度先验，再根据每段观测调整躯干、肩肘腕和落脚。手腕被挡住时位置为估计。勾选「原始识别」可看未经修正的二维识别，橙点表示可见性低。模型肘角只用于观察拟合动作，拍面、触球和球路没有实测。</p>
<h3>3　导入自己的录像</h3><p>普通导入使用 MediaPipe 估计姿态，选择朝向可减少侧身时误判。少于十帧的孤立检测会隐藏。单人侧拍高远球可以在选手引拍、手腕过顶、随挥时分别暂停并点选下方标记，再按三帧拟合。适用于一段完整的单次挥拍，模型使用标准动作补充遮挡，不能用来独立判定动作达标。底线固定机位可标出远左、远右、近右、近左四角估计脚下站位。双人需分别框选活动范围，转播切镜请先分段。</p>
<h3>4　导出</h3><p>动画 JSON 可通过配套脚本导入 Blender。记录当前选手、拟合方式和片段时间。切换录像会丢弃临时标记。</p>
<h3>代码与数据</h3><p>内置 <a target="_blank" href="https://github.com/google-ai-edge/mediapipe">MediaPipe</a>（<a id="lic1" target="_blank">Apache 2.0</a>）与 <a href="https://github.com/mrdoob/three.js" target="_blank">Three.js</a>（<a id="lic2" target="_blank">MIT</a>）。示例截取自 <a href="https://doi.org/10.6084/m9.figshare.c.6725706.v1" target="_blank">MultiSenseBadminton</a>，S. Kim 与 M. Seong，CC0。已截取、转码并提取姿态。</p>
<p>平滑算法参考 <a href="https://gery.casiez.net/1euro/" target="_blank">1€ Filter</a>。球场标定的任务拆分参考 <a href="https://github.com/jhwang7628/monotrack" target="_blank">MonoTrack</a>。本页未使用其跟球模型。所有录像在本地处理。</p>`)
$('info').addEventListener('toggle',()=>{if($('lic1')){$('lic1').href=pathOf('vendor/LICENSE.txt','text/plain');$('lic2').href=pathOf('vendor/LICENSE','text/plain')}})
$('classic').onclick=()=>{stop();$('old').hidden=false;let f=$('classicFrame');if(!f.srcdoc)f.srcdoc=window.V3;document.body.style.overflow='hidden'}
$('backHome').onclick=()=>{$('old').hidden=true;document.body.style.overflow='';let w=$('classicFrame').contentWindow;w.replay3D?.stop();w.pause?.();w.document.querySelectorAll('video').forEach(v=>v.pause());resize()}
function exportData(){
 let fr=tracks[lookAt].map(f=>({t:f.time,estimated:f.fill,flag:f.note||(f.jump?"jump":f.flip?"sides-adjusted":null),visible:ids.filter(k=>f.mask[k]),pose:f.pose?Object.fromEntries(Object.entries(f.pose).map(([name,[p,r]])=>[name,[[p.x,-p.z,p.y],[r.w,r.x,-r.z,r.y]]])):null}))
 return {format:'yujian-5',source:idNow||'local',method:activeGuide()?(customFit?'manual-3-event':'reviewed-side-fit'):'mediapipe',anchors:activeGuide()?.phase||null,wristGuide:activeGuide()?.arms||null,manualEdits:historyGrip.length,fps:25,player:'AB'[lookAt],hand:hands[lookAt],facing:$('face').value,racket:$('racket').checked,box:boxes[lookAt],corners,filtered:$('smooth').checked,frames:fr}
}
$('output').onclick=()=>{
 stop();let data=exportData()
 if(!data.frames.some(f=>f.pose))return info('没有可导出的动作','请更换清晰的单人视频或重新框选。')
 let u=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),link=document.createElement('a');link.href=u;link.download='Yujian-motion-'+data.player+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),5000)
}
$('upload').onclick=()=>{stop();$('load').showModal()};$('close').onclick=()=>$('load').close();$('load').oncancel=e=>{if(busy)e.preventDefault()}
const cp=e=>[clamp(e.offsetX/e.target.clientWidth,0,1),clamp(e.offsetY/e.target.clientHeight,0,1)]
function cropDraw(){
 let c=$('crop'),g=c.getContext('2d'),w=c.width=stage.videoWidth,h=c.height=stage.videoHeight
 c.style.width='min(100%,'+(44*w/h)+'vh)';g.drawImage(stage,0,0);let s=w/640;g.font='bold '+(17*s)+'px Arial';g.lineWidth=2.5*s
 rects.forEach(([x,y,u,v],i)=>{g.fillStyle=g.strokeStyle=i?'#68dfec':'#bdff7a';g.strokeRect(w*x,h*y,w*u,h*v);g.fillText('AB'[i],w*x+8*s,h*y+20*s)})
 anchors.forEach(([x,y],j)=>{let a=anchors[j?j-1:anchors.length-1];if(j||anchors.length===4)line(g,{x:a[0]*w,y:a[1]*h},{x:x*w,y:y*h},'#ffcb6e',2*s);joint(g,{x:x*w,y:y*h},5*s,'#ffbc5a');g.fillStyle='#ffcc72';g.fillText(j+1,x*w+6*s,y*h)})
 $('step').textContent=mode==='C'?(anchors.length<4?'按顺序点外场四角，下一点为'+['远端左角','远端右角','近端右角','近端左角'][anchors.length]+'（'+anchors.length+'/4）':'四角已点好，检查橙色边线。重新点击画面可重标。'):'拖动矩形框住选手 '+mode+' 的整段活动区域。'+($('layout').value==='1'?'':'还需标注外场四角。')
}
function changeMode(t){$('err').textContent='';mode=t;for(let j of 'ABC')$('sel'+j).classList.toggle('on',j===t);cropDraw()}
for(let k of 'ABC')$('sel'+k).onclick=()=>changeMode(k)
$('layout').onchange=()=>{
 let l=+$('layout').value;anchors=[];rects=l===3?[[0,.48,1,.52],[0,0,1,.48]]:[allBox];$('selB').hidden=l!==3;$('selC').hidden=l===1;changeMode('A')
}
$('file').onchange=async e=>{
 let file=e.target.files[0];if(!file)return
 try{if(stage&&stage!==vid)URL.revokeObjectURL(stage.src);$('area').hidden=true
 matched=null
 stage=await metadata(URL.createObjectURL(file));if(!finite(stage.duration))throw Error('请改用本地 MP4 视频')
 // Reuse reviewed annotations only for the very same byte stream and complete uncropped recording.
 if(file.size<1500000){
 let a=new Uint8Array(await file.arrayBuffer())
 for(let id of Object.keys(guides)){
 let b=bytes('media/'+id+'.mp4')
 if(b.length===a.length&&b.every((x,k)=>x===a[k])){matched=id;break}
 }}
 $('reviewed').hidden=!matched;$('reuse').checked=!!matched
 selected=file.name;$('area').hidden=false;$('start').value=$('seekStart').value=0;$('seekStart').max=$('start').max=Math.max(0,stage.duration-.4);$('duration').value=Math.min(stage.duration,5).toFixed(2);$('layout').onchange();$('err').textContent=''}catch(e){$('err').textContent=e.message}}
$('seekStart').oninput=()=>{$('start').value=$('seekStart').value;stage.onseeked=cropDraw;stage.currentTime=+$('start').value}
$('start').onchange=()=>{$('seekStart').value=$('start').value;$('seekStart').oninput()}
$('crop').onpointerdown=e=>{if(busy)return;if(mode==='C'){$('err').textContent='';if(anchors.length===4)anchors=[];anchors.push(cp(e));cropDraw();return}temp=cp(e);e.target.setPointerCapture(e.pointerId)}
$('crop').onpointermove=e=>{if(!temp||busy)return;let [a,b]=cp(e);rects[mode==='B'?1:0]=[Math.min(a,temp[0]),Math.min(b,temp[1]),Math.abs(a-temp[0]),Math.abs(b-temp[1])];cropDraw()}
$('crop').onpointercancel=$('crop').onpointerup=()=>temp=null
$('full').onclick=()=>{if(mode==='C')anchors=[];else rects[mode==='B'?1:0]=allBox;cropDraw()}
$('extract').onclick=async()=>{
 let t=+$('start').value,d=+$('duration').value
 if(!(t>=0&&d>=.4&&d<=12&&t+d<=stage.duration+.01&&rects.every(b=>b[2]>.05&&b[3]>.05))){$('err').textContent='请框选有效区域，再选 0.4 至 12 秒，结束时间应在视频范围内。';return}
 let cal=$('layout').value==='1'?null:anchors
 let buttons=document.querySelectorAll('#load button,#load input,#load select')
 busy=true;buttons.forEach(b=>b.disabled=true)
 try{if(cal&&cal.length!==4)throw Error('请先点击「标四角」，按顺序选完四个场地角点。');homography(cal)
 stage.onseeked=null;$('err').textContent='正在载入本地模型…'
 let known=matched&&$('reuse').checked&&!cal&&t===0&&Math.round(d*25)===60&&rects.length===1&&rects[0].every((x,i)=>x===allBox[i])?matched:''
 let data=known?[DATA[known]]:[];if(!known)for(let r of rects)data.push(await infer(stage,t,t+d,x=>$('err').textContent='本机估计　选手 '+'AB'[data.length]+'　'+Math.round(x*100)+'%',25,r))
 await startClip(stage,data,rects,selected,0,cal,known);$('load').close();$('area').hidden=true;$('file').value='';$('err').textContent='';stage=null}
 catch(e){$('err').textContent=e.message}finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
async function demo(id){
 let v=await metadata(pathOf('media/'+id+'.mp4','video/mp4'))
 await startClip(v,[DATA[id]],[allBox],$('select').selectedOptions[0].textContent,id==='u4'?28:0,null,id)
}
$('select').onchange=e=>{if(e.target.value)demo(e.target.value)}
setup().then(()=>demo('u4')).catch(e=>{console.error(e);$('wait').hidden=false;$('wait').textContent='三维载入失败，请使用开启硬件加速的桌面 Chrome 或 Edge。'+e.message})
