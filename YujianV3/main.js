const icons={upload:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',clips:'M4 4h16v16H4zM9 8l6 4-6 4z',star:'M5 3h14v18l-7-5-7 5z',sync:'M2 12h4l3-8 5 16 3-8h5',chart:'M4 20V9m6 11V4m6 16v-7m5 7H2',target:'M20 12a8 8 0 1 1-8-8m3 8a3 3 0 1 1-3-3m0 3L21 3m-4 0v4h4',note:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',prev:'M5 5v14m13-14L8 12l10 7z',next:'M19 5v14M6 5l10 7-10 7z',play:'M6 4l13 8-13 8Z',pause:'M7 5v14M17 5v14',aim:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 2v4m0 12v4M2 12h4m12 0h4'}
const icon=k=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(k==='pause'?4:1.8)+'" stroke-linejoin="round" stroke-linecap="round" fill="'+(k==='play'?'currentColor':'none')+'"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon))
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pct=v=>Math.round(v*100)+'%',num=(v,d=0,s='')=>finite(v)?v.toFixed(d)+s:'—',deg=v=>num(v,0,'°')
const colors=['#bcfd70','#66dff9'],tags=['落点未知','到目标区','偏短','出界','其他'],opts=tags.map(t=>'<option>'+t+'</option>').join('')
let clips=[],offset=0,speed=.5,playing=false,timer,run=0,busy=false,show={trail:true,bones:true,angles:true},floor,ceil,toastTimer
function say(a){$('toast').textContent=a;$('toast').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.opacity=0,3200)}
function dialog(title,html){pause();$('title').textContent=title;$('content').innerHTML=html;if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0}
const closeModal=()=>{if(!busy)$('modal').close()}
$('close').onclick=closeModal;$('modal').oncancel=e=>{if(busy)e.preventDefault()}
function loading(t){dialog(t,'<p>视频仅在本机处理。分析完成后可以逐帧检查。</p><progress id="prog" max="1"></progress><p id="progress"></p>');busy=true;$('close').disabled=true}
function done(){busy=false;$('close').disabled=false;closeModal()}
function err(e){done();console.error(e);dialog('操作未完成','<p>'+esc(e.message)+'</p><p>建议使用桌面版 Chrome 或 Edge，确认 MP4 可以正常播放。</p>')}
function tile(i){return '<div class="tile"><div class="line pick"><select aria-label="动作 '+i+'" id="kind'+i+'">'+options('clear')+'</select><select aria-label="持拍手 '+i+'" id="hand'+i+'"><option value="R">右手</option><option value="L">左手</option></select><button id="select'+i+'">选片</button></div><div class="stage"><canvas id="cv'+i+'"></canvas><div class="line top"><b>'+('AB'[i])+'</b><span id="name'+i+'"></span><button id="replace'+i+'">换片 ↗</button></div><div class="time" id="tc'+i+'"></div></div><div class="under line"><select id="land'+i+'" aria-label="落点 '+i+'">'+opts+'</select><span>对齐</span><div><button id="minus'+i+'" aria-label="向前调整">−</button><b id="anchor'+i+'"></b><button id="plus'+i+'" aria-label="向后调整">＋</button></div><button id="edit'+i+'">校正关节</button></div></div>'}
$('pair').innerHTML=tile(0)+tile(1)
function make(v,raw,name,hand='R',tag=tags[0],source='',file=null,kind=window.SAMPLES[source]?.kind||(source==='a'?'move':'clear')){
 return equip(Object.assign(measure(raw,hand),{name,v,tag,source,file,edits:{},confirmed:false}),kind)}
async function sample(id){
 const p='media/'+id+'.mp4'
 const url=assets[p]?pathOf(p,'video/mp4'):URL.createObjectURL(await (await fetch('./'+p)).blob())
 const v=await metadata(url),data=window.SAMPLES[id]
 return make(v,data.raw,data.name,'R',tags[0],id)}
function change(c,i){const last=clips[i];if(last&&(!last.source||!assets['media/'+last.source+'.mp4']))URL.revokeObjectURL(last.v.src)
 clips[i]=c;$('kind'+i).value=c.kind;$('hand'+i).value=c.hand;$('name'+i).textContent=(i?'参照 · ':'本次 · ')+c.name;$('land'+i).value=c.tag
 const cv=$('cv'+i);cv.width=c.raw.w;cv.height=c.raw.h}
