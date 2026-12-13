// Body model: x right on image, Y up, camera looks toward -Z. 1 unit = 1 metre on the virtual court.
function homography(corners){
 if(!corners)return null
 const cross=corners.map(([x,y],i)=>{let [a,b]=corners[(i+1)%4],[u,v]=corners[(i+2)%4];return (a-x)*(v-b)-(b-y)*(u-a)})
 if(corners.length!==4||!cross.every(t=>t>.002))throw Error('请按远左、远右、近右、近左依次标注外边界四角。')
 let m=[]
 corners.forEach(([x,y],i)=>{let [u,v]=[[-3.05,-6.7],[3.05,-6.7],[3.05,6.7],[-3.05,6.7]][i];m.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])})
 for(let i=0;i<8;i++){
 let k=i;for(let j=i+1;j<8;j++)if(Math.abs(m[j][i])>Math.abs(m[k][i]))k=j
 ;[m[i],m[k]]=[m[k],m[i]]
 let d=m[i][i];if(Math.abs(d)<1e-8)throw Error('四角过于接近，请重选。')
 m[i]=m[i].map(t=>t/d)
 for(let j=0;j<8;j++)if(i!==j){let v=m[j][i];m[j]=m[j].map((t,k)=>t-v*m[i][k])}
 }
 let [a,b,c,d,e,f,g,h]=m.map(r=>r[8])
 return (x,y)=>{let w=g*x+h*y+1;return [(a*x+b*y+c)/w,(d*x+e*y+f)/w]}
}
// One sequence-level heading. Do not reassign the racket hand at every torso turn.
function orient(raw,face){
 let sample=raw.frames.filter(f=>f.world?.length===33&&visible(f.p[11])&&visible(f.p[12]))
 let delta=median(sample.map(f=>f.p[12].x-f.p[11].x))
 let flip=face==='front'?delta>.07:face==='back'?delta<-.07:false
 let x=median(sample.map(f=>f.world[12][0]-f.world[11][0]))||0
 let z=median(sample.map(f=>f.world[11][2]-f.world[12][2]))||0
 // Both image Y and camera depth change sign on the way to Three.js.
 let auto=Math.atan2(-z,x)
 const faceVotes=sample.map(f=>f.world[0][0]-(f.world[7][0]+f.world[8][0])/2)
 const dx=median(faceVotes)||0
 if(Math.abs(dx)>.046&&Math.abs(z)>.13&&faceVotes.filter(v=>v*dx>0).length>.76*sample.length)
   auto=Math.atan2(-Math.sign(dx),clamp(x,-.22,.22))
 const heading=({front:Math.PI,back:0,right:-Math.PI/2,left:Math.PI/2})[face]??auto
 return {...raw,heading,frames:raw.frames.map(f=>{
 if(!flip||f.world?.length!==33)return f
 let p=f.p.slice(),world=f.world.map(z=>z.slice())
 for(let a=11;a<=31;a+=2){[p[a],p[a+1]]=[p[a+1],p[a]];[world[a],world[a+1]]=[world[a+1],world[a]]}
 return {...f,p,world,flip}
 })}
}
function reconstruct(raw,box,corners,side,hand,filtered,mirror){
 const map=homography(corners),[x,y,w,h]=box
 const up=V(0,1,0),R=V(1,0,0),N=V(0,0,1),midP=(a,b)=>a.clone().lerp(b,.5),direction=v=>new T.Quaternion().setFromUnitVectors(up,v.clone().normalize())
 const basis=(X,Y)=>{
 const a=Y.clone().normalize(),b=X.clone().addScaledVector(a,-a.dot(X)).normalize()
 if(!a.lengthSq()||!b.lengthSq())return new T.Quaternion()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(b,a,b.clone().cross(a).normalize())).normalize()}
 const diff=(a,b)=>a.clone().sub(b),arm=hand==='R'?[12,14,16]:[11,13,15]
 let fs=raw.frames.map((f,i)=>{
 let ok=f.world?.length===33&&f.p?.length===33
 let v=ok?f.world.map(([x,y,z])=>V(mirror?-x:x,-y,-z)):null
 let count=ids.filter(j=>visible(f.p[j])).length, good=arm.every(j=>visible(f.p[j]))
 let valid=ok&&[11,12,23,24].filter(j=>visible(f.p[j])).length>=3&&count>=5
 let p=f.p,base=valid?mid(p[23],p[24]):null
 let heel=[]
 if(valid)for(let j of [27,28]){
 if(!visible(p[j]))continue
 let pt=visible(p[j+2])?p[j+2]:p[j]
 let px=x+pt.x*w,py=y+pt.y*h
 if(map){let [X,Z]=map(px,py);if(finite(X+Z)&&Math.abs(X)<4.7&&Math.abs(Z)<8.7)heel.push(V(X,0,Z))}
 }
 return {flip:f.flip,v:valid?v:null,base,ground:heel.length?heel.reduce((a,b)=>a.add(b)).divideScalar(heel.length):null,count,good,p,fill:false,t:f.t}
 })
 // Only bridge one or two missing samples; never invent a long action.
 if(filtered)for(let i=1;i<fs.length-1;i++)if(!fs[i].v&&fs[i-1].v){
 let j=i+1;while(j<fs.length&&!fs[j].v)j++
 if(j-i<=2&&j<fs.length&&dist(fs[i-1].base,fs[j].base)<.15){
 let a=fs[i-1],b=fs[j]
 for(let k=i;k<j;k++){let t=(k-i+1)/(j-i+1);fs[k].v=a.v.map((p,n)=>p.clone().lerp(b.v[n],t));fs[k].base={x:a.base.x+(b.base.x-a.base.x)*t,y:a.base.y+(b.base.y-a.base.y)*t};fs[k].fill=true}
 }}
 const alpha=f=>1/(1+25/(2*Math.PI*f))
 // One Euro style adaptive smoothing; low visibility measurements get less weight.
 function smooth(series,power,cut,beta){
 let state=null,last=null,speed=V()
 return series.map((v,i)=>{
 if(!v||!filtered){state=null;return v}
 if(!state){last=v;state=v.clone();speed.set(0,0,0);return state.clone()}
 speed.lerp(diff(v,last).multiplyScalar(25),alpha(1.4));last=v
 let a=alpha(cut+beta*speed.length())*power(i)
 return state.lerp(v,a).clone()
 })}
 for(let j=0;j<33;j++){
 let series=fs.map(f=>f.v?.[j])
 // suppress isolated depth inversions without suppressing a whole fast swing
 if(filtered)series=series.map((p,i)=>{let a=series[i-1],b=series[i+1];return p&&a&&b&&a.distanceTo(b)<.22&&p.distanceTo(midP(a,b))>.27?midP(a,b):p})
 let out=smooth(series,i=>fs[i].fill?.72:clamp((fs[i].p[j]?.v||0)*1.42,.16,1),j===15||j===16?3.6:2.55,1.85)
 fs.forEach((f,i)=>{if(f.v)f.v[j]=out[i]})
 }
 const base=fs.find(f=>f.base)?.base
 let torsoPixels=median(fs.filter(f=>f.base&&!f.fill).map(f=>{let m=mid(f.p[11],f.p[12]);return Math.hypot((m.x-f.base.x)*raw.w,(m.y-f.base.y)*raw.h)}))||raw.h*.25
 const roots=smooth(fs.map(f=>map?f.ground:f.base?V(clamp((f.base.x-base.x)*.46*raw.w/torsoPixels,-2,2)*(mirror?-1:1),0,side? -3.4:3.4):null),()=>1,2,1)
 let old=null
 return fs.map((f,i)=>{
 let q=f.v,frame={time:f.t,flip:f.flip,count:f.count,mask:f.p.map(visible),ok:f.good,fill:f.fill,pose:null,ground:!!f.ground,pts:[],angle:null}
 if(!q||!roots[i]){old=null;return frame}
 const hips=midP(q[23],q[24]),shoulders=midP(q[11],q[12])
 let xaxis=diff(q[12],q[11]),hipX=diff(q[24],q[23]),spine=diff(shoulders,hips)
 if(spine.length()<.11||spine.y<.055||xaxis.length()<.095){old=null;return frame}
 let heading=axisQ(up,raw.heading)
 const stable=(x,y,max)=>{
  let q=basis(x,y),d=heading.angleTo(q)
  if(d>max)q=heading.clone().slerp(q,max/d)
  if(old){let prev=old.Torso[1];if(prev.angleTo(q)>.29)q=prev.clone().rotateTowards(q,.29)}
  return q
 }
 const torso=stable(xaxis,spine,1.3),hip=stable(hipX,up,.83),forward=V(0,0,-1).applyQuaternion(torso)
 let pos=roots[i].clone(),parts={},pts=frame.pts
 let put=(key,p,r)=>{parts[key]=[p.clone(),r.clone()]},point=(rot,x,y,z)=>V(x,y,z).applyQuaternion(rot).add(pos)
 const norm=(a,b,L)=>{let d=diff(q[b],q[a]);if(d.length()<.03)d.set(0,-1,0)
  if(old){
   let key=({11:'Upper',13:'Fore',23:'Thigh',25:'Shin'})[a-(a%2===0?1:0)]+(a%2?'L':'R')
   let prev=up.clone().applyQuaternion(old[key][1]),angle=d.angleTo(prev),cap=visible(f.p[b])?(a>=23?.36:.74):.22
   if(angle>cap)d=prev.applyQuaternion(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(prev,d.normalize()),cap/angle))
  }
  return d.setLength(L)}
 put('Torso',pos,torso)
 const pitch=clamp((q[0].y-midP(q[7],q[8]).y)*2.25+.08,-.24,.46)
 const head=new T.Quaternion().setFromEuler(new T.Euler(pitch,raw.heading,0,'YXZ'))
 put('Head',point(torso,0,.57,-.006),head)
 for(let s of [-1,1]){
 let right=s===1,k=right?12:11,j=k+12,tag=right?'R':'L'
 let a=pts[k]=point(torso,s*.196,.446,0),u=norm(k,k+2,.303),b=pts[k+2]=a.clone().add(u),l=norm(k+2,k+4,.266),c=pts[k+4]=b.clone().add(l)
 let A=pts[j]=point(hip,s*.093,-.035,0),th=norm(j,j+2,.422),B=pts[j+2]=A.clone().add(th),sh=norm(j+2,j+4,.413),C=pts[j+4]=B.clone().add(sh)
 put('Upper'+tag,a,direction(u));put('Fore'+tag,b,direction(l));put('Hand'+tag,c,direction(l))
 put('Thigh'+tag,A,direction(th));put('Shin'+tag,B,direction(sh))
 let toe=diff(q[j+8],q[j+6]);toe.y=0
 if(toe.length()<.05||!visible(f.p[j+8]))toe=V(0,0,-1).applyQuaternion(hip)
 put('Shoe'+tag,C,new T.Quaternion().setFromAxisAngle(up,Math.atan2(-toe.x,-toe.z)))
 if(tag===hand){
 const grip=c.clone().addScaledVector(l,.058/.266),shaft=l.clone().normalize().multiplyScalar(.78).addScaledVector(up,.38).addScaledVector(forward,.2).normalize()
 put('Racket',grip,direction(shaft))
 let jump=i>0&&fs[i-1].v&&([k,k+2,k+4].some(id=>q[id].distanceTo(fs[i-1].v[id])>.36)||f.flip!==fs[i-1].flip)
 if(jump){frame.ok=false;frame.jump=true}
 if(frame.ok&&!f.fill)frame.angle=180-u.angleTo(l)*180/Math.PI
 }
 }
 const shift=V(0,.086-Math.min(pts[27].y,pts[28].y),0)
 if(map){let foot=midP(pts[27],pts[28]);shift.x=pos.x-foot.x;shift.z=pos.z-foot.z}
 for(let [key,[p,r]] of Object.entries(parts)){p.add(shift);if(filtered&&old&&['Head','ShoeR','ShoeL'].includes(key))r.slerp(old[key][1],.42)}
 pts.forEach(p=>p.add(shift))
 if(old){
  let delta=parts.Torso[0].clone().sub(old.Torso[0])
  if(delta.length()>.39){frame.ok=false;frame.jump=true;frame.angle=null;old=null;return frame}
  parts.Racket[1]=old.Racket[1].clone().rotateTowards(parts.Racket[1],.78)
 }
 old=parts;frame.pose=parts;return frame
 })
}
