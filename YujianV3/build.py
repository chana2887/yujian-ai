"""Run with Python 3.9+ to pack a fully offline page beside this folder."""
from pathlib import Path
from base64 import b64encode
import json
root=Path(__file__).resolve().parent
def read(f):return (root/f).read_text(encoding='utf-8-sig')
files=['vendor/'+f for f in ('vision_bundle.mjs','pose.task','wasm/vision_wasm_internal.wasm','wasm/vision_wasm_internal.js','LICENSE.txt','three.module.min.js','GLTFLoader.js','BufferGeometryUtils.js','OrbitControls.js','LICENSE')]+['athlete.glb','skin.bin']
files.extend('media/'+f.name for f in sorted((root/'media').glob('*.mp4')))
assets={f:b64encode((root/f).read_bytes()).decode() for f in files}
s=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+read('lab.css')+read('studio.css')+'</style>')
s=s.replace('<script src="engine.js"></script>','<script>window.ASSETS='+json.dumps(assets)+';</script><script>'+read('engine.js')+'</script>')
s=s.replace('<button class="sel" id="work">动作复盘','<button class="sel" id="room">三维示范</button><button id="work">双拍分析').replace('<main class="wrap">',read('lab.html')+'<main class="wrap" id="two" hidden>')
for f in ('main.js','samples.js','coach.js'):
 code=read(f)
 if f=='samples.js':
  code+=';window.POSTERS='+read('posters.json')+';window.CATALOG='+read('catalog.json')+';Object.assign(window.SAMPLES,window.CATALOG);'
  for p in sorted((root/'tracking').glob('*.json')):code+=';window.SAMPLES["'+p.stem+'"].raw='+read(p)+';'
 s=s.replace('<script src="'+f+'"></script>','<script>'+code+'</script>')
s=s.replace('<script src="studio.js"></script>','<script>'+read('studio.js')+'</script>')
s=s.replace('</body>','<script>window.tracks3='+read('tracks.json')+';'+read('replay.js')+'</script></body>')
(root.parent/'Yujian-3.0.html').write_text(s,encoding='utf8')