function bounds(){
 floor=Math.max(...clips.map(c=>-c.idx));ceil=Math.min(...clips.map(c=>c.s.length-1-c.idx))
 const bar=$('time');bar.min=floor;bar.max=ceil
 $('marks').innerHTML='<span>'+num(floor/25,2)+' s</span><button id="zero" style="left:'+clamp(100*-floor/Math.max(ceil-floor,1),17,83)+'%">对齐帧</button><span>+'+num(ceil/25,2)+' s</span>'
 $('zero').onclick=()=>jump(0)
 $('credit').textContent=clips.some(c=>c.source)?'公开示例 · 在视频库点击缩略图查看来源':'本地视频 · 采样 25 帧/秒 · 仅供动作观察'
}
const frame=(c,k=offset)=>c.s[c.idx+k]
function draw(i,k){
 const c=clips[i],cv=$('cv'+i),ctx=cv.getContext('2d'),{width:w,height:h}=cv,F=frame(c,k),p=F.p,col=colors[i],r=w/640
 ctx.drawImage(c.v,0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round'
 function stroke(a,b,color,width){ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.lineWidth=width*r;ctx.strokeStyle=color;ctx.stroke()}
 function point(q,radius,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(q.x*w,q.y*h,radius*r,0,Math.PI*2);ctx.fill()}
 historyLines(c,ctx,c.idx+k,stroke)
 if(show.trail){
 let j=c.idx+k,wrist=c.arm[2]
 for(let z=Math.max(1,j-13);z<=j;z++){let a=c.s[z-1].p[wrist],b=c.s[z].p[wrist];if(visible(a)&&visible(b)&&dist(a,b)<.35){ctx.globalAlpha=(14+z-j)/15;stroke(a,b,col,4);point(b,2.5,col)}}ctx.globalAlpha=1}
 if(show.bones)arms(c,p,c.idx+k,(pairs,ids)=>{
 for(let [a,b] of pairs){const active=needed(c).includes(a)&&needed(c).includes(b);stroke(p[a],p[b],'#001a2488',active?8:5);stroke(p[a],p[b],active?col:'#eff9ffca',active?5:2)}
 for(let j of ids){let hl=needed(c).includes(j);point(p[j],hl?7:4,'#0f1f27');point(p[j],hl?5:2.5,hl?col:'white')}})
 if(show.angles&&finite(F.ang)){
 let a=p[c.arm[1]],x=clamp(a.x*w+(a.x>.7?-113:20)*r,4,w-91*r),y=clamp(a.y*h-22*r,42*r,h-48*r)
 ctx.fillStyle='#101719e8';ctx.beginPath();ctx.roundRect(x,y,85*r,39*r,9*r);ctx.fill();ctx.fillStyle=col;ctx.font='bold '+23*r+'px Arial';ctx.fillText(deg(F.ang),x+12*r,y+28*r)}
 $('tc'+i).textContent=F.t.toFixed(2)+' s  ·  '+(F.edited?'人工校正':finite(F[c.key])?'F'+String(c.idx+k+1).padStart(2,'0'):'关键点不足')
 $('anchor'+i).textContent=frame(c,0).t.toFixed(2)+'s'
}
let drawing=false,pending=false
async function render(){
 if(drawing){pending=true;return}
 drawing=true
 try{do{pending=false;const k=offset,pair=[...clips];await Promise.all(pair.map(c=>seek(c.v,frame(c,k).t)));if(pair.some((c,i)=>clips[i]!==c)||k!==offset)continue
 draw(0,k);draw(1,k);$('time').value=k;chart();report()
 }while(pending)}catch(e){pause();say(e.message)}finally{drawing=false}}
function pause(){playing=false;clearTimeout(timer);run++;$('play').innerHTML=icon('play');$('play').ariaLabel='播放'}
function jump(n){pause();offset=clamp(n,floor,ceil);return render()}
function toggle(end=ceil){
 if(playing)return pause();if(offset===ceil)offset=floor
 playing=true;const id=++run;$('play').innerHTML=icon('pause');$('play').ariaLabel='暂停'
 const tick=async()=>{if(id!==run)return;let t=performance.now();await render();if(id!==run)return;if(offset>=Math.min(end,ceil))return pause()
 timer=setTimeout(()=>{offset++;tick()},Math.max(1,40/speed-(performance.now()-t)))}
 tick()}
$('play').onclick=()=>toggle();$('time').oninput=e=>jump(+e.target.value);$('back').onclick=()=>jump(offset-1);$('next').onclick=()=>jump(offset+1);$('peak').onclick=()=>jump(0)
document.onkeydown=e=>{if($('modal').open||['INPUT','SELECT','BUTTON'].includes(e.target.tagName))return
 if(['ArrowRight','ArrowLeft',' '].includes(e.key)){e.preventDefault();if(e.key===' ')toggle();else jump(offset+(e.key==='ArrowRight'?1:-1))}}
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{speed=+b.dataset.speed;document.querySelectorAll('[data-speed]').forEach(k=>k.classList.toggle('on',k===b))})
for(const id of Object.keys(show))$(id).onclick=()=>{$(id).setAttribute('aria-pressed',String(show[id]=!show[id]));render()}
function chart(){
 if(clips.length<2)return
 const cv=$('plot'),w=cv.clientWidth,h=cv.clientHeight,ctx=cv.getContext('2d');cv.width=w*2;cv.height=h*2;ctx.scale(2,2)
 const key=$('curve').value==='key'?clips[0].key:$('curve').value,angular=key==='ang',lims=angular?[0,180]:[-2,3],x=k=>35+(w-48)*(k-floor)/Math.max(ceil-floor,1),y=v=>h-14-(h-29)*(clamp(v,...lims)-lims[0])/(lims[1]-lims[0])
 ctx.font='11px Segoe UI';ctx.fillStyle='#95a4ad';for(let i=0;i<=2;i++){let v=lims[0]+i*(lims[1]-lims[0])/2;ctx.fillText(v+(angular?'°':''),0,y(v)+4);ctx.fillStyle='#364046';ctx.fillRect(35,y(v),w-47,.8);ctx.fillStyle='#95a4ad'}
 ctx.fillStyle='#74838a';ctx.fillRect(x(0),6,1,h-14)
 clips.forEach((c,i)=>{ctx.strokeStyle=colors[i];ctx.lineWidth=2;ctx.beginPath();let start=true
 for(let k=floor;k<=ceil;k++){let v=frame(c,k)[key];if(finite(v)){ctx[start?'moveTo':'lineTo'](x(k),y(v));start=false}else start=true}ctx.stroke();let v=frame(c)[key];if(finite(v)){ctx.beginPath();ctx.arc(x(offset),y(v),4,0,7);ctx.fillStyle=colors[i];ctx.fill()}})
 ctx.fillStyle='#ffffffaa';ctx.fillRect(x(offset),4,1,h-9)}
