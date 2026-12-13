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
 if(!$('pose2').checked)return
 if(corners){let q=corners.map(([a,b])=>({x:x+a*W,y:y+b*H}));q.forEach((a,i)=>line(g,a,q[(i+1)%4],'#e4df8888',1))}
 raws.forEach((r,i)=>{
 let f=r.frames[idx],[u,v,c,d]=boxes[i],p=f.p.map(q=>q&&({x:x+(u+c*q.x)*W,y:y+(v+d*q.y)*H}))
 const tint=i?'#68dfec':'#bdff7a'
 for(let [a,b] of edges)if(visible(f.p[a])&&visible(f.p[b])){line(g,p[a],p[b],'#131c22ad',4);line(g,p[a],p[b],tint,1.8)}
 for(let a of ids)if(visible(f.p[a]))joint(g,p[a],3.6,tint)
 })
}
function update(){
 let f=tracks[lookAt][idx],q=f.count
 $('timeText').textContent='F '+(idx+1)+' / '+raw.frames.length+'　'+f.time.toFixed(2)+' s'
 $('count').textContent=q+' / 12';$('elbow').textContent=finite(f.angle)&&!(idNow==='u4'&&idx>=33&&idx<=46)?Math.round(f.angle)+'°':'—'
 $('where').textContent=corners?'四点标定 · 脚下位置估计':'相对移动 · 站位示意'
 $('status').textContent='AB'[lookAt]+'  '+(f.note?'挥拍遮挡 · 需复核':f.jump?'关节突变':!f.pose?'没有有效姿态':f.fill?'短缺口插值':q===12?'主要关节可见':'部分关节存疑')
 $('message').hidden=!!f.pose
 $('message').textContent='选手 '+'AB'[lookAt]+(corners&&!f.ground?' 的脚下位置不明，暂停显示':' 的关键点不足，暂停显示')
 $('tip').textContent=!f.pose?'丢失的长段不会用示范动画替代。可尝试更清晰的片段或缩小选区。':f.fill?'当前帧来自邻帧插值，只为保持连贯，不提供肘角。':f.jump?'左右标签或关节位置发生突变，已隐藏肘角和残影。':idNow==='u4'&&idx>=33&&idx<=46?'此段持拍臂与头部重叠，手腕跟踪有误。请以原片为准，暂不判断击球姿势。':f.flip?'已按指定朝向互换左右侧。侧身转动时，请与原片核对持拍手。':!f.ok?'肩、肘或腕可见性不足。请核对持拍手，必要时放大原片。':q<12?'橙色关节的深度和位置不稳定。判断前请先对照实拍。':'转到侧面看手臂展开，回到原片检查遮挡。角度来自重建骨架。'
 $('bar').value=idx;paintSource();renderRig(idx)
}
function stop(){play=false;stamp++;$('play').textContent='播放'}
let waiting=false,requested=0
async function set(i){requested=clamp(i,0,raw.frames.length-1);if(waiting)return; waiting=true
 try{do{let j=requested;await seek(vid,raw.frames[j].t);idx=j;update()}while(idx!==requested)}finally{waiting=false}}
function resetChart(){
 const {g,w,h}=surface('quality'),s=w/raw.frames.length
 raw.frames.forEach((f,i)=>{let k=quality(f);g.fillStyle=!tracks[lookAt][i].pose?'#c7855b':tracks[lookAt][i].note?'#e3b863':k?'rgba(104,223,236,'+(.14+k/14)+')':'#c7855b';g.fillRect(s*i,0,Math.max(.8,s-1),h)})}

function solve(){
 raws=originalData.map((r,i)=>orient(r,facing[i]))
 tracks=raws.map((r,i)=>reconstruct(r,boxes[i],corners,i,hands[i],$('smooth').checked,false))
 raw=raws[lookAt]
 if(idNow==='u4')tracks[0].slice(33,47).forEach(f=>{f.ok=false;f.angle=null;f.note='occlusion'})
 let avail=tracks[lookAt].filter(f=>f.pose&&!f.fill).length
 $('total').textContent='选手 '+'AB'[lookAt]+'　可重建 '+avail+' / '+raw.frames.length+' 帧　·　25 fps'
 resetChart()
}
async function startClip(v,items,crops,title,n,court=null,id=''){
 stop();while(waiting)await new Promise(r=>setTimeout(r,20))
 if(vid&&!idNow&&vid!==v)URL.revokeObjectURL(vid.src)
 idNow=id;vid=v;originalData=items;facing=[id==="u4"?"front":"auto","auto"];$("face").value=facing[0];boxes=crops;corners=court;lookAt=0;idx=n;hands=['R','R']
 $('select').value=id;$('source').textContent=title.slice(0,48);$('source').title=title
 $('bar').max=items[0].frames.length-1;$('player').options[1].disabled=items.length<2;$('player').value=0;$('hand').value='R'
 solve();await set(n);camera(items.length===2?'court':'angle')
}
$('play').onclick=async()=>{if(play)return stop()
 let t=++stamp;play=true;$('play').textContent='暂停'
 if(idx===raw.frames.length-1)await set(0)
 const start=performance.now(),base=idx
 while(play&&t===stamp){let n=base+Math.floor((performance.now()-start)*.025*+$('speed').value);if(n>idx)await set(n);if(idx===raw.frames.length-1){stop();break}await new Promise(requestAnimationFrame)}}
