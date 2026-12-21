import {angle} from './physics.js'
import {randomSeries} from './pixel-art.js'

// Negative ink values encode a material and two UV bytes for Especial.
// Positive values keep the existing RGB path for gates, buildings and cars' trails.
function panel(out,points,tag){
 const code=tag<<16
 for(const i of [0,1,2,0,2,3])out.push(...points[i],~(code|(i===1||i===2?65280:0)|(i>=2?255:0)))
}
function sprite(out,x,z,height,id){
 const root=[x,height,z]
 panel(out,[root,root,root,root],id+32)
}
export function pixelCar(out,c,a,slot){
 const view=Math.round((c.a-a)*32/Math.PI)&63
 sprite(out,c.x,c.z,64/12+8*slot,64+view)
}

export function pixelStage(t,out,box,building){
 const rand=randomSeries(779+t.id*53),{w,id,n,at}=t
 const snow=id===2,desert=id===0
 const point=(p,d,y=0)=>[p.x+d*p.dx,y,p.z+d*p.dz]
 const ground=(x,z,w,h,y,tag)=>panel(out,[[x-w,y,z-h],[x+w,y,z-h],[x+w,y,z+h],[x-w,y,z+h]],tag)
 ground(150,70,500,420,-.09,1)
 const clear=(x,z,dist)=>!t.track.some(p=>(p.x-x)**2+(p.z-z)**2<dist*dist)
 function plant(x,z,h,k){
  const rock=k>=22&&k<=26
  ground(x+h*.13,z-h*.12,h*(rock?.47:.36),h*.28,-.045,2)
  sprite(out,x,z,h,k)
 }
 for(let i=0;i<n;i++){
  const p=at(i),q=at(i+1),bend=angle(at(i+5).a-at(i-5).a)
  const strip=(a,b,h,k)=>{
   const pts=[point(p,a,h),point(p,b,h),point(q,b,h),point(q,a,h)]
   if(k<5)panel(out,pts,k)
   else for(const j of [0,1,2,0,2,3])out.push(...pts[j],k)
  }
  const r=w/.72
  strip(-r,r,0,p.paved?4:3)
  if(p.paved&&i%4<2)strip(-.07,.07,.015,0xf6e6b9)
  for(const d of [-1,1]){
   if(p.paved){
    strip(d*(w-.23),d*(w-.13),.02,0xd8d7b8)
    strip(d*w,d*(w+.34),.02,i%4<2?0xed4e31:0xfff1cf)
   }
   if(i%3===0&&bend*d<-.22){
    const [x,,z]=point(p,d*(p.edge+1.56))
    sprite(out,x,z,2.32,d<0?35:36)
    ground(x+.2,z-.3,.85,.35,-.042,2)
   }else if(i%6===0||i%3===0&&snow){
    const [x,,z]=point(p,d*(p.edge+.24))
    box(x,0,z,.18,.89,.19,0xffefca,p.a)
    box(x,.59,z,.19,.21,.21,0xd23926,p.a)
   }
   if(p.paved&&i%5===0){
    const [x,,z]=point(p,d*(p.edge+6.3))
    if(clear(x,z,w+5.5)){
     building(x,z,2+rand()*1.94,p.a)
     ground(x+1,z-1,5.7,5.6,-.042,2)
    }
   }
   for(let k=0;k<3;k++){
    if(rand()<.39)continue
    const u=rand()*2-1
    const [x,,z]=point(p,d*(p.edge+.95+k*1.2+rand()*1.2))
    const type=rand()<.41?(snow?24:desert?25:22+Math.floor(rand()*2)):desert||rand()<.51?32+i%3:27+i%4
    if(!p.paved||k>0)plant(x+u*p.dz,z-u*p.dx,.54+rand()*1.16,type)
   }
   // Preserve gaps at the verge and let groves thicken further from the road.
   for(let layer=0;layer<8;layer++){
    const distance=6.2+layer*3+rand()*2.9
    if(rand()>(desert?.25:p.paved?.31:layer<2?.55:.79))continue
    const [x,,z]=point(p,d*(w+distance))
    if(!clear(x,z,w+5.9)||p.paved&&layer<3)continue
    let k,h=3+rand()*(layer===0?1.25:3.8)
    if(desert){
     k=[31,37,25,25,38,39,40,32][Math.floor(rand()*8)]
     if(k===31||k===25)h*=.72
     if(k===37||k===32)h*=.46
    }else if(snow)k=10+i%4
    else k=rand()<(p.paved?.83:.26)?14+i%8:5+i%5
    if(layer>=2&&!desert)ground(x,z,h*.86,h*.88,-.067,6)
    plant(x,z,h,k)
   }
  }
 }
}