$('plot').onclick=e=>jump(Math.round(floor+((e.offsetX-35)/($('plot').clientWidth-48))*(ceil-floor)))
$('curve').onchange=chart;window.onresize=chart

function summary(k=0){return compare(k)}
function report(){
 const {a,b,title,body,ok,x,y}=compare(offset)
 $('status').textContent=offset?'当前帧':'对齐帧'
 $('metrics').innerHTML='<div class="hint">'+(clips[0].kind===clips[1].kind?names[clips[0].key]+' · '+(clips[0].key==='ang'?'二维投影':'以躯干长度为单位'):'不同动作 · 分别显示')+'</div><div class="line metrics">'+clips.map((c,i)=>{const f=frame(c);return '<div class="metric"><span>'+('AB'[i])+' · '+names[c.key]+'</span><big class="'+('ab'[i])+'">'+metricText(f[c.key],c.key)+'</big><em>邻域可用 '+(i?y:x).valid+' / 5 帧</em></div>'}).join('')+'</div>'
 $('report').innerHTML='<h3 class="'+(!ok?'warn':'')+'">'+title+'</h3><p>'+body+'</p><button id="jump">回看对齐点前后 0.4 秒　↗</button>'
 $('jump').onclick=async()=>{await jump(-10);if(!playing)toggle(10)}
 $('checks').innerHTML=checkpoints();connectChecks()
 $('advice').textContent=adviceFor(offset)
 $('quality').innerHTML=clips.map((c,j)=>'<div class="line"><span>'+('AB'[j])+' · '+c.profile[3]+'　'+(c.confirmed?'已核对':c.auto===c.idx?'自动候选':'待核对')+'</span><b>'+c.usable+' / '+c.s.length+'</b></div><div class="meter"><div style="width:'+pct(c.rate)+';background:'+colors[j]+'"></div></div>').join('')
 const c=clips[0],legs=frame(c).p
 $('legMsg').textContent=[23,24,25,26,27,28].every(j=>visible(legs[j]))?'A · 下肢六点可见':'A · 下肢不全，不评重心'
 $('validate').textContent=clips.every(c=>c.confirmed)?'已确认同机位与阶段 ✓':'确认同机位与阶段'
 $('validate').disabled=clips[0].kind!==clips[1].kind
 $('modeLabel').textContent=c.profile[0]+' · '+c.profile[1]
 $('phaseLabel').textContent=offset< -5?'准备段':offset>5?'后续段':'观察窗口'
}
function evidence(){
 return '<h3>对齐点附近的五帧</h3><table><tr><th>动作指标</th>'+[-2,-1,0,1,2].map(i=>'<th>'+(i>0?'+':'')+i+' 帧</th>').join('')+'</tr>'+clips.map((c,i)=>'<tr><td>'+('AB'[i])+' · '+names[c.key]+'</td>'+inspectWindow(c,c.idx).vs.map(v=>'<td>'+metricText(v,c.key)+'</td>').join('')+'</tr>').join('')+'</table><p>角度为二维投影，距离按肩髋中点间距中位数归一化。缺失以横线显示。当前帧必须有效，且 5 帧中至少 4 帧能同时比较。若差值双向超过 3° 或 0.05 个躯干长度，则标为选帧敏感。单帧差值与窗口中位数偏离超过 15° 或 0.25 个躯干长度时不判断方向。肘角在连续两步内增加至少 15°，且到对齐帧净增至少 12° 时向前回溯递增段。跨步用双踝间距连续两帧缩至对齐时的 80% 作为回看点。以上是辅助选帧规则，未经专业验证。</p>'
}
$('goal').onchange=report
function details(){
 return '<h3>两段视频的测量依据</h3><table><tr><th>指标</th><th>A 本次</th><th>B 参照</th></tr>'+['样本','持拍手','选定落点','自动可用帧','对齐时间','对齐肘角','相对腕高','对齐方式'].map((n,j)=>'<tr><td>'+n+'</td>'+clips.map(c=>{let f=frame(c,0);return '<td>'+esc([c.name.slice(0,15),c.hand==='R'?'右手':'左手',c.tag,c.usable+' / '+c.s.length,f.t.toFixed(2)+' 秒',deg(f.ang),num(f.height,2),f.edited?'人工校正':c.auto===c.idx?c.profile[3]+'候选':c.auto<0?'手动检查':'人工调整'][j])+'</td>'}).join('')+'</tr>').join('')+'</table>'
}
$('review').onclick=()=>{let a=summary();dialog('复盘依据',details()+evidence()+'<h3>'+a.title+'</h3><p>'+a.body+'</p>'+sourceInfo()+'<h3>建议练习 · '+$('goal').value+'</h3><p>'+adviceFor(0)+'</p><p class="small">相对腕高＝肩腕的画面高度差 ÷ 躯干长度中位数。手腕最高时刻与实际触球时刻可能不同。二维夹角受机位影响，不能用来推断力量、损伤或落点原因。</p><button id="goto" class="accent">定位对齐帧</button>');$('goto').onclick=()=>{closeModal();jump(0)}}
function correct(c,n,pts){
 const f=c.s[n];f.p=f.p.slice();c.arm.forEach((j,i)=>f.p[j]=pts[i])
 f.edited=true;f.ang=angle(...pts.map(q=>({x:q.x*c.raw.w,y:q.y*c.raw.h})))
 f.height=c.base>0?(pts[0].y-pts[2].y)*c.raw.h/c.base:null;c.edits[n]=pts
}
function manual(i){if(drawing){say('请稍候，正在定位画面');return}
 pause();const c=clips[i],n=c.idx+offset,pts=[]
 dialog('校正 '+('AB'[i])+' 拍 · '+c.s[n].t.toFixed(2)+' 秒','<p>依次点击持拍侧的肩、肘、腕。请只标记清晰可见的关节。</p><canvas id="editor" style="width:100%;max-height:51vh;object-fit:contain;cursor:crosshair"></canvas><p id="msg"></p><div class="line"><button id="redo">重新标记</button><button id="apply" class="accent" disabled>保存并设为对齐帧</button></div>')
 let cv=$('editor'),ctx=cv.getContext('2d');cv.width=c.raw.w;cv.height=c.raw.h;cv.style.width='min(100%, '+(51*cv.width/cv.height)+'vh)'
 function paint(){ctx.drawImage(c.v,0,0,cv.width,cv.height);ctx.strokeStyle=ctx.fillStyle=colors[i];ctx.lineWidth=4;ctx.beginPath();pts.forEach(p=>ctx.lineTo(p.x*cv.width,p.y*cv.height));ctx.stroke()
 for(let p of pts){ctx.beginPath();ctx.arc(p.x*cv.width,p.y*cv.height,6,0,7);ctx.fill()}
 $('msg').textContent=pts.length===3?'确认关节位置后保存。':'下一点 · '+['肩关节','肘关节','手腕'][pts.length];$('apply').disabled=pts.length!==3}
 cv.onclick=e=>{if(pts.length===3)return;pts.push({x:e.offsetX/cv.clientWidth,y:e.offsetY/cv.clientHeight,v:1});paint()}
 $('redo').onclick=()=>{pts.length=0;paint()};$('apply').onclick=()=>{if(dist(pts[0],pts[1])<.01||dist(pts[1],pts[2])<.01){$('msg').textContent='两个标记太近，请重新标记。';return}correct(c,n,pts);equip(c,c.kind,false);markOn(c,n);closeModal();bounds();jump(0)};paint()
}
for(let i=0;i<2;i++){
 $('land'+i).onchange=e=>clips[i].tag=e.target.value
 $('replace'+i).onclick=()=>upload(i);$('edit'+i).onclick=()=>manual(i)
 for(const [key,delta] of [['minus',-1],['plus',1]])$(key+i).onclick=()=>{const c=clips[i];markOn(c,clamp(c.idx+delta,0,c.s.length-1));bounds();jump(0)}
}
function upload(i=0){
 dialog('导入一拍','<div class="flex"><label>动作<select id="actionForm">'+options(clips[i]?.kind||"clear")+'</select></label><label>替换<select id="which"><option>A 本次</option><option>B 参照</option></select></label><label>持拍手<select id="hand"><option value="R">右手</option><option value="L">左手</option></select></label><select id="tag">'+opts+'</select></div><p>选择侧面、单人、持拍手清晰的视频。建议 H.264 MP4，选取 1 至 6 秒，包含一次完整挥拍。同一长视频可以分别导入 A、B。</p><input type="file" accept="video/*" id="file"><div id="trim"></div><p class="warn" id="error"></p>')
 $('which').selectedIndex=i
 $('file').onchange=async e=>{
 let file=e.target.files[0];if(!file)return
 const url=URL.createObjectURL(file)
 try{let v=await metadata(url);if(!finite(v.duration))throw Error('视频时长不可用')
 $('trim').innerHTML='<div class="flex"><label>开始秒 <input id="start" type="number" step="0.04" value="0"></label><button id="sHere">以当前帧开始</button><label>结束秒 <input id="end" type="number" step="0.04" value="'+Math.min(4,v.duration).toFixed(3)+'"></label><button id="eHere">以当前帧结束</button></div><p class="small">可拖动视频进度条选择起止点。仅保存到档案时才会在此浏览器中保留本地源文件。</p><button class="accent" id="go">开始姿态分析</button>'
 v.controls=true;$('trim').prepend(v);$('sHere').onclick=()=>$('start').value=v.currentTime.toFixed(3);$('eHere').onclick=()=>$('end').value=v.currentTime.toFixed(3)
 $('go').onclick=async()=>{v.pause();const a=$('start').valueAsNumber,b=$('end').valueAsNumber,j=$('which').selectedIndex,h=$('hand').value,tag=$('tag').value
 if(!finite(a+b)||a<0||b>v.duration+.002||b-a<.99||b-a>6.001){$('error').textContent='请在视频范围内选择 1 至 6 秒。';return}
 await analyze(v,a,b,file.name.slice(0,40),h,tag,'',file,j,$('actionForm').value)}
 }catch(ex){URL.revokeObjectURL(url);$('error').textContent=ex.message}}
}
async function analyze(v,a,b,name,hand,tag,source,file,j,kind){
 loading('正在识别持拍侧关节')
 try{let raw=await infer(v,a,b,f=>{$('prog').value=f;$('progress').textContent='已处理 '+pct(f)+'　·　每秒采样 25 帧'})
 const c=make(v,raw,name,hand,tag,source,file,kind);if(j===0&&clips[0])lastShot=pack(clips[0]);change(c,j);done();bounds();await jump(0);say(c.ok?'分析完成，请核对关节位置':'可用帧不足，已暂停自动比较')}
 catch(e){err(e)}
}
$('new').onclick=()=>upload(0)
async function database(method,key){
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('yujian-v3-groups',1);r.onupgradeneeded=()=>r.result.createObjectStore('pairs',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
 return new Promise((resolve,reject)=>{const tx=db.transaction('pairs',method==='getAll'?'readonly':'readwrite'),store=tx.objectStore('pairs'),op=store[method](key);tx.oncomplete=()=>{resolve(op.result);db.close()};tx.onabort=()=>{db.close();reject(Error('浏览器未允许本地存储或空间不足。请改用导出报告。'))}})
}
/* local storage and personal reference are in studio.js */
const sourceURL='https://commons.wikimedia.org/wiki/File:Zmagovalna_to%C4%8Dka_Kaje_Stankovi%C4%87_za_tretji_naslov_slovenske_prvakinje.webm'
const sourceText='MultiSenseBadminton · Seong 等 · CC0 · doi.org/10.6084/m9.figshare.c.6725706.v1'
const matchText='Badminton klub Ljubljana · CC BY 3.0 · 剪辑、裁切、静音和姿态叠加'
const credit='<p class="small"><a href="https://doi.org/10.6084/m9.figshare.c.6725706.v1" target="_blank" rel="noopener">'+sourceText+'</a>。使用正手高远球录像，已截取、裁切及重新编码。样本编号为本项目内部编号。</p><p class="small"><a href="'+sourceURL+'" target="_blank" rel="noopener">比赛录像原片</a> · '+matchText+' · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">许可条款</a>。仅演示过顶挥拍，未判断球种。</p>'
$('help').onclick=$('about').onclick=()=>dialog('怎样复盘两拍','<p>在视频库选同类动作。A、B 各自可换片与选持拍手。蓝色残影显示本拍先前的位置，独立于当前实拍。三维示范只提供两拍人工校正的高远球。技术提示由规则生成。</p><h3>1　选一拍，再选参照</h3><p>默认示例来自公开录像。可在视频库换片或重新推理。点“导入视频”替换一侧，按真实情况选持拍手和落点。建议同一人、同一角度、固定机位、全身清晰入镜。</p><h3>2　检查对齐位置</h3><p>程序按动作寻找腕高、步幅或腕速等候选峰值，作为同步起点。可用每侧的 − / ＋ 微调，或在当前画面标记肩、肘、腕。拖动时间轴或点曲线能同步定位，键盘左右键步进，空格播放。</p><h3>3　读懂数值</h3><p>MediaPipe Pose Landmarker 逐帧识别。每秒采样 25 次，各项指标分别检查用到的关键点，要求在画面内且可见性至少 0.6。相对腕高取肩与腕的纵坐标差除以本段躯干投影长度中位数。整段有效率低于 55% 时暂停自动比较。遮挡、运动模糊和左右误认会导致偏差。曲线中的归一化距离显示范围为 −2 到 3。</p><p>输出是二维观察，不能确定触球、发力或球速。建议由本机规则生成。视频不会上传，档案由当前浏览器管理。清除浏览器数据可能移除训练记录。</p><h3>4　建立自己的参照</h3><p>导入自己的两拍，标记真实落点，确认同机位与阶段。在「保存本组」里沿用同一个训练组名，勾选同人、同机位、相似来球和相同目标。到目标区与偏短各积累 5 拍有效记录后，「训练档案」可选出接近到位组中位数的一拍作 B。导出的报告包含两张原片截图，请留意个人信息。</p><h3>素材与算法</h3><p>各视频的作者、许可和处理方式见视频库缩略图。教学外链需联网。</p>'+credit+'<p class="small">Google MediaPipe Tasks Vision · Apache 2.0。<a href="https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker" target="_blank" rel="noopener">技术说明</a>　<a href="'+pathOf('vendor/LICENSE.txt','text/plain')+'" target="_blank">开源许可</a></p>')
$('work').onclick=()=>window.scrollTo({top:0,behavior:'smooth'})
function download(blob,name){let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)}
$('export').onclick=async()=>{
 pause();await jump(0);while(drawing)await new Promise(r=>setTimeout(r,30))
 const s=summary(),timings=clips.map((c,i)=>'AB'[i]+'　'+(timing(c)?.txt||'未找到稳定片段')).join('<br>'),html='<!doctype html><meta charset="utf-8"><title>羽见 AI 复盘报告</title><style>body{font:16px/1.7 Microsoft YaHei,sans-serif;max-width:860px;margin:5% auto;padding:0 4%;color:#173538}img{width:49%;vertical-align:top}table{border-collapse:collapse;width:100%}td,th{padding:6px;text-align:left;border-bottom:1px solid #ccc}a{color:#267264}.small{font-size:12px}@media print{body{font-size:12px;margin:0}img{max-height:270px;object-fit:contain}}</style><h1>羽见 AI　双拍复盘报告</h1>'+[0,1].map(i=>'<img src="'+$('cv'+i).toDataURL('image/jpeg',.9)+'">').join(' ')+'<h2>'+s.title+'</h2><p>'+s.body+'</p>'+details()+evidence()+'<h3>回看原片 · 相对对齐帧</h3><p>'+timings+'</p>'+sourceInfo()+'<h3>下次练习 · '+$('goal').value+'</h3><p>'+adviceFor(0)+'</p><p>仅供二维动作观察。相对腕高以本段躯干长度中位数为单位，自动对齐帧不代表实际触球。</p>'+credit
 download(new Blob([html],{type:'text/html;charset=utf-8'}),'羽见AI_双拍复盘报告.html');say('已导出，可用浏览器打印为 PDF')}
