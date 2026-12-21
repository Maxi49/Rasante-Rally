import {angle,clamp,wrap} from './physics.js'

// Arc length is shared by the camera, tyres and the expedition map.
// Limit lateral acceleration, then propagate braking and acceleration
// constraints around the lap, including the finish/start seam.
export function speedPlan(t){
 const v=t.track.map((p,i)=>{
  const bend=Math.abs(angle(t.at(i+3).a-t.at(i-3).a))/(6*t.ds)
  const grip=p.paved?11:t.id===2?7.5:9
  return Math.min(p.paved?31:27,Math.sqrt(grip/Math.max(.001,bend)))
 })
 for(let i=t.n*2-1;i>=0;i--){
  const j=i%t.n
  v[j]=Math.min(v[j],Math.sqrt(v[(j+1)%t.n]**2+2*10*t.ds))
 }
 for(let i=0;i<t.n*2;i++){
  const j=i%t.n
  v[j]=Math.min(v[j],Math.sqrt(v[wrap(j-1,t.n)]**2+2*5*t.ds))
 }
 return v
}

export function preview(t){
 const speeds=speedPlan(t)
 let meters=0
 return function advance(c,seconds){
  const pos=meters/t.ds,i=Math.floor(pos)
  const v=speeds[i]+(speeds[(i+1)%t.n]-speeds[i])*(pos-i)
  meters=(meters+v*seconds)%t.len
  const s=meters/t.ds,p=t.at(s),q=t.at(s+1),k=s%1
  const a=p.a+angle(q.a-p.a)*k
  const turn=clamp(angle(t.at(s+4).a-t.at(s-4).a),-.85,.85)
  c.x=p.x+(q.x-p.x)*k;c.z=p.z+(q.z-p.z)*k
  c.i=s;c.a=a+turn*.21;c.slip=Math.abs(turn);c.steer=turn*.72
  c.vx=v*Math.sin(a);c.vz=v*Math.cos(a)
  return meters/t.len
 }
}
