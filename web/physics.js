export const routes=[
 ['Sierra Roja','Tierra · Quebrada',[[0,0],[0,80],[46,135],[129,114],[198,161],[255,106],[193,50],[146,37],[175,-48],[111,-105],[36,-113],[0,-68]]],
 ['Puerto Sur','Asfalto y tierra · Ciudad',[[0,0],[0,99],[38,139],[121,139],[158,108],[162,55],[224,30],[305,67],[349,19],[291,-52],[221,-48],[120,-110],[67,-74],[4,-76]]],
 ['Paso Blanco','Nieve · Alta montaña',[[0,0],[0,91],[53,132],[107,97],[74,24],[131,-5],[185,73],[250,111],[303,66],[257,19],[270,-46],[187,-103],[114,-60],[44,-110],[0,-72]]],
 ['Los Aromos','Grava · Bosque',[[0,0],[0,80],[49,117],[121,101],[113,195],[161,233],[235,174],[192,99],[272,47],[227,-41],[160,5],[89,-69],[7,-58]]]
]
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), wrap=(i,n)=>((i%n)+n)%n, angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const dt=1/60
const {sin,cos,hypot,atan2,abs,min,max,sign}=Math
export function course(id,multi){
 const pts=routes[id][2],raw=[],track=[],w=multi?7.5:4.65
 let len=0
 function add(x,z){const p=raw.at(-1); if(p)len+=hypot(x-p.x,z-p.z);raw.push({x,z,d:len})}
 for(let i=0;i<pts.length;i++){
  const [a,b,c,d]=[-1,0,1,2].map(k=>pts[wrap(i+k,pts.length)])
  for(let j=0;j<100;j++){
   const t=j/100
   add(...[0,1].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))))
  }
 }
 add(0,0)
 const n=Math.round(len/2),ds=len/n
 for(let i=0,k=0;i<n;i++){
  const dist=i*ds;while(raw[k+1].d<dist)k++
  const a=raw[k],b=raw[k+1],t=(dist-a.d)/(b.d-a.d)
  track.push({x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),paved:id===1&&(i<n*.32||i>=n*.79)})
 }
 const at=i=>track[wrap(Math.floor(i),n)]
 track.forEach((p,i)=>{p.a=atan2(at(i+1).x-at(i-1).x,at(i+1).z-at(i-1).z);p.dx=cos(p.a);p.dz=-sin(p.a)})
 // Use the same shoulder edge for collisions and for both visual styles.
 // Blend the change in width between gravel and pavement over 12 m.
 track.forEach((p,i)=>{
  let paved=0
  for(let j=-3;j<=3;j++)paved+=Number(at(i+j).paved)
  p.edge=w+2.6-1.3*paved/7
 })
 return {id,multi,track,n,ds,len,w,at}
}
export function spawn(t,slot,manual,contact=true){
 const i=contact?-3-3*Math.floor(slot/2):-3,p=t.at(i),d=contact&&t.multi?(slot%2?2.1:-2.1):0
 return {x:p.x+d*p.dx,z:p.z+d*p.dz,a:p.a,vx:0,vz:0,yaw:0,steer:0,slip:0,gear:1,manual,shift:0,i,best:i,done:0,reset:0,hit:0,rpm:.13,off:false}
}
export function weather(t,sec){return (Math.floor(Math.max(0,sec)/24)+(t.id===1?1:0))%3===1}
const limits=[0,13.5,21,29,36,43,51],power=[0,10,8.5,7.3,6.2,5.7,5.0]
export function drive(t,c,keys,change,sec){
 if(c.done)return
 const p=t.at(c.i),wet=weather(t,sec),grip=(p.paved?1.19:t.id===2?.74:t.id===3?.94:1)*(wet?.84:1)*(c.off?.68:1)
 const S=sin(c.a),C=cos(c.a)
 let v=c.vx*S+c.vz*C,u=c.vx*C-c.vz*S
 const sp=abs(v),hand=!!(keys&16),gas=!!(keys&1),brake=!!(keys&2)
 c.reset=max(0,c.reset-dt);c.hit=max(0,c.hit-dt);c.shift=max(0,c.shift-dt)
 if(change===2&&c.reset<=0){
  const b=t.at(c.i);Object.assign(c,{x:b.x,z:b.z,a:b.a,vx:0,vz:0,yaw:0,gear:1,reset:2,off:false});return
 }
 if(!c.manual)change=sp>limits[c.gear]*.94?1:sp<limits[c.gear-1]*.78?-1:0
 if(change&&abs(change)===1&&!c.shift){
  const next=clamp(c.gear+change,1,6)
  if(next!==c.gear&&sp<=limits[next]*1.12){c.gear=next;c.shift=.14}
 }
 c.rpm=clamp(.13+sp/limits[c.gear]*.87,.13,1)
 const dir=Number(!!(keys&8))-Number(!!(keys&4))
 c.steer+=clamp(dir-c.steer,-dt*6.4,dt*6.4)
 // Axle slip angles at each contact patch. Handbrake unloads the rear and lets the body rotate.
 const steer=c.steer*(.58/(1+sp*.044)),den=max(4,sp)
 const front=steer*clamp(v/4,-1,1)-atan2(u+1.19*c.yaw,den)
 const rear=-atan2(u-1.33*c.yaw,den)
 const F=grip*9.1*Math.tanh(6.7*front),B=grip*(hand?2.1:brake?6.6:8.25)*Math.tanh(7.8*rear)
 const yawLimit=min(2,sp*.37)
 c.yaw=clamp(c.yaw+dt*((1.19*F-1.33*B)/1.63-c.yaw*(hand?1.4:2.05)),-yawLimit,yawLimit)
 let driveForce=(gas&&!c.shift&&v<limits[c.gear]?power[c.gear]*(.65+.35*Math.min(1,c.rpm*2)):0)*min(1,grip)
 if(brake) driveForce=v>0?-15*grip:v> -7?-5:0
 if(gas&&v<0) driveForce=13
 const drag=.47+.0021*v*v+(c.off?sp*.64:0)+(hand?6:0)+(gas?0:.65)+abs(F*Math.sin(steer))
 v+=driveForce*dt;v-=sign(v)*min(abs(v),dt*drag)
 u+=(F+B)*dt
 c.slip=clamp((abs(u)+abs(c.yaw)*1.8)/7,0,1)
 c.vx=S*v+C*u;c.vz=C*v-S*u;c.a=angle(c.a+c.yaw*dt)
 c.x+=dt*c.vx;c.z+=dt*c.vz
 let best=Infinity,index=c.i
 for(let i=c.i-4;i<=c.i+4;i++){
  const q=t.at(i),d=(c.x-q.x)**2+(c.z-q.z)**2
  if(d<best){best=d;index=i}
 }
 c.i=index;c.best=max(c.best,index)
 constrain(t,c)
 if(index>=t.n-1&&c.z*t.at(0).dx-c.x*t.at(0).dz>=0)c.done=sec
}
// Support of the oriented body along the shoulder normal. When sliding
// sideways the nose or tail can reach a post well before the centre.
export function constrain(t,c){
 const q=t.at(c.i),d=(c.x-q.x)*q.dx+(c.z-q.z)*q.dz
 c.off=abs(d)>t.w-.45
 const heading=c.a-q.a
 const reach=1.16*abs(cos(heading))+2.24*abs(sin(heading))
 const bound=q.edge-reach-.08
 if(abs(d)>bound){
  let push=d-sign(d)*bound,vel=(c.vx*q.dx+c.vz*q.dz)
  c.x-=push*q.dx;c.z-=push*q.dz
  if(vel*d>0){
   c.vx=(c.vx-1.28*vel*q.dx)*.977;c.vz=(c.vz-1.28*vel*q.dz)*.977
   if(abs(vel)>3)c.hit=.26
   c.yaw*=.63
  }
 }
}
// Two circles per hull avoid a box snagging corners. Apply normal impulse and yaw at the contact.
export function contact(a,b){
 if(a.done||b.done||hypot(a.x-b.x,a.z-b.z)>4.8)return
 for(const j of [-1,1])for(const k of [-1,1]){
  const ax=j*sin(a.a),az=j*cos(a.a),bx=k*sin(b.a),bz=k*cos(b.a)
  let x=b.x+bx-a.x-ax,z=b.z+bz-a.z-az,d=hypot(x,z)
  if(d>=2.02)continue
  if(d<.0001){x=1;z=0}else{x/=d;z/=d}
  const h=(2.02-d)*.5
  a.x-=x*h;a.z-=z*h;b.x+=x*h;b.z+=z*h
  const m=(a.vx-b.vx)*x+(a.vz-b.vz)*z
  if(m<=0)continue
  const f=m*.62
  a.vx-=x*f;a.vz-=z*f;b.vx+=x*f;b.vz+=z*f
  a.yaw-=(az*x-ax*z)*f*.18;b.yaw+=(bz*x-bx*z)*f*.18
  if(m>2)a.hit=b.hit=.3
 }
}
