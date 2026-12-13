// Profiles are selected by users or curated segment metadata, never inferred from a single frame.
const modes={
 clear:['羽毛球','正手高远球','ang','腕高附近','从引拍到挥拍，观察肘部何时开始展开。','保持来球和目标区相近，先打 5 拍，再试 5 拍提前架拍。分别记下到后场的次数。'],
 step:['羽毛球','上网跨步','stride','最大步幅','前脚到位后，两脚何时开始重新靠拢？','用相同起点慢做 5 次上网回位，观察双脚间距开始缩小的时刻。'],
 move:['羽毛球','移动回位','stride','最大步幅','看移动后双脚间距的变化，再对照球场标线。','从同一准备位启动，记下 5 次回到准备位的用时。'],
 smash:['羽毛球','正手杀球','ang','腕高附近','查看引拍与手臂展开顺序。没有球拍跟踪时不能确认击球点。','先慢放同机位的两拍，再做 5 次舒适速度的空挥，核对架拍时间。'],
 drop:['羽毛球','正手吊球','height','腕高附近','用准备姿势相似的两拍比较腕高，另记真实落区。','选一个网前目标区，记录 5 次落点和准备姿势，先看稳定性。'],
 short:['羽毛球','反手短发','reach','手腕最远','看出手前腕部与肩部的相对位置。','固定发球位置，连续发 5 球，用同一短发目标区核对效果。'],
 lift:['羽毛球','正手挑球','reach','手腕最远','看跨步到位时手腕与肩的间距。','将前脚落地和手腕前送分别暂停，观察两者的先后。'],
 drive:['羽毛球','平抽挡','ang','腕速峰值','留意连续击球之间的前臂还原。','同一速度下连续平抽，逐拍检查回到准备姿势的时间。'],
 serve:['网球','发球','toss','抛球手高点','抛球臂抬起时，持拍手在哪里？这里跟踪手腕，不测球的顶点。','用同一侧面机位做 5 次抛球练习，对照抛球手高度和落点是否稳定。'],
 two:['网球','双手反拍','gap','腕速峰值','双腕距离变化可反映遮挡或换位，请先核对两只手。','同一机位慢放 5 次双反，比较双手回到身前的节奏。'],
 tennis:['网球','正手击球','reach','手腕最远','比较手腕相对肩的伸展幅度。','固定来球方向，分直线与斜线记录落点，分别复盘。'],
 fore:['乒乓球','正手上旋','ang','腕速峰值','观察引拍后肘部展开、还原与下一次准备。','选择一组节奏接近的连续球，比较每拍结束到重新准备的时间。'],
 back:['乒乓球','反手上旋','ang','腕速峰值','留意前臂展开后能否及时回到身前。球台遮挡时只分析上肢。','慢速连续反手 5 拍，画面中标出手腕回到准备区的时间。']
}
const names={ang:'持拍肘角',height:'相对腕高',reach:'肩腕间距',stride:'双踝间距',gap:'双腕间距',toss:'抛球手相对高度',elbow:'相对肘高'}
const options=k=>Object.keys(modes).map(x=>'<option value="'+x+'" '+(k===x?'selected':'')+'>'+modes[x][0]+' · '+modes[x][1]+'</option>').join('')
function equip(c,kind,init=true){
 c.kind=kind;c.profile=modes[kind];c.key=c.profile[2]
 const [a,b,w]=c.arm,other=c.hand==='R'?11:12
 const h=c.raw.h,basis=c.base>h*.055?c.base:null
 c.s.forEach((r,i)=>{
 const p=r.p,ok=(...ids)=>ids.every(j=>visible(p[j]))
 const span=(j,k)=>basis&&ok(j,k)?Math.hypot((p[j].x-p[k].x)*c.raw.w,(p[j].y-p[k].y)*h)/basis:null
 const high=(j,k)=>basis&&ok(j,k)?(p[j].y-p[k].y)*h/basis:null
 r.toss=high(other,other+4);r.stride=span(27,28);r.gap=span(15,16);r.elbow=high(a,b);r.reach=span(a,w)
 if(ok(a,b,w)&&!finite(r.ang))r.ang=angle(...[a,b,w].map(j=>({x:p[j].x*c.raw.w,y:p[j].y*h})))
 const last=c.s[i-1]?.p[w];r.motion=visible(last)&&ok(w)&&dist(last,p[w])<.29?dist(last,p[w]):null
 })
 const cand=['ang','gap'].includes(c.key)&&c.profile[3]==='腕速峰值'?'motion':c.key==='ang'?'height':c.key
 let best=-Infinity,id=-1
 for(let i=2;i<c.s.length-2;i++){let v=c.s[i][cand],near=c.s.slice(i-1,i+2).map(x=>x[cand]).filter(finite)
 if(near.length<2||!finite(v)||!finite(c.s[i][c.key]))continue
 const rank=.65*median(near)+.35*v
 if(rank>best){id=i;best=rank}}
 c.usable=c.s.filter(r=>finite(r[c.key])).length;c.rate=c.usable/c.s.length;c.ok=c.rate>=.55&&id>=0;c.auto=c.ok?id:-1
 if(init)c.idx=c.ok?id:Math.floor(c.s.length/2)
 return c
}
function needed(c){
 return c.key==='stride'?[27,28]:c.key==='gap'?[15,16]:c.key==='toss'?(c.hand==='R'?[11,15]:[12,16]):c.key==='reach'?[c.arm[0],c.arm[2]]:c.arm
}
const metricText=(v,key)=>finite(v)?key==='ang'?deg(v):num(v,2):'—'
function inspectWindow(c,i){
 let list=Array.from({length:5},(_,j)=>c.s[i+j-2]),vs=list.map(x=>x?.[c.key]),good=vs.filter(finite),ids=needed(c)
 let jump=false
 for(let j=1;j<5;j++){let a=list[j-1]?.p,b=list[j]?.p;if(!a||!b)continue
 if(c.key==='ang'&&finite(vs[j])&&finite(vs[j-1])&&Math.abs(vs[j]-vs[j-1])>60)jump=true
 for(let id of ids)if(visible(a[id])&&visible(b[id])&&dist(a[id],b[id])>.28)jump=true
 if(c.key!=='stride'&&visible(a[15])&&visible(a[16])&&visible(b[15])&&visible(b[16])&&dist(a[15],b[16])+dist(a[16],b[15])+.17<dist(a[15],b[15])+dist(a[16],b[16]))jump=true
 }
 const ok=good.length>=4&&finite(vs[2])&&!jump
 return {ok,vs,jump,valid:good.length,med:ok?median(good):null}
}
function compare(k=0){
 let [a,b]=clips,key=a.key,x=inspectWindow(a,a.idx+k),y=inspectWindow(b,b.idx+k)
 let v=frame(a,k),w=frame(b,k)
 const result=(title,body,ok=false)=>({a:v,b:w,title,body,ok,x,y,key})
 if(a.kind!==b.kind)return result('动作不同，先并排看','请在视频库中选取相同动作，或用各侧的动作菜单核对类型。')
 if(!a.ok||!b.ok)return result('整段可见性不足','至少一拍的主指标有效率低于 55%，或未找到连续候选。请换近一些的固定机位，让需要观察的部位完整入镜。')
 if(x.jump||y.jump)return result('轨迹突跳，先检查持拍手','相邻帧可能换手或换人。点击校正关节，或换到主体更清楚的片段。')
 if(!x.ok||!y.ok)return result('附近证据不足','前后各检查 2 帧，A 有 '+x.valid+' / 5 帧，B 有 '+y.valid+' / 5 帧。当前帧有效且两侧各至少 4 帧时才比较。')
 let diff=x.vs.map((e,i)=>finite(e)&&finite(y.vs[i])?e-y.vs[i]:null).filter(finite)
 if(diff.length<4)return result('可配对的帧不足','两侧同时可用的时刻少于 4 个，调整对齐点后再比较。')
 let eps=key==='ang'?3:.05
 if(Math.min(...diff)<-eps&&Math.max(...diff)>eps)return result('差异随选帧反转','前后移动两帧，A 与 B 的大小关系发生变化。先核对动作阶段，不给出方向性建议。')
 if(Math.abs(median(diff)-(x.vs[2]-y.vs[2]))>(key==='ang'?15:.25))return result('单帧与邻近帧差异较大','当前 A−B 为 '+signed(x.vs[2]-y.vs[2],key)+'，附近配对差值中位数为 '+signed(median(diff),key)+'。先慢放核对持拍手和阶段，暂不判断哪拍更好。')
 if(!a.confirmed||!b.confirmed)return result('请确认两拍处于同一阶段','程序只找到了候选位置。用下方 ± 调整各拍，再确认同一机位、动作阶段和持拍手。')
 let d=median(diff)
 return result(Math.abs(d)<eps?'两拍在此处相近':'A 拍'+names[key]+(d>0?'更大 ':'更小 ')+metricText(Math.abs(d),key),'配对差值取中位数，共 '+diff.length+' 帧。'+a.profile[4]+' 差异不等于动作优劣。',true)
}
function adviceFor(k){
 const s=compare(k),a=clips[0]
 if(!s.ok)return !a.ok||!clips[1].ok?'先换一段画面。'+(a.key==='stride'?'让双脚全程入镜，保留地面标线。':'尽量靠近主体，拍到完整的肩、肘和手腕。'):a.profile[4]+' 建议先核对录像，再决定是否调整。'
 if($('goal').selectedIndex===1)return '保持机位不变，分两组各拍 5 次，分别记录目标区命中数。对照两组表现，不用单帧推断原因。'
 if($('goal').selectedIndex===2)return '把两拍降到 0.25 倍速，分别找到准备、动作峰值、还原。记录这三处时间，比较哪段节奏不同。'
 if(a.key==='ang'&&a.kind==='clear'&&a.tag===tags[2]&&clips[1].tag===tags[1])return '这次偏短，参照拍到位。先慢放两拍的准备段，再做 5 次常规架拍和 5 次提早架拍，分别记下到位数。下组调换顺序再试。'
 return a.profile[5]
}
function markOn(c,idx){c.idx=idx;c.confirmed=false}
function arms(c,points,i,draw){
 const a=c.s[i],kind=+$('density').value
 if(!a)return
 let ids=[11,12,13,14,15,16,23,24,25,26,27,28,17,18,19,20,21,22,29,30,31,32].slice(0,kind)
 const pairs=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28],[15,17],[15,19],[15,21],[16,18],[16,20],[16,22],[27,29],[27,31],[29,31],[28,30],[28,32],[30,32]]
 const visiblePairs=pairs.filter(([j,k])=>ids.includes(j)&&ids.includes(k)&&visible(a.p[j])&&visible(a.p[k]))
 draw(visiblePairs,ids.filter(j=>visible(a.p[j])))
}
function historyLines(c,ctx,n,stroke){
 let skip=+$('residue').value
 if(!skip)return
 for(let j=3;j>=1;j--){
 let q=n-j*skip;if(q<0)continue
 let p=c.s[q].p;ctx.globalAlpha=[0,.51,.34,.19][j]
 arms(c,p,q,pairs=>{for(let [a,b] of pairs){
 if($('armOnly').checked&&(!c.arm.includes(a)||!c.arm.includes(b)))continue
 let valid=true
 for(let u=q+1;u<=n;u++)for(let m of [a,b]){let cur=c.s[u].p[m],prev=c.s[u-1].p[m];if(!visible(cur)||!visible(prev)||dist(cur,prev)>.23)valid=false}
 if(valid)stroke(p[a],p[b],'#8be8ff',6)
 }})
 }
 ctx.globalAlpha=1
}

