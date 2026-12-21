import {clamp} from "./physics.js"
// A relief print, generated only on resize. The live route is a separate SVG.
export function relief(canvas){
 const scale=Math.min(1920/Math.max(1,innerWidth),1920/Math.max(1,innerHeight),devicePixelRatio)
 const W=Math.max(1,Math.ceil(innerWidth*scale)),H=Math.max(1,Math.ceil(innerHeight*scale))
 if(canvas.width===W&&canvas.height===H)return
 canvas.width=W;canvas.height=H
 const ctx=canvas.getContext('2d')
 let seed=714
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const grid=Float32Array.from({length:65536},rand)
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),p=(i+j*256)&65535
  const u=x-i,v=y-j,s=u*u*(3-2*u),t=v*v*(3-2*v)
  return (grid[p]*(1-s)+grid[(p+1)&65535]*s)*(1-t)+(grid[(p+256)&65535]*(1-s)+grid[(p+257)&65535]*s)*t
 }
 const data=ctx.createImageData(W,H),prev=new Float32Array(W),d=data.data
 for(let y=0,j=0;y<H;y++){
  let left=0
  for(let x=0;x<W;x++,j+=4){
   const a=x*7/W,b=y*7/W
   const h=noise(a,b)*.54+noise(a*2.7,b*2.7)*.24+noise(a*6,b*6)*.115+noise(a*13,b*13)*.05+noise(a*29,b*29)*.019+noise(a*65,b*65)*.008
   const slope=(left-h)*.6+(prev[x]-h)
   const n=h*26,contour=Math.max(0,1-Math.abs(n-Math.round(n))/(.025+Math.min(.18,Math.abs(slope)*20)))
   const water=h<.278
   const light=clamp(7+(h-.4)*27+slope*1350+(rand()-.5)*9+contour*(Math.round(n)%4?19:35),-4,54)
   const mask=Math.min(1,.13+x/W*1.9)
   d[j]=10+light*.56*mask;d[j+1]=19+(light+(water?17:0))*mask;d[j+2]=32+(light*1.25+(water?20:0))*mask;d[j+3]=255
   prev[x]=left=h
  }
 }
 ctx.putImageData(data,0,0)
 const unit=W/18
 ctx.strokeStyle='#94c4e21a';ctx.lineWidth=1;ctx.beginPath()
 for(let x=unit/2;x<W;x+=unit){
  ctx.moveTo(x,0);ctx.lineTo(x,H)
  for(let y=H/2%unit;y<H;y+=unit){
   ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3)
  }
 }
 for(let y=H/2%unit;y<H;y+=unit){ctx.moveTo(0,y);ctx.lineTo(W,y)}
 ctx.stroke()
}

export function navigatorMap(){
 const route=document.querySelector('#journey'), marker=document.querySelector('#tracker')
 const trace=document.querySelector('#trace'), length=route.getTotalLength()
 let sx=1,sy=1
 new ResizeObserver(([{contentRect:r}])=>{
  if(!r.width||!r.height)return
  const size=clamp(Math.min(r.width/1000,r.height/800),.51,1.55)
  sx=size*1000/r.width;sy=size*800/r.height
 }).observe(marker.ownerSVGElement)
 const points=Array.from({length:1001},(_,i)=>route.getPointAtLength(length*i/1000))
 return progress=>{
  const loc=progress*1000,i=Math.min(999,Math.floor(loc)),p=points[i],q=points[i+1]
  const x=p.x+(loc-i)*(q.x-p.x),y=p.y+(loc-i)*(q.y-p.y)
  marker.setAttribute('transform','translate('+x+' '+y+') scale('+sx+' '+sy+')')
  trace.setAttribute('stroke-dashoffset',1-progress)
 }
}
