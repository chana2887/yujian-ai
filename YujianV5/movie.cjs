const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']})
try {let p=await b.newPage({viewport:{width:1366,height:768}})
p.on('pageerror',e=>{console.log(e.message);process.exitCode=1});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
p.setDefaultTimeout(14000)
const shot=async name=>{await p.waitForTimeout(320);await p.screenshot({path:path.join(__dirname,name+'.jpg'),quality:90,fullPage:true})}
await p.goto(pathToFileURL(path.resolve('Yujian-5.0.html')).href)

await p.waitForFunction(()=>typeof tracks!=='undefined'&&tracks.length&&idx===28&&!waiting)
await p.waitForTimeout(320)


const fs=require('fs'),d=path.resolve(process.env.MOVIE_DIR||'frames5')
fs.mkdirSync(d,{recursive:true})
await p.addStyleTag({content:'#space{width:750px!important;height:608px!important} .grid{grid-template-columns:790px 390px!important}'})
await p.waitForTimeout(300)
await p.evaluate(()=>{
 resize();window.film=document.createElement('canvas');film.width=1440;film.height=810
 window.capture=(i,x)=>{
  let c=film.getContext('2d'),fg='#f2f8fa',sub='#a4b8c6',accent='#c0fa73',mint='#70dfed'
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function label(v,x,y,size,col=fg,weight=500){c.font=weight+' '+size+'px "Microsoft YaHei",Arial,sans-serif';c.fillStyle=col;c.fillText(v,x,y)}
  rect(0,0,1440,810,'#0c1319')
  label('///  羽见 AI',32,48,28,accent,800);label('05   /   挥拍复盘',210,48,22,fg,700)
  label(['01     延迟出手','02     跨步还原','03     后脚跟进','04     侧身引拍'][i],630,48,23,fg,700)
  label('原片 25 fps    /    0.5× 慢放',1107,48,18,sub)
  c.drawImage(document.querySelector('#space canvas'),32,76,750,608)
  c.drawImage(vid,106,70,438,444,808,76,600,608)
  rect(48,92,207,39,'#091921e0');label('3D   /   '+(view==='native'?'同向视角':'斜侧视角'),64,119,19,accent,700)
  rect(822,92,153,39,'#091921e0');label('实拍    F'+String(idx+1).padStart(2,'0')+' / 60',832,119,18,mint,700)
  rect(32,704,1376,4,'#293b47');rect(32,704,1376*x/59,4,accent)
  let j=tracks[0].findIndex(f=>f.phase===35)
  rect(32+1376*j/59,698,3,16,fg)
  label(stageName(tracks[0][idx].phase),32,752,24,accent,700)
  label('双腕与步法经人工核帧    /    V2 动作约束拟合    /    深度及拍面为估计',211,751,19,fg)
  label((idx*.04).toFixed(2)+' s',1320,751,20,mint,700)
  label('实拍来源   MultiSenseBadminton   ·   S. Kim & M. Seong   ·   CC0     /     白色标记为手腕过顶参考帧',32,789,16,sub)
  return film.toDataURL('image/jpeg',.94).split(',')[1]
 }
})
let n=0
for(let [i,key] of ['u4','u0','u6','u2'].entries()){
 await p.evaluate(async ([key,i])=>{await demo(key);camera(i%2?'angle':'native');$('lag').value='0';$('trace').checked=true},[key,i])
 for(let j=0;j<=118;j++){
  let data=await p.evaluate(async ([j,i])=>{
   let k=Math.floor(j/2)
   if(idx!==k)await set(k);else renderRig(j/2)
   return capture(i,j/2)
  },[j,i])
  for(let r=0;r<(j===118?9:1);r++)fs.writeFileSync(path.join(d,String(n++).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'))
 }
 console.log(key,n)
}
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1})
