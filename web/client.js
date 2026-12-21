import {preserveBoardAlpha} from './board-alpha.js'
import {drawBoard} from './board.js'
import {followRival} from './remote.js'
import {preview} from './demo.js'
import {navigatorMap,relief} from './atlas.js'
import {DiscordSDK} from '@discord/embedded-app-sdk'
import {course,spawn,drive,angle,dt,weather,routes,clamp} from './physics.js'
import {loadTrack,draw,colors,hex} from './scene.js'
import {motor,sound,ping} from './sound.js'
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search)
const embedded=query.has('frame_id'),sid=query.get('instance_id')
let discord
if(embedded){
 try{
  discord=new DiscordSDK(location.hostname.split('.')[0],{disableConsoleLogOverride:true})
  discord.ready().then(()=>document.body.dataset.discord='ready')
 }catch{}
}
let invited=location.hash.startsWith('#sala=')&&/^[a-f0-9]{32}$/.test(location.hash.slice(6))
const code=embedded?'dc-'+sid:invited?location.hash.slice(6):Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
const storage=(k,v)=>{try{if(v!==undefined)localStorage.setItem('rr-'+k,v);return localStorage.getItem('rr-'+k)}catch{}}
let sfx=storage('audio')!=='0',manual=storage('box')==='1',mode=invited||embedded?2:0,id=2,t,cars={},serverCars={},me=0,players=[],phase='menu',ready=false,ws,paused=false,tick=0,keys=0,change=0,seq=0,pending=[],acc=0,previous=performance.now(),notice,light=0,connected=false
const previewPixels=query.get('estilo')==='pixel'
let pixel=previewPixels||storage('pixel')==='1',unity
// Integer browser scaling keeps the pixel grid crisp without affecting the HUD.
function resolution(){
 const enabled=pixel&&!document.body.classList.contains('tour')
 const block=enabled?clamp(Math.round(Math.min(innerWidth,innerHeight)/310),1,8):1
 if(unity)unity.Module.devicePixelRatio=Math.min(devicePixelRatio,1)/block
 $('game').classList.toggle('pixel',enabled)
}
addEventListener('resize',resolution)
if(previewPixels&&!embedded&&!invited)id=3
function showStyle(){
 $('style').setAttribute('aria-pressed',String(pixel))
 $('styleLabel').textContent=pixel?'Pixel art':'Low poly'
 $('style').title='Estilo de carrera · Cambiar a '+(pixel?'low poly':'pixel art')+' (V)'
}
function switchStyle(){
 pixel=!pixel
 storage('pixel',Number(pixel))
 resolution()
 showStyle()
}
$('style').onclick=switchStyle
showStyle()
const host=()=>players[0]?.slot===me
const modes=['Individual','Contrarreloj','Carrera en grupo']
const descriptions=['Superá tu récord personal','Fantasmas · sin contacto','Largada en grilla · con choques']
const icons=['<path d="M3 21V3m0 1q5-3 9 0t9 0v11q-4 3-9 0t-9 0"/>','<circle cx="12" cy="14" r="8"/><path d="M10 2h4M12 6V2m6 6 2-2m-8 8 3-4"/>','<path d="M3 18v-6l3-6h12l3 6v6H3zm0-6h18M6 15h2m8 0h2M6 18v2m12-2v2M1 9h3m16 0h3"/>']
const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'
const clock=sec=>new Date(Math.max(0,sec*1000)).toISOString().slice(14,23)
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))}
const toast=msg=>{clearTimeout(notice);$('toast').textContent=msg;$('toast').hidden=false;notice=setTimeout(()=>$('toast').hidden=true,3500)}
const name=slot=>players.find(p=>p.slot===+slot)?.name||'Piloto'
const best=()=>storage('best'+id)
$('nick').value=storage('nick')||'Piloto '+Math.floor(Math.random()*90+10)
function speaker(){
 $('audio').innerHTML=svg('<path d="M3 9h4l5-5v16l-5-5H3Z"/>'+(sfx?'<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>'))
}
speaker()
$('audio').onclick=()=>{sfx=!sfx;storage('audio',+sfx);speaker();sound(sfx);ping()}
function dialog(title,content,buttons){
 $('modal').hidden=false;$('heading').textContent=title;$('content').innerHTML=content;$('buttons').replaceChildren()
 buttons.forEach(([text,fn],i)=>{const b=document.createElement('button');b.textContent=text;if(!i)b.className='cta';b.onclick=()=>{$('modal').hidden=true;fn()};$('buttons').append(b)})
}
const help='<div>Acelerar y frenar <b>W / S</b></div><div>Doblar <b>A / D</b></div><div>Freno de mano <b>Espacio</b></div><div>Bajar / subir marcha <b>Q / E</b></div><div>Volver al camino <b>R</b></div><div>Estilo de carrera <b>V</b></div><p>También podés usar las flechas. Para derrapar, soltá el acelerador, girá y tocá el freno de mano. Acelerá de nuevo y contravolanteá para salir de la curva.</p>'
$('controls').onclick=()=>dialog('Controles',help,[['Entendido',()=>{}]])
let mapTrack,projection,outline
function map(canvas){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 if(mapTrack!==t){
  mapTrack=t
  const xs=t.track.map(p=>p.x),zs=t.track.map(p=>p.z),x0=Math.min(...xs),z0=Math.min(...zs),dx=Math.max(...xs)-x0,dz=Math.max(...zs)-z0,k=Math.min((w-26)/dx,(h-28)/dz)
  projection=p=>[(p.x-x0-dx/2)*k+w/2,h/2-(p.z-z0-dz/2)*k]
  outline=new Path2D()
  for(const p of t.track)outline.lineTo(...projection(p))
  outline.closePath()
 }
 const xy=projection
 ctx.clearRect(0,0,w,h);ctx.lineWidth=7;ctx.strokeStyle='#dfff42';ctx.stroke(outline)
 const dot=(p,r,c)=>{ctx.beginPath();ctx.arc(...xy(p),r,0,7);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#111822';ctx.lineWidth=3;ctx.stroke()}
 dot(t.at(0),8,'#ff5727')
 for(const [j,c] of Object.entries(cars))if(+j!==me)dot(c,9,hex(colors[j]))
 dot(cars[me],12,'#fff6df')
}
const updateMap=navigatorMap()
let advance,previewTime=0,firstBoardFrame
const repaint=()=>{if(document.body.classList.contains('tour'))relief($('relief'))}
repaint();addEventListener('resize',repaint)
const locations=routes.map(([title,surface],i)=>{
 const pin=document.createElement('button')
 pin.className='pin'
 pin.innerHTML=svg('<path fill="currentColor" stroke="none" d="M12 23C8 18 3 13 3 9a9 9 0 1118 0c0 4-5 9-9 14"/><circle cx="12" cy="9" r="3" fill="#162436" stroke="none"/>')+'<div><b>'+title+'</b><small>0'+(i+1)+' / '+surface.split(' · ')[0]+'</small></div>'
 pin.onclick=()=>choose(i-id)
 $('locations').append(pin)
 return pin
})
function track(){
 if(!t||t.id!==id||t.multi!==!!mode){t=course(id,mode>0)}
 if(!document.body.classList.contains('tour')){
  $('game').classList.remove('present')
  firstBoardFrame=0
 }
 document.body.classList.add('tour');resolution();repaint()
 if(!advance||advance.track!==t){advance=preview(t);advance.track=t;previewTime=0}
 cars={[me]:spawn(t,0,false,false)}
 updateMap(advance(cars[me],0))
 locations.forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
 $('trackHead').textContent='TRAMO 0'+(id+1)+' / 04   ·   '+(t.len/1000).toFixed(2).replace('.',',')+' KM'
 $('trackTitle').textContent=routes[id][0];$('terrain').textContent=routes[id][1]
}
function menu(){
 const room=phase==='lobby'
 $('modes').inert=phase==='connecting'
 $('gear').disabled=phase==='connecting'
 $('modal').hidden=true;$('menu').hidden=$('shade').hidden=document.querySelector('header').hidden=false;$('hud').hidden=true
 $('chapter').textContent=room?'02    /    '+modes[mode]:'01    /    COMPETICIÓN'
 $('title').textContent=room?'Sala de pilotos':'Elegí tu modo'
 $('modes').replaceChildren()
 modes.forEach((m,i)=>{
  if(room&&i===0)return
  const b=document.createElement('button');b.className='mode';b.setAttribute('aria-pressed',mode===i)
  b.innerHTML=svg(icons[i])+'<div><b>'+m+'</b><span>'+descriptions[i]+'</span></div><i>'+(i?'2–6':'1')+'</i>'
  b.disabled=room&&!host()&&mode!==i
  b.onclick=()=>{if(room){if(host())send({op:'config',mode:i,id});return}if(!!mode!==!!i){mode=i;track()}mode=i;menu();ping(430)}
  $('modes').append(b)
 })
 $('nick').parentElement.hidden=room
 $('gear').textContent=(manual?'Manual · Q/E':'Automática')+'  ⇄'
 $('prev').disabled=$('next').disabled=phase==='connecting'||(room&&!host())
 locations.forEach(b=>b.disabled=$('next').disabled)
 $('pilots').hidden=!room;$('pilots').replaceChildren()
 if(room){
  for(let i=0;i<6;i++){
   const p=players[i],row=document.createElement('div')
   row.className=p?'':'empty';row.style.setProperty('--paint',p?hex(colors[p.slot]):'#777')
   row.textContent=p?p.name+(p.slot===me?' · vos':''):'Libre'
   if(!i){const s=document.createElement('small');s.textContent='Líder';row.append(s)}
   $('pilots').append(row)
  }
  const invite=document.createElement('button');invite.textContent=embedded?'+ Invitar a la llamada':'+ Copiar enlace de sala';invite.onclick=share;$('pilots').append(invite)
 }
 $('play').disabled=!ready||phase==='connecting'||(room&&(!host()||players.length<2))
 $('play').textContent=!ready?'Cargando motor…':phase==='connecting'?'Conectando…':room?host()?(players.length<2?'Esperando pilotos':'Dar largada'):'Esperando al líder':mode?'Entrar a la sala':'Correr'
 $('under').replaceChildren()
 if(room){
  const leave=document.createElement('button');leave.textContent='← Salir de la sala';leave.onclick=home;leave.style.padding='6px 12px';$('under').append(leave,'   '+players.length+'/6')
 }else $('under').textContent=(t.len/1000).toFixed(2).replace('.',',')+' KM · '+(mode?'Sala compartida':best()?'Récord '+clock(+best()):'1 vuelta · Clima variable')
}
function choose(d){if(phase==='lobby')return send({op:'config',id:(id+d+4)%4,mode});id=(id+d+4)%4;track();menu();ping(575)}
$('prev').onclick=()=>choose(-1);$('next').onclick=()=>choose(1)
$('gear').onclick=()=>{manual=!manual;storage('box',+manual);menu();ping(380)}
async function share(){
 if(embedded){
  try{await discord.commands.openInviteDialog();return}catch{return toast('Usá Invitar desde la actividad en Discord.')}
 }
 try{await navigator.clipboard.writeText(location.href);toast('Enlace de sala copiado')}catch{prompt('Copiá este enlace',location.href)}
}
addEventListener('pagehide',()=>send({op:'leave'}))
function home(){
 if(ws){send({op:'leave'});ws.onclose=ws.onmessage=null;ws.close();ws=null}
 connected=paused=false;me=0;players=[];phase='menu';motor(null);track();menu()
}
function race(){
 document.body.classList.remove('tour');resolution();advance=null
 phase='race';ranking=[];finishLimit=240;tick=-180;light=0;pending=[];seq=0;change=0;keys=0;acc=0;paused=false
 $('menu').hidden=$('shade').hidden=document.querySelector('header').hidden=true;$('hud').hidden=false;$('pause').hidden=!!mode
 $('modal').hidden=true;$('change').hidden=!manual;document.body.classList.toggle('manual',manual)
 $('board').replaceChildren();$('raceInfo').textContent='';$('hint').textContent='WASD / FLECHAS · ESPACIO DERRAPE · R REUBICAR'+(manual?' · Q / E CAMBIOS':'')
 cars={};serverCars={};beforeTick=null
 players.forEach((p,i)=>cars[p.slot]=spawn(t,i,p.manual,mode===2))
 $('game').focus()
}
function sorted(){
 if(mode&&ranking.length)return ranking
 return Object.keys(cars).sort((i,j)=>(cars[i].done||Infinity)-(cars[j].done||Infinity)||cars[j].i-cars[i].i)
}
function result(){
 phase='results';motor(null);ping(890,.5)
 let record=false,c=cars[me]
 if(!mode&&c.done&&(!best()||c.done<+best())){storage('best'+id,c.done);record=true}
 const table=sorted().map((j,k)=>'<div style="--paint:'+hex(colors[j])+'">'+(k+1)+' · '+name(j)+'<b>'+(cars[j].done?clock(cars[j].done):'DNF')+'</b></div>').join('')
 let btns=mode?host()?[['Volver a la sala',()=>send({op:'again'})],['Salir',home]]:[['Salir',home]]:[['Reintentar',race],['Menú',home]]
 dialog(record?'Nuevo récord':!c.done?'Fin del tiempo':mode&&+sorted()[0]===me?'¡Ganaste!':'Clasificación',table+(mode&&!host()?'<p>El líder puede volver a abrir la sala.</p>':''),btns)
}
let rtt=0,received=0
function join(){
 if(embedded&&!sid)return toast('Falta la sesión de Discord. Volvé a abrir la actividad.')
 if(!embedded){history.replaceState(null,'','#sala='+code)}
 phase='connecting';menu()
 let mySlot=0,lastPing=-Infinity
 rtt=0
 const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/race')
 const timeout=setTimeout(()=>{if(s===ws&&!connected){home();toast('La sala no respondió. Probá entrar de nuevo.')}},18000)
 s.onopen=()=>s===ws&&send({op:'join',mode,id,manual,name:$('nick').value.trim(),room:code})
 s.onclose=e=>{if(s!==ws)return;home();toast(e.reason||'Se perdió la conexión. Volvé a entrar a la sala.')}
 s.onmessage=e=>{
  const m=JSON.parse(e.data)
  if(m.op==='pong'){
   const sample=(performance.now()-m.time)/1000
   if(sample>0&&sample<1)rtt=rtt?rtt*.8+sample*.2:sample
   return
  }
  if(m.op==='denied'){home();toast(m.reason);return}
  if(m.op==='hello'){clearTimeout(timeout);mySlot=m.slot;connected=true}
  if(m.op==='room'){
   me=mySlot;id=m.id;mode=m.mode;players=m.players
   if(m.phase==='lobby'){
    if(phase==='race')toast('Se fue el otro piloto. Volvés a la sala.')
    phase='lobby';motor(null);track();menu()
   }else if(m.phase==='race'&&phase!=='race')race()
   else if(m.phase==='results')result()
  }
  if(m.op==='frame'){
   received=performance.now()
   if(received-lastPing>=2000){lastPing=received;send({op:'ping',time:received})}
   tick=m.tick
   ranking=m.cars.slice().sort(({c:a},{c:b})=>(a.done||Infinity)-(b.done||Infinity)||b.i-a.i).map(p=>String(p.slot))
   for(const {c} of m.cars)if(c.done)finishLimit=Math.min(finishLimit,c.done+45)
   const next={}
   for(const {slot,c,seq:ack} of m.cars){
    if(+slot===me){
     pending=pending.filter(x=>x.seq>ack)
     if(tick>0&&!c.done){
      for(const p of pending.slice(-16))drive(t,c,p.keys,p.change,tick*dt)
      const prev=cars[me]
      if(prev&&!c.done&&Math.hypot(prev.x-c.x,prev.z-c.z)<1.8){
       c.x+=(prev.x-c.x)*.64;c.z+=(prev.z-c.z)*.64;c.a+=angle(prev.a-c.a)*.55
      }
     }
    }
    next[slot]=c
   }
   serverCars=next
   const old=cars;cars={}
   for(const [j,c] of Object.entries(next))cars[j]=+j===me?c:(c.done||!old[j]?{...c}:old[j])
  }
 }
}
$('play').onclick=()=>{
 sound(sfx);ping();storage('nick',$('nick').value)
 if(phase==='lobby')return send({op:'start'})
 if(mode)return join()
 players=[{name:$('nick').value.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Piloto',slot:0,manual}];race()
}
$('pause').onclick=()=>{
 if(mode||phase!=='race')return
 paused=true;motor(null);keys=0;dialog('En pausa',help,[['Seguir',()=>paused=false],['Reiniciar',race],['Salir',home]])
}
$('exit').onclick=()=>{if(mode){keys=0;dialog('¿Salir?', '<p>Vas a abandonar esta carrera.</p>',[['Seguir corriendo',()=>{}],['Salir de la sala',home]])}else $('pause').click()}
const codes={KeyW:1,ArrowUp:1,KeyS:2,ArrowDown:2,KeyA:4,ArrowLeft:4,KeyD:8,ArrowRight:8,Space:16}
addEventListener('keydown',e=>{
 if(e.code==='KeyV'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.target.tagName!=='INPUT'&&$('modal').hidden){
  switchStyle()
  if(phase==='race')toast(pixel?'Pixel art':'Low poly')
  return
 }
 if(phase!=='race')return
 if(e.code==='Escape'&&!e.repeat){if(!$('modal').hidden){paused=false;$('modal').hidden=true}else $('exit').click();return}
 if(!$('modal').hidden)return
 if(codes[e.code]){keys|=codes[e.code];e.preventDefault()}
 if(!e.repeat)change=({KeyQ:-1,KeyE:1,KeyR:2})[e.code]||change
})
addEventListener('keyup',e=>keys&=~codes[e.code])
addEventListener('blur',()=>{keys=0;if(phase==='race'&&!mode&&!paused)$('pause').click()})
for(const b of $('touch').querySelectorAll('button')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(b.dataset.k)keys|=+b.dataset.k;else change=+b.dataset.g}
 b.onlostpointercapture=()=>keys&=~b.dataset.k
}
// The simulation stays at 60 Hz. Draw the local car and its camera at
// the display time between completed ticks, including on 120 Hz displays.
let beforeTick=null
function renderCars(){
 const c=cars[me],p=beforeTick
 if(!p||c.done||Math.hypot(c.x-p.x,c.z-p.z)>1.6)return cars
 const f=clamp(acc/dt,0,1)
 const visual={...c,x:p.x+(c.x-p.x)*f,z:p.z+(c.z-p.z)*f,a:p.a+angle(c.a-p.a)*f}
 return {...cars,[me]:visual}
}
function step(){
 if(mode){
  const input={op:'input',seq:++seq,keys,change}
  send(input);pending.push(input);if(pending.length>36)pending.shift()
 }
 tick++
 if(tick>0){
  const {x,z,a}=cars[me]
  beforeTick=change===2?null:{x,z,a}
  drive(t,cars[me],keys,change,tick*dt)
  if(!mode&&(cars[me].done||tick>=60*240))result()
 }
 change=0
}
let ranking=[],finishLimit=240
let lastBoard='',lastMap=0
function hud(sec,now){
 const c=cars[me],order=sorted(),rain=weather(t,sec)
 $('timer').textContent=clock(c.done||sec);$('place').textContent=(mode?(order.indexOf(String(me))+1)+'º / '+order.length+' · ':'')+routes[id][0]
 $('progress').style.width=clamp(c.i/t.n*100,0,100)+'%'
 $('rpm').style.width=c.rpm*100+'%'
 $('shift').textContent=c.vx*Math.sin(c.a)+c.vz*Math.cos(c.a)<-.3?'R':(manual?'M':'A')+c.gear
 $('speed').textContent=Math.round(3.6*Math.hypot(c.vx,c.vz))
 $('weather').textContent=(t.at(c.i).paved?'Asfalto':id===2?'Nieve':'Tierra')+' · '+(rain?(id===2?'Nevada':'Lluvia'):'Seco')
 const lamp=Math.ceil(-sec)
 if(lamp!==light&&lamp>=0){ping(lamp?460:920,.22);light=lamp}
 $('count').textContent=c.done?'¡Meta!':sec<=0?Math.max(1,lamp):sec<.8?'¡Ya!':''
 const left=Math.ceil(finishLimit-sec)
 $('raceInfo').textContent=c.done?'Esperando al resto · '+Math.max(0,left)+' s':left<=45?'Cierre en '+Math.max(0,left)+' s':(c.i>-3&&Math.cos(t.at(c.i).a-c.a)<-.2)||c.i< -14?'Sentido contrario · R para volver':c.off?'Fuera de pista':''
 if(now-lastMap>65){
  map($('route'));lastMap=now
  const board=mode?order.map((j,k)=>'<div class="'+(+j===me?'mine':'')+'" style="--paint:'+hex(colors[j])+'">'+(k+1)+' · '+name(j)+(cars[j].done?' ✓':'')+'</div>').join(''):''
  if(board!==lastBoard||(mode&&!$('board').children.length)){$('board').innerHTML=board;lastBoard=board}
 }
 motor(c.done?null:c,keys&1,rain)
}
let raining=false
function animate(now){
 requestAnimationFrame(animate)
 const delta=clamp((now-previous)/1000,0,.12);previous=now
 const driving=phase==='race'
 if(driving&&!paused){
  acc+=delta
  while(acc>=dt&&phase==='race'){acc-=dt;step()}
  if(mode)for(const [j,d] of Object.entries(serverCars)){
   if(+j===me||!cars[j])continue
   followRival(t,cars[j],d,(now-received)/1000,rtt,delta)
  }
  if(phase==='race')hud(tick*dt,now)
 }
 const menu=!driving&&phase!=='results'
 if(menu&&ready){
  previewTime+=delta
  updateMap(advance(cars[me],delta))
 }
 const sec=menu?previewTime:tick*dt
 if(menu){
  drawBoard(window.rasante,t,cars[me],me,sec,delta)
  // Unity may still present the splash or the last race frame. Wait for
  // a new Unity tick after submitting the board before showing the canvas.
  if(firstBoardFrame===0&&window.rasante.live)firstBoardFrame=window.rasante.live
  else if(firstBoardFrame&&firstBoardFrame!==window.rasante.live){
   $('game').classList.add('present')
   firstBoardFrame=undefined
  }
 }else{
  if(window.rasante.frame[45])loadTrack(t,pixel)
  else if(!!window.rasante.frame[52]!==pixel)loadTrack(t,pixel,true)
  draw(t,renderCars(),me,sec,paused?0:delta,false)
 }
 const rain=$('rain'),ctx=rain.getContext('2d')
 if(rain.width!==innerWidth||rain.height!==innerHeight){rain.width=innerWidth;rain.height=innerHeight}
 const wet=weather(t,sec)
 if(wet||raining)ctx.clearRect(0,0,innerWidth,innerHeight)
 raining=wet
 if(wet){
  ctx.beginPath();ctx.strokeStyle='#effaff77';ctx.lineWidth=id===2?3:1.25
  for(let i=0;i<240;i++){
   const x=(i*193.41+now*.19)%innerWidth,y=(i*827.17+now*(id===2?.17:.77))%innerHeight
   ctx.moveTo(x,y);ctx.lineTo(x+(id===2?1:4),y+(id===2?2:13))
  }
  ctx.stroke()
 }
 if(!ready&&window.rasante.live){
  ready=true;$('status').textContent=embedded?'DISCORD  /  EN LÍNEA':'WEB  /  V. 0.1';menuReady()
 }
}
function menuReady(){menu();if(invited)join()}
track();menu();requestAnimationFrame(animate)
const loader=document.createElement('script')
loader.src='/Build/Rally.loader.js'
loader.onerror=()=>toast('No cargó el motor. Recargá la página.')
loader.onload=async()=>{
 try{
  unity=await window.createUnityInstance($('game'),{dataUrl:'/Build/Rally.data.gz',frameworkUrl:'/Build/Rally.framework.js.gz',codeUrl:'/Build/Rally.wasm.gz',companyName:'Rasante',productName:'Rasante Rally',productVersion:'0.1',webglContextAttributes:{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:2},devicePixelRatio:Math.min(devicePixelRatio,1)},p=>{if(!ready)$('play').textContent='Cargando · '+Math.round(p*100)+'%'})
  const canvas=$('game')
  preserveBoardAlpha(canvas.getContext('webgl2'),window.rasante.frame)
  firstBoardFrame=0
 }catch(e){console.error(e);$('play').textContent='Recargá con WebGL 2 habilitado'}
}
document.head.append(loader)
