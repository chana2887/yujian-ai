"""Extract lateral motion from anonymised MultiSense side clips. Needs numpy, Pillow and ffmpeg."""
import json,sys,subprocess
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parent
out={}
for n in range(7):
 key='u'+str(n)
 data=subprocess.check_output([sys.argv[1] if len(sys.argv)>1 else 'ffmpeg','-v','error','-i',str(root/'classic/media'/f'{key}.mp4'),'-pix_fmt','rgb24','-f','rawvideo','-'])
 a=np.frombuffer(data,'uint8').reshape((-1,514,640,3))
 assert len(a)==60
 vals=[]
 for im in a:
  # Anonymization mask is a spatial proxy only. No identification or face reconstruction.
  y,x=np.where(im[230:302,240:455].max(axis=2)<19)
  xx=np.median(x)+240; yy=np.median(y)+230
  y,x=np.where(im[375:420,230:460].max(axis=2)<65)
  vals.append([xx,yy,np.median(x)+230])
 v=np.array(vals)
 for c in v.T:
  good=np.where(np.isfinite(c))[0];c[:]=np.interp(np.arange(len(c)),good,c[good])
 v=np.stack([np.median(v[max(0,i-1):i+2],axis=0) for i in range(len(v))])
 v=np.stack([np.convolve(np.pad(c,2,mode='edge'),np.array([1,4,6,4,1])/16,'valid') for c in v.T],axis=1).round(1)
 out[key]=v.tolist();print(key,v[::5].astype(int).tolist())
(root/'observations.json').write_text(json.dumps(out,separators=(',',':')))

