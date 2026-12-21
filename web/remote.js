import {angle,clamp,constrain} from './physics.js'

// Only the displayed rival advances between authoritative snapshots.
// Keep collisions, finishes and lap times under server control.
export function followRival(track,car,snapshot,age,rtt,delta){
 const reset=snapshot.reset>car.reset+.5
 const snap=reset||snapshot.done||Math.hypot(snapshot.x-car.x,snapshot.z-car.z)>9
 const blend=snap?1:1-Math.exp(-delta/.04)
 // Estimate one-way travel and the time spent between the 20 Hz updates.
 // Stop extrapolating if the connection stalls or a collision changes speed.
 const limit=snapshot.hit>0?.055:.17
 const lead=snap?0:clamp(age+rtt*.5+.032,0,limit)
 car.x+=(snapshot.x+snapshot.vx*lead-car.x)*blend
 car.z+=(snapshot.z+snapshot.vz*lead-car.z)*blend
 car.a+=angle(snapshot.a+snapshot.yaw*lead-car.a)*blend
 for(const key of ['i','done','vx','vz','slip','hit','off','steer','yaw','reset'])car[key]=snapshot[key]
 if(!snap)constrain(track,car)
}
