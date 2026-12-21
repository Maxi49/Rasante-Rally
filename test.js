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

import {preview} from './web/demo.js'
for(let id=0;id<4;id++)test('Demo y mapa sincronizados · tramo '+id,()=>{
 const t=course(id,false),run=preview(t),car=spawn(t,0,false)
 let progress=run(car,0),elapsed=0,slowest=Infinity,fastest=0
 assert.equal(progress,0)
 while(elapsed<95){
  const next=run(car,dt),v=Math.hypot(car.vx,car.vz)
  slowest=Math.min(slowest,v);fastest=Math.max(fastest,v)
  assert.ok(Math.abs(car.i/t.n-next)<1e-7)
  assert.ok(Math.abs(((next-progress+1)%1)*t.len-v*dt)<1e-6)
  elapsed+=dt
  if(next<progress)break
  progress=next
 }
 assert.ok(elapsed>35&&elapsed<75)
 assert.ok(slowest>6&&fastest<33&&fastest-slowest>10)
})

import {preserveBoardAlpha} from './web/board-alpha.js'
import {drawBoard} from './web/board.js'

test('Maqueta · solo se omite el borrado final de transparencia del menú',()=>{
 const frame=new Float32Array(64),calls=[]
 const gl={
  COLOR_BUFFER_BIT:0x4000,DRAW_FRAMEBUFFER_BINDING:1,COLOR_WRITEMASK:2,COLOR_CLEAR_VALUE:3,
  state:[null,null,[false,false,false,true],[1,0,0,1]],
  getParameter(key){return this.state[key]},
  clear(mask){calls.push(mask)}
 }
 preserveBoardAlpha(gl,frame)
 const clear=()=>gl.clear(gl.COLOR_BUFFER_BIT)
 frame[45]=19.7
 clear()
 assert.equal(calls.length,0)
 gl.clear(0x4500)
 gl.state[1]={};clear()
 gl.state[1]=null;gl.state[2]=[true,true,true,true];clear()
 gl.state[2]=[false,false,false,true];gl.state[3]=[0,0,0,0];clear()
 frame[45]=0;gl.state[3]=[1,0,0,1];clear()
 assert.deepEqual(calls,[0x4500,0x4000,0x4000,0x4000,0x4000])
})

test('Maqueta · entrar y salir de una carrera conserva la cámara y las mallas',async()=>{
 const globals={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight}
 try{
  Object.assign(globalThis,{window:{},innerWidth:1440,innerHeight:900})
  const {loadTrack,draw}=await import('./web/scene.js')
  const rr=window.rasante
  for(const id of [2,0,1,3]){
   const t=course(id,false),car=spawn(t,0,false),run=preview(t)
   run(car,1)
   drawBoard(rr,t,car,0,0,dt)
   assert.ok(rr.frame[45]>0 && rr.frame[4]===34)
   assert.ok(rr.mesh[0].length>0 && rr.mesh[7].length>0)
   const boardMesh=rr.mesh[0],slot=rr.mesh[1]
   loadTrack(t)
   const player=spawn(t,0,false)
   draw(t,[player],0,0,dt,false)
   assert.ok(rr.frame.slice(44,54).every(v=>v===0))
   assert.ok(rr.frame[54]>0)
   assert.equal(rr.frame[4],40)
   assert.notEqual(rr.mesh[0],boardMesh)
   assert.equal(rr.mesh[1],slot)
   drawBoard(rr,t,car,0,0,dt)
   assert.deepEqual(rr.mesh[0],boardMesh)
   assert.equal(rr.frame[4],34)
  }
 }finally{
  for(const [key,value] of Object.entries(globals))if(value===undefined)delete globalThis[key];else globalThis[key]=value
 }
})

test('Pixel art · 64 ángulos, seis colores y cámara continua al alternar estilos',async()=>{
 const globals={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight}
 try{
  Object.assign(globalThis,{window:{},innerWidth:1440,innerHeight:900})
  const {loadTrack,draw}=await import('./web/scene.js?pixel')
  const rr=window.rasante
  for(let id=0;id<4;id++){
   const t=course(id,true),cars=Array.from({length:6},(_,i)=>spawn(t,i,false,true))
   const saved=structuredClone(cars)
   loadTrack(t)
   draw(t,cars,0,0,dt,false)
   const camera=rr.frame.slice(0,8),layout=rr.mesh[0]
   loadTrack(t,true,true)
   draw(t,cars,0,0,0,false)
   assert.equal(rr.frame[52],1)
   assert.equal(rr.frame[53],id)
   assert.deepEqual(rr.frame.slice(0,8),camera)
   draw(t,cars,0,4,0,false)
   assert.ok(rr.mesh[0].every(Number.isFinite))
   assert.ok(rr.mesh[0]!==layout)
   assert.equal(rr.art.length,1024*512*4)
   const slots=new Set()
   for(let i=0;i<rr.mesh[7].length;i+=4)if(rr.mesh[7][i+3]<0)slots.add(Math.floor(rr.mesh[7][i+1]/8))
   assert.equal(slots.size,6)
   for(let n=64;n<128;n++){
    let ink=0,paint=0
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
     const a=rr.art[4*((n>>4)*65536+(n%16)*64+x+y*1024)+3]
     if(a)ink++
     if(a===128)paint++
    }
    assert.ok(ink>700&&paint>20,'Ángulo sin auto o sin color de piloto '+n)
   }
   loadTrack(t,false,true)
   draw(t,cars,0,0,0,false)
   assert.equal(rr.frame[52],0)
   assert.ok(rr.mesh[0]===layout)
   assert.deepEqual(rr.frame.slice(0,8),camera)
   assert.deepEqual(cars,saved)
  }
 }finally{
  for(const [key,value] of Object.entries(globals))if(value===undefined)delete globalThis[key];else globalThis[key]=value
 }
})