function signed(v,k){return (v>0?'+':'')+metricText(v,k)}
function timing(c){
 const t=c.idx, val=i=>c.s[i]?.[c.key],ms=n=>Math.round(1000*(c.s[n].t-c.s[t].t)), out=(i,txt)=>({i,txt:'F'+(i+1)+' · '+txt})
 if(!c.ok||!inspectWindow(c,t).ok)return null
 if(c.key==='stride'){
  for(let i=t+1;i<=t+18&&i<c.s.length-1;i++){
   if(![val(i),val(i+1)].every(finite)||!inspectWindow(c,i).ok)return null
   if(Math.max(val(i),val(i+1))<=.8*val(t))return out(i,'踝距缩小 20%　+'+ms(i)+' ms')
  }
 }else if(c.key==='ang'){
  for(let i=t-2;i>=Math.max(t-12,1);i--){
   if(![val(i),val(i+1),val(i+2)].every(finite)||!inspectWindow(c,i).ok)return null
   if(val(i+2)-val(i)>=15&&val(i+1)>val(i)&&val(i+2)>val(i+1)&&val(t)-val(i)>=12){
    while(i>Math.max(t-12,1)&&finite(val(i-1))&&val(i)-val(i-1)>3&&inspectWindow(c,i-1).ok)i--
    return out(i,'肘角连续增大　'+ms(i)+' ms')
   }
  }
 }else if(c.key==='toss'){
  if(finite(c.s[t].height))return out(t,'持拍腕高　'+num(c.s[t].height,2))
 }else if(c.key==='reach'||c.key==='height'||c.key==='gap'){
  const i=t-5;if(i>=0&&inspectWindow(c,i).ok)return out(i,'前 200 ms　'+metricText(val(i),c.key))
 }
 return null
}
function checkpoints(){
 const demo=clips.every(c=>['u2','u0'].includes(c.source)&&c.kind==='clear'&&c.hand==='R')
 const rows=clips.map((c,i)=>{let q=timing(c),n='AB'[i]
 return '<div>'+n+'　'+(q?'<button data-scan="'+(q.i-c.idx)+'">'+q.txt+' ↗</button>':'未找到稳定片段')+'</div>'}).join('')
 return '<div class="chk"><b>回看原片 · 相对对齐帧</b>'+rows+(demo?'<div class="swap"><button id="modelFrame">三维示范选帧</button><button id="autoFrame">自动候选帧</button></div>':'')+'</div>'
}
function connectChecks(){
 document.querySelectorAll('[data-scan]').forEach(b=>{let n=+b.dataset.scan;b.disabled=n<floor||n>ceil;b.onclick=()=>jump(n)})
 if($('modelFrame'))for(let t of ['modelFrame','autoFrame'])$(t).onclick=()=>{
  clips.forEach(c=>markOn(c,t==='autoFrame'?c.auto:c.source==='u2'?35:37));bounds();jump(0)
 }
}
