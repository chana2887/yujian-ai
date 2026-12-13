// 羽见 AI · Pose estimation and strictly 2D measurements. No network requests.
const $=id=>document.getElementById(id),clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),finite=Number.isFinite
const assets=window.ASSETS||{}, urls={}
function bytes(path){const s=atob(assets[path]),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return a}
function pathOf(p,mime='text/javascript'){return assets[p]?(urls[p]??=URL.createObjectURL(new Blob([bytes(p)],{type:mime}))):'./'+p}
const median=a=>{a=a.filter(finite).sort((a,b)=>a-b);const k=a.length>>1;return !a.length?null:a.length%2?a[k]:(a[k-1]+a[k])/2}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
function angle(a,b,c){let d=dist(a,b)*dist(b,c);return d>1?Math.acos(clamp(((a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y))/d,-1,1))*180/Math.PI:null}
function visible(q){return !!q && q.v>=.6&&q.x>=0&&q.x<=1&&q.y>=0&&q.y<=1}
function measure(raw,hand='R'){
 const {frames,w,h}=raw,side=hand==='R'?1:0, arm=[11+side,13+side,15+side]
 const xy=p=>({x:p.x*w,y:p.y*h})
 const base=median(frames.map(({p})=>[11,12,23,24].every(i=>visible(p[i]))?dist(mid(xy(p[11]),xy(p[12])),mid(xy(p[23]),xy(p[24]))):null))
 const s=frames.map(({p,t})=>{
 let ang=null,height=null
 if(arm.every(i=>visible(p[i]))&&base>h*.055){
 const [a,b,c]=arm.map(i=>xy(p[i]))
 if(Math.min(dist(a,b),dist(b,c))>.1*base){ang=angle(a,b,c);height=(a.y-c.y)/base}
 }
 return {p,t,ang,height}
 })
 const usable=s.filter(k=>finite(k.height)).length,rate=usable/s.length
 let best=-Infinity,idx=-1
 s.forEach((k,i)=>{if(!finite(k.height))return
 let near=s.slice(Math.max(i-1,0),i+2).map(v=>v.height).filter(finite)
 if(near.length<2)return
 let val=.65*median(near)+.35*k.height
 if(val>best){best=val;idx=i}})
 const ok=rate>=.55&&idx>=0&&usable>=5
 return {s,ok,arm,idx:ok?idx:Math.floor(s.length/2),auto:ok?idx:-1,rate,usable,base,hand,raw}
}
let modelModule
async function initModel(){
 const {PoseLandmarker}=await (modelModule??=import(pathOf('vendor/vision_bundle.mjs')))
 const prefix='vendor/wasm/vision_wasm_internal'
 const files={wasmLoaderPath:pathOf(prefix+'.js'),wasmBinaryPath:pathOf(prefix+'.wasm','application/wasm')}
 const baseOptions=assets['vendor/pose.task']?{modelAssetBuffer:bytes('vendor/pose.task')}:{modelAssetPath:'./vendor/pose.task'}
 return PoseLandmarker.createFromOptions(files,{baseOptions,runningMode:'IMAGE',numPoses:1,minPoseDetectionConfidence:.45,minTrackingConfidence:.5,minPosePresenceConfidence:.5})
}
function metadata(url){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto'
 return new Promise((res,rej)=>{v.onloadeddata=()=>res(v);v.onerror=()=>rej(Error('无法解码视频，请改用 H.264 MP4 或 WebM'));v.src=url})
}
function seek(v,t){t=clamp(t,0,Math.max(v.duration-.01,0))
 return new Promise((res,rej)=>{if(Math.abs(v.currentTime-t)<.00001&&v.readyState>=2&&!v.seeking)return res()
 const stop=setTimeout(()=>{v.onseeked=null;rej(Error('定位视频超时，请先剪成短片'))},5000)
 v.onseeked=()=>{clearTimeout(stop);v.onseeked=null;res()};v.currentTime=t})
}
async function infer(v,start,end,notify=()=>{},fps=25){
 const model=await initModel()
 try{
 const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{alpha:false}),ratio=Math.min(1,960/Math.max(v.videoWidth,v.videoHeight))
 const w=cv.width=Math.round(v.videoWidth*ratio),h=cv.height=Math.round(v.videoHeight*ratio),frames=[]
 for(let i=0;i<Math.round((end-start)*fps);i++){
 const t=start+i/fps;await seek(v,t);ctx.drawImage(v,0,0,w,h)
 const result=model.detect(cv)
 const p=(result.landmarks[0]||[]).map(({x,y,visibility},j)=>j>=0&&j<=32?{x:+x.toFixed(5),y:+y.toFixed(5),v:+visibility.toFixed(3)}:null)
 const world=(result.worldLandmarks[0]||[]).map(q=>[+q.x.toFixed(5),+q.y.toFixed(5),+q.z.toFixed(5)]);frames.push({t:+t.toFixed(4),p,world});if(i%3===0){notify((i+1)/((end-start)*fps));await new Promise(r=>setTimeout(r,0))}
 }
 notify(1);return {frames,w,h,fps}
 }finally{model.close()}
}