test('Banquinas · la carrocería completa queda dentro del borde, incluso de costado',()=>{
 for(let id=0;id<4;id++)for(const multi of [false,true]){
  const t=course(id,multi)
  for(let i=0;i<t.n;i+=3)for(const side of [-1,1])for(const yaw of [0,.7,1.57]){
   const p=t.at(i),c=spawn(t,0,false)
   const x=p.x+side*(p.edge-1)*p.dx,z=p.z+side*(p.edge-1)*p.dz
   Object.assign(c,{i,x,z,a:p.a+yaw,vx:side*12*p.dx,vz:side*12*p.dz})
   drive(t,c,0,0,3)
   const q=t.at(c.i)
   const reach=Math.abs(Math.cos(c.a-q.a))*1.16+Math.abs(Math.sin(c.a-q.a))*2.24
   const lateral=(c.x-q.x)*q.dx+(c.z-q.z)*q.dz
   assert.ok(Math.abs(lateral)+reach<=q.edge+.0001)
   assert.ok(side*(c.vx*q.dx+c.vz*q.dz)<0)
  }
 }
})

test('Zoom de carrera · el auto y la sombra conservan la escala en pantalla',async()=>{
 const globals={window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight}
 try{
  Object.assign(globalThis,{window:{},innerWidth:1440,innerHeight:900})
  const {loadTrack,draw}=await import('./web/scene.js?zoom')
  const rr=window.rasante,t=course(3,false),c=spawn(t,0,false)
  for(const pixel of [true,false]){
   loadTrack(t,pixel)
   for(const width of [1440,450]){
    globalThis.innerWidth=width
    const aspect=Math.max(1,1.01*innerHeight/innerWidth)
    for(const speed of [0,20,43,0]){
     const pilot={...c,vz:speed}
     const saved={...pilot}
     const prev=rr.frame[3]
     draw(t,[pilot],0,0,dt,false)
     if(speed>0)assert.ok(rr.frame[3]>prev)
     for(let i=0;i<45;i++){
      draw(t,[pilot],0,0,.1,false)
      const scale=rr.frame[54],size=rr.frame[3]
      assert.ok(Math.abs(scale/size-1/(12.5*aspect))<1e-6)
      const mesh=rr.mesh[7],k=pixel?24:0
      const shadow=Math.hypot(mesh[k]-mesh[k+4],mesh[k+2]-mesh[k+6])
      assert.ok(Math.abs(shadow/size-2.44/(12.5*aspect))<1e-5)
     }
     assert.ok(Math.abs(rr.frame[3]/aspect-(10+Math.min(7,speed*.19)))<.001)
     assert.deepEqual(saved,pilot)
    }
   }
  }
 }finally{
  for(const [key,value] of Object.entries(globals))if(value===undefined)delete globalThis[key];else globalThis[key]=value
 }
})

import {followRival} from './web/remote.js'
test('Multijugador · latencia de 180 ms, interrupción y reubicación del rival',()=>{
 const t=course(3,true),remote=spawn(t,0,false)
 const state={...remote,i:10,x:t.at(10).x,z:t.at(10).z,vz:20}
 Object.assign(remote,state)
 // A 20 Hz server, 60 Hz display and a simulated one-way delay of 90 ms.
 for(let i=0;i<60;i++){
  const snap={...state,z:state.z+20*Math.floor(i/3)*.05}
  const saved={...snap}
  followRival(t,remote,snap,(i%3)*dt,.18,dt)
  assert.deepEqual(snap,saved)
  if(i>12)assert.ok(Math.abs(remote.z-state.z-20*(i*dt+.09))<.15)
 }
 const stopped={...state,z:remote.z}
 for(let i=0;i<120;i++)followRival(t,remote,stopped,i*dt,.18,dt)
 assert.ok(remote.z-stopped.z<=.17*20+.001)
 followRival(t,remote,{...stopped,reset:2,vz:0},0,.18,dt)
 assert.equal(remote.z,stopped.z)
})