async function boot(){
 loading('加载两段实拍示例');try{(await Promise.all(window.DEFAULTS.map(sample))).forEach(change);bounds();done();await jump(0)}catch(e){err(e)}}
boot()
$('study').onclick=()=>{
 dialog('公开数据实验 · 击球位置与落点','<p>从 3,878 条正手高远球标注中，筛出同时有纵向落区和前后击球位置的 3,666 条。切换参与者，观察分布怎样变化。</p><div class="line"><select id="person"><option value="all">全部参与者</option>'+Object.keys(STATS).map(n=>'<option>'+n+'</option>').join('')+'</select><span class="small">编号代表落区，单位并非米</span></div><div id="bars"></div><h3>为什么要和自己比较？</h3><p>全部 133 条标为身后击球的记录中，131 条来自 Sub00 和 Sub01。混合所有人时，球员差异也会影响组间结果。先选 Sub01 看看，前后两组最常见的落区是否相同。</p><p class="small">数据来自 MultiSenseBadminton 全体参与者的原始标注，与页面上选取的两个视频片段没有逐拍绑定。每组柱高按组内百分比计算，标签显示实际次数。</p>')
 function stats(){
 const id=$('person').value,rows=id==='all'?Object.values(STATS):[STATS[id]]
 $('bars').innerHTML=[0,1].map(j=>{const v=[0,1,2,3,4,5].map(n=>rows.reduce((a,b)=>a+b[j][n],0)),sum=v.reduce((a,b)=>a+b,0)
 return '<h3>'+['身前击球','身后击球'][j]+'　'+sum+' 条</h3>'+(sum?'<div style="display:flex;gap:8px">'+v.map((n,i)=>'<div style="flex:1;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;font-size:12px">'+n+'<div style="height:'+Math.max(1,92*n/sum)+'px;background:'+colors[j]+';margin:4px 0;opacity:'+(n?1:.18)+'"></div>区 '+i+'</div>').join('')+'</div>':'<p class="small">该参与者没有符合条件的这类记录。</p>')}).join('')
 }$('person').onchange=stats;stats()
}
