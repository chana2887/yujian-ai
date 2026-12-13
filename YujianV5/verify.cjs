const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']})
try {let p=await b.newPage({viewport:{width:1366,height:768}})
p.on('pageerror',e=>{console.log(e.message);process.exitCode=1});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
p.setDefaultTimeout(60000)
const shot=async name=>{await p.waitForTimeout(320);await p.screenshot({path:path.join(__dirname,name+'.jpg'),quality:90,fullPage:true})}
await p.goto(pathToFileURL(path.resolve('Yujian-5.0.html')).href)

await p.waitForFunction(()=>typeof tracks!=='undefined'&&tracks.length&&idx===28&&!waiting)
await p.waitForTimeout(320)

const assert=require('assert'),fs=require('fs')
await p.screenshot({path:path.join(process.env.TEMP||__dirname,'yujian50-check.jpg'),quality:90})
const data=await p.evaluate(()=>exportData());if(process.env.EXPORT5==='yes')fs.writeFileSync(path.resolve('YujianV5/Yujian-motion-A.json'),JSON.stringify(data));else assert.deepStrictEqual(JSON.parse(JSON.stringify(data)),JSON.parse(fs.readFileSync(path.resolve('YujianV5/Yujian-motion-A.json'),'utf8')))
console.log('Export matches Blender input')
console.log(await p.evaluate(async()=>{
 let out=[];for(let name of Object.keys(DATA)){
 $('select').value=name;await demo(name);let fs=tracks[0]
 let err=0
 for(let f of fs)if(f.pose){for(let [k,l] of [[11,.303],[12,.303],[13,.266],[14,.266],[23,.422],[24,.422],[25,.413],[26,.413]])err=Math.max(err,Math.abs(f.pts[k].distanceTo(f.pts[k+2])-l))
 if(!Object.values(f.pose).every(([p,q])=>[...p.toArray(),...q.toArray()].every(Number.isFinite)))throw Error('invalid pose')}
 if(err>1e-5)throw Error('invalid dimensions')
 if(guides[name]){
  if(guides[name].phase.at(-1)[1]>=35){
   const r=orient(DATA[name],'auto'),captured=transport(reconstruct(r,allBox,null,0,'R',true,false))
   let t=guides[name].phase.find(p=>p[1]===35)[0]
   if(!captured[t].pose||V(0,0,-1).applyQuaternion(captured[t].pose.Head[1]).x<.45)throw Error('automatic heading '+name)
  }
  let h=fs.findIndex(f=>f.phase===35),ys=fs.map(f=>f.pts[16].y),peak=ys.indexOf(Math.max(...ys))
  if(h>=0&&Math.abs(h-peak)>1)throw Error('peak timing')
  let mx=0,turn=0,at
  fs.forEach((f,i)=>{
   if(V(0,0,-1).applyQuaternion(f.pose.Head[1]).z>-.6)throw Error('head reversed')
   if(i>0){for(let k of ids){let d=f.pts[k].distanceTo(fs[i-1].pts[k]);if(d>mx){mx=d;at=[i,k]}}
   turn=Math.max(turn,fs[i-1].pose.Head[1].angleTo(f.pose.Head[1]))}
   if(Math.abs(f.pose.Racket[0].distanceTo(f.pts[16])-.058)>1e-5)throw Error('detached')
  })
  out.push([name,h,peak,+turn.toFixed(3),+mx.toFixed(3),at])
  if(name==='u4'){
   await set(31);let [x,y]=guideAt(31);editWrist(x-.015,y);if(historyGrip.length!==1)throw Error('wrist edit')
   Array.from($('events').children).find(n=>n.textContent==='撤销标腕').click();if(historyGrip.length)throw Error('undo')
  }
 }
 else out.push([name,fs.filter(f=>f.pose&&!f.fill).length,fs.filter(f=>f.fill).length,fs.filter(f=>f.count===12).length])
 }
 let H=homography([[.32,.12],[.68,.12],[.9,.9],[.1,.9]])
 if(Math.abs(H(.32,.12)[0]+3.05)>1e-5||Math.abs(H(.9,.9)[1]-6.7)>1e-5)throw Error('projection')
 return out}))
await p.click('#classic');await p.frameLocator('#classicFrame').locator('#work').click();await p.click('#backHome')
await p.click('#upload');await p.setInputFiles('#file',path.resolve('YujianV5/classic/media/u4.mp4'))
await p.waitForSelector('#crop');await p.uncheck('#reuse');await p.fill('#duration','2.4');await p.click('#extract');await p.waitForFunction(()=>!$('load').open,null,{timeout:90000})
console.log('Imported',await p.evaluate(()=>[raw.frames.length,tracks[0].filter(f=>f.pose).length]))
if(await p.evaluate(()=>!!activeGuide()||V(0,0,-1).applyQuaternion(tracks[0][35].pose.Head[1]).x<.4))throw Error('automatic heading')
if(await p.evaluate(()=>tracks[0].filter(f=>!!f.pose).length)<55)throw Error('unexpected suppression')
console.log('Calibration',await p.evaluate(async()=>{
 let buttons=()=>$('events').querySelectorAll('button')
 for(let [j,k] of [29,41,51].entries()){await set(k);buttons()[j].click()}
 buttons()[3].click();if(!customFit)throw Error('fit failed')
 let x=exportData();if(!x.frames.every(f=>f.pose&&Object.values(f.pose).every(([p,q])=>[...p,...q].every(Number.isFinite))))throw Error('invalid custom')
 await set(0);return [x.method,x.frames.length]
}))
await p.click('#play');await p.waitForTimeout(550);await p.evaluate(()=>stop());assert(await p.evaluate(()=>idx>0))
await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.body.scrollWidth===390))
console.log('Playback and layout OK')
await p.setViewportSize({width:1366,height:768})
await p.click('#upload');await p.setInputFiles('#file',path.resolve('YujianV5/classic/media/u6.mp4'))
await p.waitForSelector('#crop');await p.click('#extract');await p.waitForFunction(()=>!$('load').open)
assert(await p.evaluate(()=>idNow==='u6'&&exportData().method==='reviewed-side-fit'))
console.log('Matched complete file OK')
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1})
