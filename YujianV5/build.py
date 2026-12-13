"""Run with Python 3.9+ to pack a fully offline page beside this folder."""
from pathlib import Path
from base64 import b64encode
import json
base=Path(__file__).resolve().parent
root=base/'classic'
def read(f):return (root/f).read_text(encoding='utf-8-sig')
files=['vendor/'+f for f in ('vision_bundle.mjs','pose.task','wasm/vision_wasm_internal.wasm','wasm/vision_wasm_internal.js','LICENSE.txt','three.module.min.js','GLTFLoader.js','BufferGeometryUtils.js','OrbitControls.js','LICENSE')]+['athlete.glb','skin.bin']
files.extend('media/'+f.name for f in sorted((root/'media').glob('*.mp4')))
assets={f:b64encode((root/f).read_bytes()).decode() for f in files}
s=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+read('lab.css')+read('studio.css')+'</style>')
s=s.replace('<script src="engine.js"></script>','<script>window.ASSETS=parent.ASSETS;</script><script>'+read('engine.js')+'</script>')
s=s.replace('<button class="sel" id="work">动作复盘','<button class="sel" id="room">三维示范</button><button id="work">双拍分析').replace('<main class="wrap">',read('lab.html')+'<main class="wrap" id="two" hidden>')
for f in ('main.js','samples.js','coach.js'):
 code=read(f)
 if f=='samples.js':
  code+=';window.POSTERS='+read('posters.json')+';window.CATALOG='+read('catalog.json')+';Object.assign(window.SAMPLES,window.CATALOG);'
  for p in sorted((root/'tracking').glob('*.json')):code+=';window.SAMPLES["'+p.stem+'"].raw='+read(p)+';'
 s=s.replace('<script src="'+f+'"></script>','<script>'+code+'</script>')
s=s.replace('<script src="studio.js"></script>','<script>'+read('studio.js')+'</script>')
s=s.replace('</body>','<script>window.tracks3='+read('tracks.json')+';'+read('replay.js')+'</script></body>')

classic=json.dumps(s,ensure_ascii=False).replace('</','<\\/')
source=lambda name:(base/name).read_text(encoding='utf-8-sig')
v=root
engine=(v/'engine.js').read_text(encoding='utf-8-sig').replace('fps=25){','fps=25,roi=[0,0,1,1]){').replace('Math.max(v.videoWidth,v.videoHeight)','Math.max(v.videoWidth*roi[2],v.videoHeight*roi[3])').replace('v.videoWidth*ratio','v.videoWidth*roi[2]*ratio').replace('v.videoHeight*ratio','v.videoHeight*roi[3]*ratio').replace('ctx.drawImage(v,0,0,w,h)','ctx.drawImage(v,v.videoWidth*roi[0],v.videoHeight*roi[1],v.videoWidth*roi[2],v.videoHeight*roi[3],0,0,w,h)')
engine=engine.replace("runningMode:'IMAGE'","runningMode:'VIDEO'").replace('model.detect(cv)','model.detectForVideo(cv,40*i)')
data={n:json.loads(read('tracking/'+n+'.json')) for n in ['u4','u0','u6','u2','s0']}
for f in (base/'video').glob('*.json'):data[f.stem]=json.loads(f.read_text(encoding='utf-8-sig'))
page=source('index.html')
for key,value in [('ENGINE',engine),('SOLVE','const PRIOR='+json.dumps(json.loads(read('tracks.json'))['u2'],separators=(',',':'))+',OBS='+source('observations.json')+';\n'+source('reconstruct.js')+'\n'+source('anchors.js')+'\n'+source('retarget.js')),('SCENE',source('court.js')),('MAIN',source('main.js')),('CSS',source('studio.css')),('DATA',json.dumps(data,separators=(',',':'))),('ASSETS',json.dumps(assets)),('CLASSIC',classic)]:
 page=page.replace('__'+key+'__',value)
assert len(classic)<12_000_000
(base.parent/'Yujian-5.0.html').write_text(page,encoding='utf8')
print('ready',len(page))
