import re,json,hashlib,zipfile
from pathlib import Path
import os,subprocess,sys
base=Path(__file__).resolve().parent
for tool in ['join_video.py','build_all.py']:
 subprocess.run([sys.executable,str(base/tool)],cwd=base,check=True)
d=base/'dist'
os.chdir(d)
names=['Yujian-AI.html','Yujian-3D.html','Yujian-3.0.html','Yujian-4.0.html','Yujian-5.0.html','Yujian-Ghost.html','Yujian-PoseLab.html']
chunks=[];idx={};versions=[]
for path in names:
 data=Path(path).read_bytes().decode('utf-8')
 parts=[];prev=0
 for m in re.finditer('[A-Za-z0-9+/]{1,}={0,2}',data):
  if len(m[0])<10000:continue
  parts.append(data[prev:m.start()])
  prev=m.end()
  if m[0] not in idx:idx[m[0]]=len(chunks);chunks.append(m[0])
  parts.append(idx[m[0]])
 parts.append(data[prev:])
 assert ''.join(chunks[p] if type(p)==int else p for p in parts)==data
 versions.append(parts)
html="""<!DOCTYPE html><html lang=zh-CN><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>羽见 AI · 完整版本库</title>
<style>*{box-sizing:border-box}body{background:#0c151a;color:#edf5f8;font:16px/1.7 system-ui,'Microsoft YaHei';margin:0}main{max-width:1000px;margin:5vh auto;padding:24px}h1{font-size:38px;margin:12px 0}i,small{color:#bbfc77}small{letter-spacing:3px}section{padding:18px 22px;border-top:1px solid #2d424b;display:flex;align-items:center;flex-wrap:wrap;gap:14px}section:first-child{background:#1a3432;border-radius:12px}section div{flex:1;min-width:235px}p{color:#9eb4bd;font-size:14px;margin:4px 0 14px}section p{margin:2px 0}button{background:#263841;border:0;border-radius:8px;color:white;padding:11px 17px;font:inherit;font-size:14px;cursor:pointer}button.open{background:#bbfc77;color:#101d1a;font-weight:700}button:hover{outline:1px solid #bbfc77}button:disabled{color:#bdc}footer{margin:16px 0;color:#9cb6c1;font-size:14px}a{color:#8adce9}</style>
<main><small>///　YUJIAN　 /　 ARCHIVE</small><h1>羽见 <i>AI</i>　版本库</h1><p>推荐从 V5 开始。点「打开」在新标签页运行，或下载独立网页离线使用。建议使用桌面版 Chrome 或 Edge。</p><article></article><footer>V5 样例使用人工核帧与动作约束拟合。遮挡区域、深度和拍面仍需对照原片。<br>实拍与模型许可见压缩包内 Credits。　<a href="https://github.com/chana2887/yujian-ai">在 GitHub 查看源码</a></footer></main>
<script>
const labels=[['V1　二维分析','从实拍提取姿态，对照两次动作。'],['V2　三维示范','观察持拍臂、躯干与示意球路。'],['V3　训练工作区','动作档案、多球类示例与残影。'],['V4　单目重建实验','早期自动映射，可能有朝向与持拍手误差。'],['V5　挥拍复盘','实拍同步、定格环绕、三帧校准与 Blender 导出。'],['实验版　Ghost','残影效果测试。'],['实验版　PoseLab','关键点识别与遮挡测试。']]
const names=__N__,parts=__P__,blocks=__B__
function file(i){return new Blob(parts[i].map(t=>typeof t==='number'?blocks[t]:t),{type:'text/html;charset=utf-8'})}
function action(i,download){let a=document.createElement('a');a.href=URL.createObjectURL(file(i));a.rel='noopener';if(download)a.download=names[i];else a.target='_blank';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),90000)}
for(const i of [4,3,2,1,0,5,6]){let el=document.createElement('section');el.innerHTML='<div><b>'+labels[i][0]+'</b><p>'+labels[i][1]+'</p></div><button class="open" onclick="action('+i+',false)">打开 ↗</button><button onclick="action('+i+',true)">下载独立网页</button>';document.querySelector('article').append(el)}
</script></html>"""
js=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
html=html.replace('__N__',js(names)).replace('__P__',js(versions)).replace('__B__',js(chunks))
(d/'Yujian-Archive.html').write_bytes(html.encode())
out=Path('Yujian-Collection.zip')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
 z.write(d/'Yujian-Archive.html','Yujian-Archive.html')
 for f in ['Yujian-Promo.mp4','Yujian-Promo.zh-CN.srt']:z.write(base/f,f)
 for f in ['credits.csv','vendor/LICENSE.txt','vendor/LICENSE']:
  z.write(base/'YujianV3'/f,'Credits/'+f)
 for i,f in enumerate(['Yujian3D/Yujian-Court.blend','YujianV3/Yujian-Athlete-3.blend','YujianV4/Yujian-4.0.blend','YujianV5/Yujian-5.0.blend'],2):
  z.write(base/f,'V'+str(i)+'/'+Path(f).name)
 z.write(base/'README.md','README.md')
 z.writestr('README.txt',"""羽见 AI | V1–V5 版本合集
解压后打开 Yujian-Archive.html，选择版本，点击打开或下载原版网页。
宣传片 Yujian-Promo.mp4 已内嵌中文字幕。另附 SRT 与四代 Blender 工程。
V1 至 V4 是历史存档。V5 的动作示例经人工核帧，不能据此判断真实球速或触球时刻。
训练片段来自 MultiSenseBadminton，S. Kim 与 M. Seong，CC0。示例为节选、转码和动作叠加。其他样片与模型署名见 Credits。
历代演示与源码请见 https://github.com/chana2887/yujian-ai
""".encode('utf-8-sig'))
with zipfile.ZipFile(out) as z:assert z.testzip() is None
print(out.stat().st_size,len(html))
