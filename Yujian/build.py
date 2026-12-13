"""Build a self-contained, offline version. Python 3.9+ and no third-party packages."""
from pathlib import Path
from base64 import b64encode
import json
root=Path(__file__).resolve().parent
def read(f):return (root/f).read_text(encoding='utf-8-sig')
files=['vendor/vision_bundle.mjs','vendor/pose.task','vendor/wasm/vision_wasm_internal.wasm','vendor/wasm/vision_wasm_internal.js','vendor/LICENSE.txt']
files.extend('media/'+f.name for f in sorted((root/'media').glob('*.mp4')))
assets={f:b64encode((root/f).read_bytes()).decode() for f in files}
s=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
s=s.replace('<script src="engine.js"></script>','<script>window.ASSETS='+json.dumps(assets)+';</script><script>'+read('engine.js')+'</script>')
for f in ('main.js','samples.js'):s=s.replace('<script src="'+f+'"></script>','<script>'+read(f)+'</script>')
(root.parent/'Yujian-AI.html').write_text(s,encoding='utf8')
