// Offline footage, review and local practice archive
const pairs3=[['高远球','u2','u0'],['网球发球','ten1','ten1b'],['双手反拍','ten2','ten2b'],['正手上旋','ping1','ping1b'],['反手上旋','ping2','ping2b'],['比赛移动','rally2','rally3']]
const lessons=[['正手高远球','5dIfqiscRsg'],['正手杀球','n75rOLa0r0I'],['正手吊球','Z-7P3ZwAgsY'],['滑板吊球','mPW7YA2hnA8'],['反手发短球','5Emr1hIU1YE'],['正手挑球','zC8jwBcEkQw'],['正手平抽','hFIc77HRSiA'],['反手平抽','9YYIkI7-5bI']]
const clipKind=id=>SAMPLES[id].kind||(id==='a'?'move':'clear')
function license3(id){
 if(!id)return '<p class="small">用户导入 · 本地视频</p>'
 let t=CATALOG[id]?.credit
 if(!t)return id==='a'?'<p class="small"><a href="'+sourceURL+'" target="_blank">'+matchText+'</a></p>':'<p class="small"><a href="https://doi.org/10.6084/m9.figshare.c.6725706.v1" target="_blank">'+sourceText+'</a></p>'
 return '<p class="small"><a href="'+esc(t[4])+'" target="_blank" rel="noopener">'+esc(t[3])+'</a>　<a href="'+esc(t[6])+'" target="_blank" rel="noopener">'+esc(t[5])+'</a><br>'+esc(t[7])+' 复盘画面另叠加测量标记。</p>'
}
function sourceInfo(){return '<h3>本组片源</h3>'+[...new Set(clips.map(c=>c.source))].map(license3).join('')}
let lastShot=null,lastSection='全部'
async function installPair(list){
 pause();window.tab3(false)
 try{
 if(clips[0]&&list.some(([i])=>i===0))lastShot=pack(clips[0])
 for(const [i,c] of list){change(c,i);c.confirmed=false}
 closeModal();bounds();await jump(0)
 }catch(e){err(e)}
}
async function vault(side=0,section=lastSection){
 window.replay3D?.stop()
 lastSection=section
 let cats=['全部','羽毛球','网球','乒乓球','远景测试','教学外链']
 const ids=Object.keys(SAMPLES).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).sort((a,b)=>Number(/^s\d/.test(a))-Number(/^s\d/.test(b))||('usptr'.indexOf(a[0])-'usptr'.indexOf(b[0])))
 let group=ids.filter(id=>section==='全部'||modes[clipKind(id)][0]===section||section==='远景测试'&&/^s\d/.test(id))
 dialog('视频库','<div id="vault"><div class="quick"><b>成对载入</b>'+pairs3.map(([n],i)=>'<button data-pair="'+i+'">'+n+'</button>').join('')+'</div><div class="filters">'+cats.map(x=>'<button class="'+(x===section?'active':'')+'" data-cat="'+x+'">'+x+'</button>').join('')+'<span>'+ (section==='教学外链'?'BWF · 需联网':group.length+' 个片段')+'</span></div>'+
 (section==='教学外链'?'<p>点击打开 BWF Development 教学视频。网页内不包含这些视频。</p><div class="extLessons">'+lessons.map(([n,id],i)=>'<a href="https://www.youtube.com/watch?v='+id+'" rel="noopener" target="_blank">0'+(i+1)+'　'+n+'　↗</a>').join('')+'</div>':
 '<div class="grid3">'+group.map(id=>{let c=SAMPLES[id],k=modes[clipKind(id)]
 return '<article><button class="thumb" data-watch="'+id+'"><img alt="'+esc(c.name)+'" src="data:image/jpeg;base64,'+POSTERS[id]+'"><span>▶　'+(c.watch?'特写慢放':/^s\d/.test(id)?'远景测试':k[0])+'</span></button><div class="card3"><strong>'+esc(c.name)+'</strong><div>'+(c.watch?'只看球拍与球':k[1]+' · '+num(c.raw.frames.length/25,2)+' s')+'</div><div class="flex">'+(c.watch?'<button data-watch="'+id+'">慢放与来源</button>':[0,1].map(i=>'<button class="'+(i===side?'lit':'')+'" data-side="'+i+'" data-load="'+id+'">选作 '+('AB'[i])+'</button>').join(''))+'</div></div></article>'}).join('')+'</div>')+
 '<p class="small">点缩略图查看原片及许可。A 为本次动作，B 为参照。多段取自同一录像，远景用于观察遮挡和丢点。</p><div class="quick"><button id="retry0">重新识别 A</button><button id="retry1">重新识别 B</button>'+(lastShot?'<button id="previous">上一拍 A 作参照</button>':'')+'</div></div>')
 document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>vault(side,b.dataset.cat))
 document.querySelectorAll('[data-pair]').forEach(b=>b.onclick=async()=>{try{let cs=await Promise.all(pairs3[b.dataset.pair].slice(1).map(sample));await installPair(cs.map((c,i)=>[i,c]))}catch(e){err(e)}})
 document.querySelectorAll('[data-load]').forEach(b=>b.onclick=async()=>{try{await installPair([[+b.dataset.side,await sample(b.dataset.load)]])}catch(e){err(e)}})
 document.querySelectorAll('[data-watch]').forEach(b=>b.onclick=()=>{
 let id=b.dataset.watch,c=SAMPLES[id]
 dialog(c.name,'<video id="peek" muted playsinline controls style="width:100%;max-height:49vh;background:black"></video><div class="quick"><button id="slow">0.25× 慢放</button><button id="normal">原速播放</button><button id="returnVault">返回视频库</button></div><p>'+(c.watch?'特写仅用于观察拍与球，不提供人体测量。':modes[clipKind(id)][4])+'</p>'+license3(id))
 let v=$('peek');v.src=pathOf('media/'+id+'.mp4','video/mp4')
 $('slow').onclick=()=>{v.playbackRate=.25;v.play()};$('normal').onclick=()=>{v.playbackRate=1;v.play()};$('returnVault').onclick=()=>{v.pause();vault(side)}
 })
 for(let j=0;j<2;j++)$('retry'+j).onclick=async()=>{try{let c=clips[j],v=c.file?await metadata(URL.createObjectURL(c.file)):(await sample(c.source)).v;await analyze(v,c.s[0].t,c.s.at(-1).t+.04,c.name,c.hand,c.tag,c.source,c.file,j,c.kind)}catch(e){err(e)}}
 if($('previous'))$('previous').onclick=()=>useReference(lastShot)
}
$('modal').addEventListener('close',()=>document.querySelectorAll('#modal video').forEach(v=>v.pause()))
$('library').onclick=$('samples').onclick=()=>vault()
for(let i=0;i<2;i++){
 $('select'+i).onclick=()=>vault(i)
 $('kind'+i).onchange=e=>{let c=clips[i];equip(c,e.target.value);c.confirmed=false;bounds();jump(0)}
 $('hand'+i).onchange=e=>{let c=clips[i];if(Object.keys(c.edits).length&&!confirm('切换持拍手将清空本拍的手动校正，继续吗？')){e.target.value=c.hand;return}
 clips[i]=make(c.v,c.raw,c.name,e.target.value,c.tag,c.source,c.file,c.kind);bounds();jump(0)}
}
for(let id of ['density','armOnly','residue'])$(id).onchange=()=>render()
document.querySelectorAll('[data-at]').forEach(b=>b.onclick=()=>jump(+b.dataset.at))
$('validate').onclick=()=>{
 pause()
 if(clips.every(c=>c.confirmed)){clips.forEach(c=>c.confirmed=false);report();return}
 dialog('核对观察帧','<p>请核对当前画面中的持拍手、镜头方向和动作阶段。确认后，两侧当前画面将成为同步零点。左右手可在对比视频上方修改。</p><p>'+clips.map((c,i)=>'AB'[i]+' · '+(c.hand==='R'?'右':'左')+'手　F'+(1+c.idx+offset)+'　'+frame(c).t.toFixed(2)+' s').join('<br>')+'</p><div class="quick"><button id="checked" class="accent">同机位、同阶段，确认选帧</button><button id="cancelCheck">返回调整</button></div>')
 $('cancelCheck').onclick=closeModal
 $('checked').onclick=()=>{clips.forEach(c=>{c.idx+=offset;c.confirmed=true});closeModal();bounds();jump(0)}
}
function pack(c){
 let {raw,name,hand,tag,source,file,kind,edits,idx,confirmed,key}=c,win=inspectWindow(c,idx)
 let uid=JSON.stringify([source||[file.name,file.size,file.lastModified],raw.frames[0].t,raw.frames.at(-1).t])
 return {raw,name,hand,tag,source,file,kind,edits,idx,confirmed,key,uid,metric:confirmed&&win.ok&&c.ok?win.med:null}
}
async function unpack(c){
 const v=await metadata(c.source?pathOf('media/'+c.source+'.mp4','video/mp4'):URL.createObjectURL(c.file))
 let r=make(v,c.raw,c.name,c.hand,c.tag,c.source,c.file,c.kind)
 for(let [n,pts] of Object.entries(c.edits))correct(r,+n,pts)
 equip(r,c.kind,false);r.idx=c.idx;r.confirmed=c.confirmed;return r
}
async function useReference(r){try{await installPair([[1,await unpack(r)]])}catch(e){err(e)}}
let lastName='',lastGroup=''
$('save').onclick=()=>{
 pause()
 const ok=clips.every(c=>c.confirmed)&&clips[0].source===''&&clips[1].source===''
 dialog('保存本组','<div id="record"><p>保存两段视频、落点、对齐帧和手动校正。记录仅留在本机当前浏览器，清理网站数据可能移除记录。</p><label>训练组名 · 相同人、机位、来球和目标请沿用同名<input id="groupName" maxlength="64" value="'+esc(lastName)+'" placeholder="例如 小林 / 侧面 / 后场底线"></label><p>'+clips.map((c,i)=>'AB'[i]+' · '+esc(c.name)+'　'+c.tag).join('<br>')+'</p><label><input id="eligible" type="checkbox" '+(ok?'':'disabled')+'> 同一人、同机位、相似来球与同一目标，允许计入个人统计</label><p class="small">'+(ok?'只统计核对过且窗口有效的到目标区球与偏短球。':'本组仅收藏。两拍均为自己导入的视频，且已确认同机位与阶段后，可开启个人统计。')+'</p><button id="storePair" class="accent">存入训练档案</button>　<span id="noteSave"></span></div>')
 $('storePair').onclick=async()=>{
 let name=$('groupName').value.trim()
 if(!name){$('noteSave').textContent='请填写组名';return}
 try{
 $('storePair').disabled=true;let r={id:Date.now(),name,eligible:ok&&$('eligible').checked,shots:clips.map(pack)}
 await database('put',r);lastName=name;lastGroup=groupKey(r,r.shots[0]);closeModal();say('已保存至本机训练档案')
 }catch(e){err(e)}
 }
}
const groupKey=(r,c)=>JSON.stringify([r.name,c.kind,c.hand,c.source?'示例':'个人'])
function summarize(rows){
 const uniq=new Map()
 for(const r of rows)if(r.eligible&&!r.c.source)uniq.set(r.c.uid,r.c)
 let all=[...uniq.values()].filter(c=>finite(c.metric)&&c.confirmed)
 let sets=tags.slice(1,3).map(t=>all.filter(c=>c.tag===t).sort((a,b)=>a.metric-b.metric))
 const ready=sets.every(s=>s.length>=5)
 function describe(s){
 const q=p=>{let t=(s.length-1)*p,j=Math.floor(t);return s[j].metric+(t-j)*(s[Math.ceil(t)].metric-s[j].metric)}
 let med=q(.5);return {med,iqr:q(.75)-q(.25),ref:s.reduce((a,b)=>Math.abs(a.metric-med)<=Math.abs(b.metric-med)?a:b)}
 }
 return {sets,ready,stats:ready?sets.map(describe):[],skipped:uniq.size-sets[0].length-sets[1].length}
}
async function archive(){
 try{
 let rows=await database('getAll'),groups=new Map()
 if(!rows.length){dialog('训练档案','<h3>把到位球留作下一次参照</h3><p>在双拍分析里标记落点，核对对齐帧，再点「保存本组」。试着把同一机位的高远球保存在同一个训练组里。</p><p>到目标区和偏短各有 5 拍可用记录后，系统会选出最接近到位组中位数的一拍。示例录像可以收藏，独立于个人统计。</p><button class="accent" id="startLog">返回双拍分析</button>');$('startLog').onclick=closeModal;return}
 rows.forEach(r=>r.shots.forEach((c,i)=>{let k=groupKey(r,c);if(!groups.has(k))groups.set(k,[]);groups.get(k).push({...r,c,i})}))
 let keys=[...groups.keys()].reverse(),k=groups.has(lastGroup)?lastGroup:keys[0],rr=groups.get(k),{sets,ready,stats,skipped}=summarize(rr),key=rr[0].c.key
 dialog('训练档案','<select id="groupPick" style="width:100%">'+keys.map((x,i)=>{let [n,t,h,d]=JSON.parse(x);return '<option value="'+i+'" '+(x===k?'selected':'')+'>'+esc(n)+' · '+modes[t][1]+' · '+(h==='R'?'右':'左')+'手 · '+d+'</option>'}).join('')+'</select>'+
 '<h3>'+names[key]+' · 个人记录</h3><table><tr><th>实际落点</th><th>有效拍数</th><th>中位数</th><th>四分位距</th></tr>'+sets.map((s,i)=>'<tr><td>'+tags[i+1]+'</td><td>'+s.length+'</td><td>'+metricText(stats[i]?.med,key)+'</td><td>'+metricText(stats[i]?.iqr,key)+'</td></tr>').join('')+'</table>'+
 (ready?'<p>已选出最接近到位组中位数的一拍。差异只代表本组观察，不能说明因果。</p><button id="useBest" class="accent">用到位代表拍作 B</button>':'<p class="small">到目标区、偏短各需 5 拍。示例和仅收藏的片段不计。按来源与截取时段去重，另有 '+skipped+' 拍未标目标结果或识别不足。</p>')+
 '<div class="records">'+rr.slice().reverse().map(({id,c,i,eligible})=>'<div><b>'+('AB'[i])+'　'+esc(c.name)+'</b>　'+c.tag+'<p class="small">'+new Date(id).toLocaleString()+'　'+(eligible?'观察值 '+metricText(c.metric,c.key):'仅收藏')+'</p><div class="quick"><button data-restore="'+id+'">恢复整组</button><button data-ref="'+id+'-'+i+'">作 B 参照</button><button data-remove="'+id+'">删除整组</button></div></div>').join('')+'</div>')
 $('groupPick').onchange=e=>{lastGroup=keys[e.target.value];archive()}
 if(ready)$('useBest').onclick=()=>useReference(stats[0].ref)
 const row=id=>rows.find(r=>r.id===+id)
 document.querySelectorAll('[data-restore]').forEach(b=>b.onclick=async()=>{try{const r=row(b.dataset.restore);let cs=await Promise.all(r.shots.map(unpack));cs.forEach(change);lastName=r.name;closeModal();bounds();jump(0)}catch(e){err(e)}})
 document.querySelectorAll('[data-ref]').forEach(b=>b.onclick=()=>{let [id,i]=b.dataset.ref.split('-');useReference(row(id).shots[i])})
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{if(!b.dataset.ask){b.textContent='确认删除 A、B 两拍？';b.dataset.ask=1;return}try{await database('delete',+b.dataset.remove);archive()}catch(e){err(e)}})
 }catch(e){err(e)}
}
$('log').onclick=archive
