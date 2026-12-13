"""Build the five desktop players and the two labs. Python 3.9+, no pip packages."""
import base64, hashlib, json, shutil, subprocess, sys, tempfile
from pathlib import Path

BASE = Path(__file__).resolve().parent
DIST = BASE / 'dist'
VERSIONS = [('Yujian','Yujian-AI.html'),('Yujian3D','Yujian-3D.html'),('YujianV3','Yujian-3.0.html'),('YujianV4','Yujian-4.0.html'),('YujianV5','Yujian-5.0.html')]

def build():
    DIST.mkdir(exist_ok=True)
    for folder, player in VERSIONS:
        with tempfile.TemporaryDirectory() as td:
            project = Path(td)/folder
            shutil.copytree(BASE/folder,project)
            assets = project/'classic' if (project/'classic').exists() else project
            if (assets/'catalog.json').exists() and not (assets/'media/rally2.mp4').exists():
                # The GitHub edition uses the first and third movement clips.
                cat = json.loads((assets/'catalog.json').read_text(encoding='utf-8-sig'))
                cat.pop('rally2',None)
                (assets/'catalog.json').write_text(json.dumps(cat,ensure_ascii=False),encoding='utf-8')
                studio=assets/'studio.js'
                source=studio.read_text(encoding='utf-8-sig')
                studio.write_text(source.replace("'rally2','rally3'","'rally1','rally3'"),encoding='utf-8')
                (assets/'tracking/rally2.json').unlink(missing_ok=True)
            subprocess.run([sys.executable,str(project/'build.py')],cwd=td,check=True)
            shutil.copyfile(Path(td)/player,DIST/player)
            print('OK', player)
    keys = ['media/u4.mp4','vendor/vision_bundle.mjs','vendor/pose.task','vendor/wasm/vision_wasm_internal.js','vendor/wasm/vision_wasm_internal.wasm','vendor/LICENSE.txt']
    lab = (BASE/'labs/PoseLab.template.html').read_bytes().decode()
    files = {k:base64.b64encode((BASE/'Yujian'/k).read_bytes()).decode() for k in keys}
    data = lab.replace('__YJ_LAB_ASSETS__',json.dumps(files)).encode()
    if hashlib.sha256(data).hexdigest()!='3bfc7ec2a913af65c24dbf84c5d1092b365bc2bdd97671a8c6e72f2c23033dec':
        print('PoseLab assets differ from the original release')
    (DIST/'Yujian-PoseLab.html').write_bytes(data)
    shutil.copyfile(BASE/'labs/Yujian-Ghost.html',DIST/'Yujian-Ghost.html')
    print('Open', DIST/'Yujian-5.0.html')

if __name__=='__main__':
    build()