$('prev').onclick=()=>{stop();set(idx-1)};$('next').onclick=()=>{stop();set(idx+1)};$('bar').oninput=e=>{stop();set(+e.target.value)}
$('bad').onclick=()=>{stop();let a=tracks[lookAt].map((f,i)=>!f.pose?-1:f.count);set(a.indexOf(Math.min(...a)))}
$('pose2').onchange=paintSource;
$('speed').onchange=stop
$('quality').onclick=e=>{stop();set(Math.floor(e.offsetX/e.target.clientWidth*raw.frames.length))}
$('player').onchange=()=>{stop();lookAt=+$('player').value;$('face').value=facing[lookAt];$('hand').value=hands[lookAt];solve();update();camera(view)}
$('face').onchange=()=>{stop();facing[lookAt]=$('face').value;solve();update()}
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
$('original').onclick=$('enlarge').onclick=()=>{
 info('实拍原帧　'+raw.frames[idx].t.toFixed(2)+' s','<canvas id="zoom"></canvas>',true)
 let c=$('zoom');c.width=vid.videoWidth;c.height=vid.videoHeight;c.getContext('2d').drawImage(vid,0,0)}
$('why').onclick=$('guide').onclick=()=>info('从录像到球场',`<h3>1　先看原片，再转动模型</h3><p>示例 01 根据原片预选「偏正面」，并对已发现的挥拍遮挡段加了人工提示。其他录像默认自动判断。若选手始终朝向镜头或背对镜头，可选择对应朝向减少左右混淆。大幅转身或侧拍请用自动。用左右键逐帧查看，空格播放。转到侧面只能看到估计的深度，背后的盲区无法由单台相机直接观测。动作分析与档案进入独立的 3.0 工作区。</p>
<h3>2　单人或双人</h3><p>单人近景只估算横向相对移动，人物在场地中的位置是示意。全场模式要求固定底线镜头，从远端左角开始顺时针点击双打外边界。四点投影仅作用于地面，脚后跟不可见时以踝点代替。请给两位选手分别框选覆盖整段动作的区域。发生重叠、起跳、换边或镜头移动时，落脚位置和选手身份都可能出错。</p>
<h3>3　怎么看可信度</h3><p>模型逐帧输出最多 33 个关键点，显示双侧肩肘腕、髋膝踝 12 点。橙点表示画外或可见性低于 0.6。躯干证据不足时停止显示，平滑模式允许补一至两帧短缺口。残影需持拍臂连续可见。球拍朝向用前臂方向估算，不测触球、球速和真实球路。</p>
<h3>4　导出</h3><p>导出当前选手的动画 JSON，可用配套脚本导入 Blender。含骨段变换、可见性、选区及手动标定，不含原视频。切换录像会替换当前动作。</p>
<h3>代码与数据</h3><p>内置 <a target="_blank" href="https://github.com/google-ai-edge/mediapipe">MediaPipe</a>（<a id="lic1" target="_blank">Apache 2.0</a>）与 <a href="https://github.com/mrdoob/three.js" target="_blank">Three.js</a>（<a id="lic2" target="_blank">MIT</a>）。示例截取自 <a href="https://doi.org/10.6084/m9.figshare.c.6725706.v1" target="_blank">MultiSenseBadminton</a>，S. Kim 与 M. Seong，CC0。已截取、转码并叠加姿态。</p>
<p>平滑算法参考 <a href="https://gery.casiez.net/1euro/" target="_blank">1€ Filter</a>。球场标定的任务拆分参考 <a href="https://github.com/jhwang7628/monotrack" target="_blank">MonoTrack</a>。本页未使用其跟球模型。所有录像在本地处理。</p>`)
$('info').addEventListener('toggle',()=>{if($('lic1')){$('lic1').href=pathOf('vendor/LICENSE.txt','text/plain');$('lic2').href=pathOf('vendor/LICENSE','text/plain')}})
$('classic').onclick=()=>{stop();$('old').hidden=false;let f=$('classicFrame');if(!f.srcdoc)f.srcdoc=window.V3;document.body.style.overflow='hidden'}
$('backHome').onclick=()=>{$('old').hidden=true;document.body.style.overflow='';let w=$('classicFrame').contentWindow;w.replay3D?.stop();w.pause?.();w.document.querySelectorAll('video').forEach(v=>v.pause());resize()}
function exportData(){
 let fr=tracks[lookAt].map(f=>({t:f.time,estimated:f.fill,flag:f.note||(f.jump?"jump":f.flip?"sides-adjusted":null),visible:ids.filter(k=>f.mask[k]),pose:f.pose?Object.fromEntries(Object.entries(f.pose).map(([name,[p,r]])=>[name,[[p.x,-p.z,p.y],[r.w,r.x,-r.z,r.y]]])):null}))
 return {format:'yujian-4',fps:25,player:'AB'[lookAt],hand:hands[lookAt],facing:facing[lookAt],racket:$('racket').checked,box:boxes[lookAt],corners,filtered:$('smooth').checked,frames:fr}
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
 stage=await metadata(URL.createObjectURL(file));if(!finite(stage.duration))throw Error('请改用本地 MP4 视频')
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
 let data=[];for(let r of rects)data.push(await infer(stage,t,t+d,x=>$('err').textContent='本机估计　选手 '+'AB'[data.length]+'　'+Math.round(x*100)+'%',25,r))
 await startClip(stage,data,rects,selected,0,cal);$('load').close();$('area').hidden=true;$('file').value='';$('err').textContent='';stage=null}
 catch(e){$('err').textContent=e.message}finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
async function demo(id){
 let v=await metadata(pathOf('media/'+id+'.mp4','video/mp4'))
 await startClip(v,[DATA[id]],[allBox],$('select').selectedOptions[0].textContent,id==='u4'?28:26,null,id)
}
$('select').onchange=e=>{if(e.target.value)demo(e.target.value)}
setup().then(()=>demo('u4')).catch(e=>{console.error(e);$('wait').hidden=false;$('wait').textContent='三维载入失败，请使用开启硬件加速的桌面 Chrome 或 Edge。'+e.message})

