const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{let b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']})
try {let p=await b.newPage({viewport:{width:1366,height:768}})
p.on('pageerror',e=>{console.log(e.message);process.exitCode=1});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
p.setDefaultTimeout(60000)
const shot=async name=>{await p.waitForTimeout(320);await p.screenshot({path:path.join(__dirname,name+'.jpg'),quality:90,fullPage:true})}
await p.goto(pathToFileURL(path.resolve('Yujian-4.0.html')).href)

await p.waitForFunction(()=>typeof tracks!=='undefined'&&tracks.length&&idx===28&&!waiting)
await p.waitForTimeout(320)

const assert=require('assert'),fs=require('fs')
await p.screenshot({path:path.join(process.env.TEMP||__dirname,'yujian40-check.jpg'),quality:90})
const data=await p.evaluate(()=>exportData());assert.deepStrictEqual(JSON.parse(JSON.stringify(data)),JSON.parse(fs.readFileSync(path.resolve('YujianV4/Yujian-motion-A.json'),'utf8')))
console.log('Export matches Blender input')
console.log(await p.evaluate(async()=>{
 let out=[];for(let name of Object.keys(DATA)){
 $('select').value=name;await demo(name);let fs=tracks[0]
 let err=0
 for(let f of fs)if(f.pose){for(let [k,l] of [[11,.303],[12,.303],[13,.266],[14,.266],[23,.422],[24,.422],[25,.413],[26,.413]])err=Math.max(err,Math.abs(f.pts[k].distanceTo(f.pts[k+2])-l))
 if(!Object.values(f.pose).every(([p,q])=>[...p.toArray(),...q.toArray()].every(Number.isFinite)))throw Error('invalid pose')}
 if(err>1e-5)throw Error('invalid dimensions')
 out.push([name,fs.filter(f=>f.pose&&!f.fill).length,fs.filter(f=>f.fill).length,fs.filter(f=>f.count===12).length])
 }
 let H=homography([[.32,.12],[.68,.12],[.9,.9],[.1,.9]])
 if(Math.abs(H(.32,.12)[0]+3.05)>1e-5||Math.abs(H(.9,.9)[1]-6.7)>1e-5)throw Error('projection')
 return out}))
await p.click('#classic');await p.frameLocator('#classicFrame').locator('#work').click();await p.click('#backHome')
await p.click('#upload');await p.setInputFiles('#file',path.resolve('YujianV4/classic/media/u4.mp4'))
await p.waitForSelector('#crop');await p.fill('#duration','1.2');await p.click('#extract');await p.waitForFunction(()=>!$('load').open,null,{timeout:90000})
console.log('Imported',await p.evaluate(()=>[raw.frames.length,tracks[0].filter(f=>f.pose).length]))
await p.click('#play');await p.waitForTimeout(550);await p.evaluate(()=>stop());assert(await p.evaluate(()=>idx>0))
await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.body.scrollWidth===390))
console.log('Playback and layout OK')
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1})
