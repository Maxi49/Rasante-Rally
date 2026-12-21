import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn as run} from 'node:child_process'
import {WebSocket} from 'ws'
import {course,spawn,angle,drive,dt,contact,weather} from './web/physics.js'
import {setTimeout as nap} from 'node:timers/promises'
for(let id=0;id<4;id++)for(let wide of [false,true])test('Tramo '+id+' / '+(wide?'ancho':'angosto'),()=>{
 const t=course(id,wide),c=spawn(t,0,false)
 assert.equal(t.w,wide?7.5:4.65)
 assert.ok(t.len>900)
 assert.notEqual(weather(t,0),weather(t,26))
 if(id===1)assert.ok(t.track.some(p=>p.paved)&&t.track.some(p=>!p.paved))
 for(let j=0;j<60*130&&!c.done;j++){
  const goal=t.at(c.i+8),e=angle(Math.atan2(goal.x-c.x,goal.z-c.z)-c.a-.2*c.yaw)
  drive(t,c,(Math.hypot(c.vx,c.vz)<17?1:0)|(e<-.065?4:e>.065?8:0),0,j*dt)
 }
 assert.ok(c.done>40&&c.done<130)
})
test('Caja secuencial, limitador y descenso',()=>{
 const t=course(0,false),c=spawn(t,0,true)
 for(let i=0;i<170;i++)drive(t,c,1,0,i*dt)
 assert.equal(c.gear,1);assert.ok(Math.hypot(c.vx,c.vz)<14)
 drive(t,c,1,1,3);assert.equal(c.gear,2)
 for(let j=0;j<35;j++)drive(t,c,0,0,j*dt+3)
 drive(t,c,0,-1,4);assert.equal(c.gear,1)
})
test('Freno de mano genera más deslizamiento',()=>{
 const t=course(0,false)
 function slip(hand){
  const c=spawn(t,0,false)
  for(let i=0;i<166;i++)drive(t,c,i<135?1:8|hand,0,i*dt)
  return c.slip
 }
 assert.ok(slip(16)>slip(0)*1.25)
})
test('Contacto transmite impulso y separa carrocerías',()=>{
 const t=course(0,true),a=spawn(t,0,false),b={...a,x:a.x+1.8}
 a.vx=7;contact(a,b)
 assert.ok(b.vx>2&&a.vx<6&&b.x-a.x>1.9)
})
const until=async condition=>{for(let i=0;i<200;i++){if(condition())return;await nap(30)}throw Error('No llegó el estado esperado')}
export async function checkRoom(base,mode){
 const url=base.replace(/^http/,'ws')+'/race',room='test-'+crypto.randomUUID(),clients=[]
 const open=i=>{
  const s=new WebSocket(url)
  clients.push(s)
  s.on('open',()=>s.send(JSON.stringify({op:'join',name:'P'+i,room,mode,id:1})))
  s.on('message',raw=>{const m=JSON.parse(raw);s[m.op]=m})
  s.on('error',e=>console.error(e.message))
  s.on('close',code=>s.closed=code)
  return s
 }
 try{
  const a=open(0);await until(()=>a.hello)
  for(let i=1;i<=5;i++)open(i)
  await until(()=>a.room?.players.length===6)
  const extra=open(6);await until(()=>extra.denied);assert.match(extra.denied.reason,/completa/);extra.terminate()
  clients[1].send('{"op":"start"}');await nap(220);assert.equal(a.room.phase,'lobby')
  a.send('{"op":"start"}');await until(()=>clients.slice(0,6).every(s=>s.frame?.cars.length===6))
  const starts=new Set(a.frame.cars.map(p=>p.c.z))
  assert.equal(starts.size,mode===2?6:1)
  await until(()=>a.frame.tick>=0)
  for(let seq=1;seq<=28;seq++){
   a.send(JSON.stringify({op:'input',keys:1,change:0,seq}));await nap(27)
  }
  await until(()=>clients[1].frame.cars[0].c.vz>3)
  clients.slice(1,6).forEach(s=>s.send(JSON.stringify({op:'leave'})))
  await until(()=>a.room.phase==='lobby')
 }finally{clients.forEach(s=>s.terminate())}
}
if(process.env.LIVE)for(const mode of [1,2])test('Servidor remoto · seis pilotos · '+mode,()=>checkRoom(process.env.LIVE,mode))
else test('Seis jugadores, séptimo rechazado, líder, grilla, fantasmas y salida',async()=>{
 const child=run(process.execPath,['server.js'],{env:{...process.env,PORT:4348}})
 try{await nap(400);for(const mode of [1,2])await checkRoom('http://localhost:4348',mode)}
 finally{child.kill()}
})
