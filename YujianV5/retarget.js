// Constrained retargeting. In the reference camera, image right is world -Z.
const axisQ=(a,r)=>new T.Quaternion().setFromAxisAngle(a,r)
function priorAt(t){
 const data=PRIOR,lo=Math.floor(t),a=data[lo],b=data[Math.min(59,lo+1)]
 const q=v=>new T.Quaternion(v[1],v[3],-v[2],v[0]).normalize()
 const rot=k=>q(a[k][1]).slerp(q(b[k][1]),t-lo)
 return {rot,dir:k=>V(0,1,0).applyQuaternion(rot(k)),h:a.Torso[0][2]+(b.Torso[0][2]-a.Torso[0][2])*(t-lo)}
}
function fitArm(a,U,F,target){
 // Damped screen-space least squares. Arm lengths are invariant; the prior supplies depth.
 let u=U.clone(),v=F.clone()
 if(target){
 for(let iter=0;iter<22;iter++){
  let e=target.clone().sub(a).addScaledVector(u,-.303).addScaledVector(v,-.266);e.x=0
  u.addScaledVector(e,1.32).lerp(U,.036).normalize()
  v.addScaledVector(e,1.16).lerp(F,.029).normalize()
 }}
 return [u,v]
}
function legIK(a,c,pole){
 let axis=c.clone().sub(a),d=clamp(axis.length(),.15,.8348);axis.normalize()
 let t=(d*d+.422**2-.413**2)/(2*d)
 pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 return a.clone().addScaledVector(axis,t).addScaledVector(pole,Math.sqrt(Math.max(0,.422**2-t*t)))
}
function fitClip(r,g,obs,hand){
 const Y=V(0,1,0),X=V(1,0,0),forward=V(0,0,-1),scale=149,rootX=obs[0][2],sgn=hand==='R'?1:-1
 const z=x=>4-(x-rootX)/scale,refl=v=>{v.x*=sgn;return v},reflect=q=>new T.Quaternion(q.x,sgn*q.y,sgn*q.z,q.w)
 let seq=r.frames.map((fr,i)=>{
  let t=spline(g.phase,i)[0],ref=priorAt(t),[cx,cy,belt]=obs[i],ankle=spline(g.feet,i),wr=spline(g.arms,i)
  let head=reflect(ref.rot('Head')),body=reflect(ref.rot('Torso'))
  let pos=V(sgn*(.012-.065*clamp((t-27)/15,0,1)),ref.h,z(belt))
  let neck=V(0,.57,-.006).applyQuaternion(body)
  let actual=-(neck.z+V(0,.104,0).applyQuaternion(head).z)
  let adjust=clamp(((cx-belt)/scale-actual)/.57,-.39,.39)
  body.premultiply(axisQ(X,-adjust*.88))
  let hip=axisQ(Y,new T.Euler().setFromQuaternion(body,'YXZ').y*.58)
  let limbs=[]
  for(let side of [1,-1]){
   let dom=side===1,tag=side*sgn===1?'R':'L',src=dom?'R':'L',a=V(side*sgn*.196,.446,0).applyQuaternion(body),j=dom?0:1
   let target=wr.length?V(0,(504-wr[2*j+1])/scale-pos.y,z(wr[2*j])-pos.z):null
   let u=refl(ref.dir('Upper'+src)),v=refl(ref.dir('Fore'+src))
   if(!dom&&target){v.lerp(V(-sgn*.1,-.87,-.32),.88*clamp((.23-target.y)/.17,0,1)*clamp((18-t)/5,0,1)).normalize()}
   let pair=fitArm(a,u,v,target)
   let leg=V(side*sgn*.093,-.035,0).applyQuaternion(hip),foot=V(side*sgn*.147,.085+ankle[j+2],z(ankle[j]))
   let hor=Math.hypot(pos.x+leg.x-foot.x,pos.z+leg.z-foot.z)
   pos.y=Math.min(pos.y,foot.y-leg.y+Math.sqrt(Math.max(.44,.832**2-hor**2)))
   let rise=clamp(ankle[j+2]/.06,0,1)
   let pole=V(sgn*(dom?.73-.58*rise:.18),0,-1).normalize()
   let shoe=axisQ(Y,sgn*(dom?-.85+.70*rise:-.11)).multiply(axisQ(X,-.36*rise))
   limbs.push({a,tag,dom,pair,leg,foot,pole,shoe})
  }
  return {time:fr.t,mask:fr.p.map(visible),count:quality(fr),ok:true,fill:false,pose:{},pts:[],angle:null,phase:t,pos,body,head,limbs,shaft:reflect(ref.rot('Racket')),guided:true}
 })
 // Symmetric filtering preserves timing around fast movements. Smooth the direction before FK.
 for(let i=0;i<seq.length;i++){
  let f=seq[i],{pos,pose,body,head,pts}=f
  const vec=(get,w)=>get(seq[Math.max(0,i-1)]).clone().multiplyScalar(w).addScaledVector(get(f),1-2*w).addScaledVector(get(seq[Math.min(seq.length-1,i+1)]),w)
  let p=vec(s=>s.pos,.23)
  const put=(n,v,q)=>pose[n]=[v,q],rot=d=>new T.Quaternion().setFromUnitVectors(Y,d.clone().normalize())
  put('Torso',p,body);put('Head',V(0,.57,-.006).applyQuaternion(body).add(p),head)
  f.limbs.forEach(({tag,a,leg,foot,pole,shoe,dom},j)=>{
   let k=tag==='R'?12:11,l=k+12
   let [u,v]=[0,1].map(n=>vec(s=>s.limbs[j].pair[n],.21).normalize())
   let A=pts[k]=a.clone().add(p),B=pts[k+2]=A.clone().addScaledVector(u,.303),C=pts[k+4]=B.clone().addScaledVector(v,.266)
   put('Upper'+tag,A,rot(u));put('Fore'+tag,B,rot(v));put('Hand'+tag,C,rot(v))
   let hip=pts[l]=leg.clone().add(p),knee=pts[l+2]=legIK(hip,foot,pole)
   pts[l+4]=knee.clone().addScaledVector(foot.clone().sub(knee).normalize(),.413)
   put('Thigh'+tag,hip,rot(knee.clone().sub(hip)));put('Shin'+tag,knee,rot(pts[l+4].clone().sub(knee)));put('Shoe'+tag,pts[l+4],shoe)
   if(dom){
    put('Racket',C.clone().addScaledVector(v,.058),f.shaft)
    f.angle=180-u.angleTo(v)*180/Math.PI
   }
  })
 }
 return seq
}
// Carry cross-section roll forward instead of resetting it around the down-axis singularity.
function transport(seq){
 // Avoid flashes of an isolated detection in far shots.
 for(let i=0;i<seq.length;){
  if(!seq[i].pose||seq[i].guided){i++;continue}
  let j=i;while(j<seq.length&&seq[j].pose)j++
  if(j-i<Math.min(10,seq.length)||seq.slice(i,j).filter(f=>!f.fill).length<Math.min(8,seq.length)){
    for(let k=i;k<j;k++){seq[k].pose=null;seq[k].angle=null;seq[k].ok=false;seq[k].fill=false}
  }
  i=j
 }
 let last={}
 for(let f of seq){
  if(!f.pose){last={};continue}
  for(let tag of ['L','R'])for(let name of ['Upper','Fore','Hand','Thigh','Shin']){
   let key=name+tag,q=f.pose[key][1],Y=V(0,1,0),u=Y.clone().applyQuaternion(q),prev=last[key]
   if(prev)q.copy(new T.Quaternion().setFromUnitVectors(prev.u,u).multiply(prev.q)).normalize()
   last[key]={q,u}
  }
 }
 return seq
}
function between(seq,t){
 if(!seq||t<0)return null
 let i=Math.floor(t),a=seq[i],b=seq[i+1],s=t-i
 if(!s||!a?.pose||!b?.pose)return a
 let pose={},pts=[]
 for(let [k,[p,q]] of Object.entries(a.pose)){
  let [u,r]=b.pose[k];pose[k]=[p.clone().lerp(u,s),q.clone().slerp(r,s)]
 }
 for(let tag of ['R','L']){
  let k=tag==='R'?12:11
  for(let [start,end,l,j] of [['Upper','Fore',.303,k],['Fore','Hand',.266,k+2],['Thigh','Shin',.422,k+12],['Shin','Shoe',.413,k+14]]){
   let [p,q]=pose[start+tag];pts[j]=p;pts[j+2]=pose[end+tag][0]=V(0,l,0).applyQuaternion(q).add(p)
  }
 }
 let near=a.pose.HandR[0].distanceTo(a.pose.Racket[0])<a.pose.HandL[0].distanceTo(a.pose.Racket[0])?'R':'L'
 pose.Racket[0]=V(0,.058,0).applyQuaternion(pose['Fore'+near][1]).add(pose['Hand'+near][0])
 return {...a,pose,pts}
}
// Normalize an imported lateral recording to our side-view coordinates.
function manualGuide(r,a,b,c){
 let n=r.frames.length,sign=facing[0]==='left'||(facing[0]==='auto'&&Math.sin(r.heading)>.45)?-1:1
 const px=(p,k)=>p[k].x*r.w,py=(p,k)=>p[k].y*r.h
 const valid=f=>[11,12,23,24].every(k=>visible(f.p[k]))&&[27,28].some(k=>visible(f.p[k]))
 if(r.frames.filter(valid).length<.72*n)return null
 let span=median(r.frames.filter(valid).map(({p})=>(py(p,23)+py(p,24)-py(p,11)-py(p,12))*.5))
 if(!span||span<r.h*.04)return null
 let sc=66/span
 let origin=median(r.frames.filter(valid).slice(0,4).map(({p})=>(px(p,23)+px(p,24))*.5))
 let floor=median(r.frames.filter(valid).map(({p})=>Math.max(...[27,28].filter(k=>visible(p[k])).map(k=>py(p,k)))))
 const transform=p=>[320+sign*sc*(p.x*r.w-origin),491+(p.y*r.h-floor)*sc]
 let samples=r.frames.map((f,i)=>{
  if(!valid(f))return null
  let p=f.p.map(transform),cx=(p[11][0]+p[12][0])*.5,h=(p[23][0]+p[24][0])*.5
  let feet=[27,28].filter(k=>visible(f.p[k])).map(k=>p[k][0])
  return [h+clamp((cx-h)*1.15,-38,38),p[0][1],h,Math.min(...feet),Math.max(...feet)]
 })
 let good=samples.map((v,i)=>v?[i,...v]:null).filter(Boolean)
 if(good.some((v,i)=>i&&v[0]-good[i-1][0]>5)||good[0][0]>4||n-good.at(-1)[0]>5)return null
 let series=samples.map((_,i)=>spline(good,i))
 let obs=series.map((val,i)=>val.map((_,j)=>median(series.slice(Math.max(0,i-2),i+3).map(v=>v[j]))))
 let phase=[[0,0],[a,25],[b,35],[c,43],[n-1,55]],feet=[],arms=[]
 let guide={phase,feet,arms}
 for(let i=0;i<n;i++){
  let [hx,hy,h,x,y]=obs[i],t=spline(phase,i)[0],ref=priorAt(t),f=r.frames[i],rise=clamp((t-29)/8,0,1)*.053
  feet.push([i,clamp(x,h-53,h-8),clamp(y,h+8,h+53),rise,0])
  let row=[i]
  for(let j of [0,1]){
   let tag=j?'L':'R',v=V(j?-.196:.196,.446,0).applyQuaternion(ref.rot('Torso')).addScaledVector(ref.dir('Upper'+tag),.303).addScaledVector(ref.dir('Fore'+tag),.266)
   let X=h-149*v.z,Y=504-149*(ref.h+v.y),w=f.p[(hands[0]==='R'?16:15)+(hands[0]==='R'?-j:j)]
   if(visible(w)){let [wx,wy]=transform(w),gap=Math.hypot(X-wx,Y-wy),gain=.88*Math.exp(-((gap/54)**2));X+=(wx-X)*gain;Y+=(wy-Y)*gain}
   row.push(X,Y)
  }
  arms.push(row)
 }
 // Smooth observed arm targets symmetrically without advancing the overhead landmark.
 guide.arms=arms.map((p,i)=>p.map((v,j)=>j===0?v:.6*v+.2*arms[Math.max(0,i-1)][j]+.2*arms[Math.min(n-1,i+1)][j]))
 return {guide,obs,sign,sc,origin,floor}
}
function guideAt(i){
 let g=activeGuide()
 if(!g)return null
 let [x,y]=spline(g.arms,i)
 if(!customFit)return [x/640,y/514]
 let {sign,sc,origin,floor}=customFit,[u,v,w,h]=boxes[0]
 return [u+w*((x-320)/sc*sign+origin)/raw.w,v+h*((y-491)/sc+floor)/raw.h]
}
function editWrist(s,t){
 let [u,v,w,h]=boxes[0],x=640*s,y=514*t
 if(customFit){
  let {sign,sc,origin,floor}=customFit
  x=320+sign*sc*((s-u)*raw.w/w-origin);y=491+sc*((t-v)*raw.h/h-floor)
 }
 let g=activeGuide(),rows=g.arms,old=spline(rows,idx)
 if(Math.hypot(x-old[0],y-old[1])>124)return info('超出范围','请点击当前持拍手腕的位置。若时间差较大，先调整动作标记。')
 historyGrip.push(structuredClone(rows))
 // taper an edit across adjacent frames, retaining every original timestamp
 g.arms=raw.frames.map((_,i)=>{let a=spline(rows,i),w=Math.exp(-.5*((i-idx)/2.15)**2);return [i,a[0]+(x-old[0])*w,a[1]+(y-old[1])*w,a[2],a[3]]})
 solve();update()
}
