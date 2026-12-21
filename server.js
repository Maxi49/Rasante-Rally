import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {WebSocketServer} from 'ws'
import {course,spawn,drive,contact,constrain,dt,routes} from './web/physics.js'
const root=fileURLToPath(new URL('public/',import.meta.url))
const types={html:'text/html; charset=utf-8',css:'text/css',js:'application/javascript',wasm:'application/wasm',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png',txt:'text/plain'}
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname
 if(p==='/health')return res.end('OK')
 const file=path.resolve(root,'.'+(p==='/'?'/index.html':p))
 if(!file.startsWith(root)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[file.replace(/\.gz$/,'').split('.').pop()]||'application/octet-stream')
 if(file.endsWith('.gz'))res.setHeader('Content-Encoding','gzip')
 res.setHeader('Cache-Control','no-cache')
 res.setHeader('Content-Length',fs.statSync(file).size)
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
})
const rooms=new Map(),wss=new WebSocketServer({server,path:'/race',maxPayload:1024})
const send=(s,msg)=>{if(s.readyState===1&&s.bufferedAmount<50000)s.send(JSON.stringify(msg))}
function all(r,msg){for(const p of r.people)send(p.socket,msg)}
function lobby(r){
 all(r,{op:'room',mode:r.mode,id:r.id,phase:r.phase,players:r.people.map(({name,manual,slot})=>({name,manual,slot}))})
}
function frame(r){
 const cars=r.people.map(p=>({slot:p.slot,seq:p.seq,c:p.c}))
 all(r,{op:'frame',tick:r.tick,cars})
}
function reset(r){
 r.phase='lobby';r.tick=0
 for(const p of r.people){p.keys=p.seq=p.change=0;delete p.c}
 lobby(r)
}
wss.on('connection',s=>{
 let r,p,rate=0,closed=false
 function deny(reason){
  send(s,{op:'denied',reason})
  setTimeout(()=>s.close(4001,reason),300)
  closed=true
 }
 const limit=setInterval(()=>{rate=0;if(!p||!s.alive)s.terminate();else{s.alive=false;s.ping()}},10000)
 s.alive=true;s.on('pong',()=>s.alive=true)
 s.on('error',()=>s.terminate())
 function leave(){
  closed=true
  clearInterval(limit)
  if(!p)return
  r.people=r.people.filter(e=>e!==p)
  if(!r.people.length)rooms.delete(r.code)
  else if(r.phase==='race'&&r.people.length<2)reset(r)
  else lobby(r)
  p=null
 }
 s.on('close',leave)
 s.on('message',bytes=>{
  if(closed)return
  if(++rate>1300)return s.terminate()
  let m;try{m=JSON.parse(bytes)}catch{return}
  if(!m||typeof m!=='object')return
  if(m.op==='leave'){leave();s.close();return}
  if(m.op==='ping')return send(s,{op:'pong',time:m.time})
  if(!p){
   if(m.op!=='join'||typeof m.room!=='string'||!/^[-_a-zA-Z0-9]{6,160}$/.test(m.room))return deny('Sala inválida')
   r=rooms.get(m.room)
   if(!r){
    if(rooms.size>=600)return deny('Servidor lleno')
    r={people:[],mode:m.mode===2?2:1,id:routes[m.id|0]?m.id|0:0,phase:'lobby',code:m.room}
    rooms.set(m.room,r)
   }
   if(r.people.length>=6)return deny('Sala completa · 6 pilotos')
   if(r.phase!=='lobby')return deny('En carrera · volvé a entrar al terminar')
   const slot=[0,1,2,3,4,5].find(i=>!r.people.some(e=>e.slot===i))
   p={name:String(m.name||'').replace(/[^\p{L}\p{N} ._-]/gu,'').slice(0,14).trim()||'Piloto '+(slot+1),slot,manual:!!m.manual,socket:s}
   r.people.push(p);send(s,{op:'hello',slot});return lobby(r)
  }
  if(m.op==='input'&&r.phase==='race'&&Number.isSafeInteger(m.seq)&&m.seq>p.seq){
   p.keys=m.keys&31;p.seq=m.seq;p.last=performance.now()
   if([-1,1,2].includes(m.change))p.change=m.change
  }
  if(p!==r.people[0])return
  if(r.phase==='results'&&m.op==='again')return reset(r)
  if(r.phase!=='lobby')return
  if(m.op==='config'){
   if(m.mode===1||m.mode===2)r.mode=m.mode
   if(Number.isInteger(m.id)&&routes[m.id])r.id=m.id
   lobby(r)
  }
  if(m.op==='start'&&r.people.length>=2){
   r.phase='race';r.t=course(r.id,true);r.tick=-180;r.end=60*240
   r.people.forEach((e,i)=>Object.assign(e,{c:spawn(r.t,i,e.manual,r.mode===2),seq:0,keys:0,change:0}))
   lobby(r);frame(r)
  }
 })
})
let then=performance.now()
setInterval(()=>{
 const now=performance.now()
 then=Math.max(then,now-250)
 while(now-then>=dt*1000){
  then+=dt*1000
  for(const r of rooms.values()){
   if(r.phase!=='race')continue
   const ps=r.people
   if(++r.tick>0){
    for(const p of ps){
     drive(r.t,p.c,now-p.last<450?p.keys:0,p.change,r.tick*dt);p.change=0
     if(p.c.done)r.end=Math.min(r.end,r.tick+60*45)
    }
    if(r.mode===2){
     for(let i=1;i<ps.length;i++)for(let j=0;j<i;j++)contact(ps[i].c,ps[j].c)
     for(const p of ps)constrain(r.t,p.c)
    }
    if(ps.every(e=>e.c.done)||r.tick>=r.end){frame(r);r.phase='results';lobby(r);continue}
   }
   if(r.tick%3===0)frame(r)
  }
 }
},8)
server.listen(process.env.PORT||4336)
