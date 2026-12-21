// Menu only. Unity draws these meshes with Maqueta, while scene.js and
// Pintura continue to render races with their original camera and palette.
import {height,attitude,lift} from './height.js'
import {weather,clamp,angle} from './physics.js'
const {sin,cos,PI,abs,random,hypot}=Math
const dark=0x172337,black=0x141923,white=0xfff8df,red=0xed3e25
const shade=(c,l)=>Math.min(255,(c>>16)*l)<<16|Math.min(255,((c>>8)&255)*l)<<8|Math.min(255,(c&255)*l)
let out=[]
function tri(a,b,c,k){out.push(...a,k,...b,k,...c,k)}
function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k)}
function box(x,y,z,w,h,l,c,a=0){
 const dx=cos(a),dz=-sin(a)
 const p=(i,j,k)=>[x+dx*i*w-dz*k*l,y+h*j,z+dz*i*w+dx*k*l]
 const q=[p(-.5,0,-.5),p(.5,0,-.5),p(.5,0,.5),p(-.5,0,.5)]
 const r=q.map(([x,y,z])=>[x,y+h,z])
 quad(...r,c)
 for(let i=0;i<4;i++){let j=(i+1)%4;quad(q[i],q[j],r[j],r[i],shade(c,[.87,.63,.67,.92][i]))}
}
function cone(x,y,z,r,h,c,n=6,rt=0,rz=1){
 let a=[x+r,y,z],b=[x+r*rt,y+h,z]
 for(let i=1;i<=n;i++){
  const u=i*PI*2/n,s=cos(u)*r,t=sin(u)*r*rz
  const m=[x+s,y,z+t],v=[x+s*rt,y+h,z+t*rt],k=shade(c,.83-.2*cos(u-.34))
  tri(a,m,v,k);if(rt)tri(a,v,b,k)
  a=m;b=v
 }
 if(rt)for(let i=1;i<=n;i++){
  const p=j=>[x+cos(2*PI*j/n)*r*rt,y+h,z+sin(2*PI*j/n)*r*rt*rz]
  tri([x,y+h,z],p(i),p(i+1),shade(c,1.04))
 }
}
const palettes=[
 [0xf99f65,0xf5b474,0xd98650,0xbe674a,0x984e3e,0x77923d],
 [0xaab477,0xcb9965,0xa9845a,0x748152,0x62654d,0x41725f],
 [0xe2eff4,0xf3faff,0xc0d3e2,0xa8bccd,0x839ab6,0x184559],
 [0x8faa53,0xd79e63,0xbc864b,0x687c44,0x526739,0x1e6749]
]
// Retain the root of each prop so the preview can show a complete silhouette.
let props=[],chunks,region
function world(t){
 props=[]
 out=[]
 let seed=t.id*83+435,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const [grass,road,edge,patch,shadow,leaf]=palettes[t.id],w=t.w
 const path=(i,d,y=0)=>{const p=t.at(i);return [p.x+d*p.dx,y,p.z+d*p.dz]}
 // Only tessellate near the road. Distant ground fills the edges of wide displays.
 const cells=new Set()
 for(let k=0;k<t.n;k+=3){
  const p=t.at(k)
  for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++)
   cells.add((Math.floor(p.x/4)+a)*1000+Math.floor(p.z/4)+b+500)
 }
 for(const cell of cells){
  const x=Math.floor(cell/1000)*4,z=(cell-Math.floor(cell/1000)*1000-500)*4
  const soil=(u,v)=>[x+u,-.164,z+v]
  const tone=.98+.056*rnd()+.028*sin(x*.33+z*.16)
  quad(soil(0,0),soil(0,4),soil(4,4),soil(4,0),~shade(grass,tone))
  if(rnd()<.6){
   const u=rnd()*2,v=rnd()*2
   tri(soil(u,v).map((n,i)=>i===1?-.126:n),[x+u+2.7,-.126,z+v+.5],[x+u+.8,-.126,z+v+1.5],~shade(grass,tone*.937))
  }
 }
 const city=p=>p.paved
 // Layered sandstone with sloping shoulders, a sunlit lip and shaded fissures.
 function sandstone(x,z,s){
  const n=7,rot=rnd()*PI
  const radii=Array.from({length:n},()=>.76+.37*rnd())
  const point=(i,r,y)=>{
   const k=i%n,a=rot+k*2*PI/n,b=r*s*radii[k]
   return [x+b*cos(a)+y*.11,y*s+.06*s*sin(a*2),z+b*sin(a)*.78]
  }
  const layers=[[1.48,-.32],[1.35,.6],[1.21,.68],[1.17,1.19],[.95,1.43]]
  for(let i=0;i<n;i++){
   const sun=.89+.23*cos(rot+i*2*PI/n+.3)
   for(let j=0;j<4;j++){
    const band=shade([0xbc593b,0xff9a57,0xd76743,0xff9c5a][j],sun)
    const a=point(i,...layers[j]),b=point(i+1,...layers[j]),c=point(i+1,...layers[j+1]),d=point(i,...layers[j+1])
    tri(a,b,c,band);tri(a,c,d,shade(band,.96))
   }
   tri(point(i,.95,1.43),point(i+1,.95,1.43),[x+.13*s,s*1.5,z],shade(0xffab68,.96+.05*rnd()))
  }
 }
 function tuft(x,z,s){
  for(let g=-4;g<=4;g++){
   const u=g*.094*s,v=.26*sin(g*5)*s
   const top=[x+u*1.83,(.3+rnd()*.5)*s,z+v*1.7]
   tri([x+u,-.19,z+v],[x+u+.14*s,-.19,z+v+.13],top,g%2?0x98542f:0x765136)
   tri([x+u,.01,z+v],[x+u+.07*s,.02,z+v+.04],top,g%2?0xffda78:0xedad53)
  }
 }
 function cactus(x,z,s,k){
  function stalk(X,Y,h,r){
   cone(X,Y,z,r,h,k,8,.93)
   cone(X,Y+h,z,r*.94,.17*s,shade(k,1.23),8,.43)
   for(const d of [-1,1]){
    box(X+r*.42*d,Y,z-r*.84,r*.18,h,r*.12,d<0?0xbac45a:0x405531)
    box(X+r*.42*d,Y,z+r*.84,r*.18,h,r*.12,d<0?0xc6ce68:0x475c31)
   }
  }
  stalk(x,-.2,s*2.65+.2,.225*s)
  for(const d of [-1,1]){
   const y=s*(.67+rnd()*.63)
   box(x+d*.30*s,y,z,.67*s,.25*s,.25*s,k)
   stalk(x+d*.6*s,y,.44*s+rnd()*.58*s,.135*s)
  }
 }
 function tree(x,z,s){
  const k=shade(leaf,.72+.62*rnd())
  if(t.id===0){
   if(rnd()<.46)cactus(x,z,s*.74,k)
   else{
    sandstone(x,z,s*1.24)
    sandstone(x+.91*s,z-.84*s,s*.58)
   }
  }else{
   box(x,0,z,.44,s*1.12,.44,0x694d39)
   if(t.id===1)cone(x,s*.8,z,s*1.35,s*2,k,7,.57)
   else for(let j=0;j<3;j++){
    const y=s*(.42+j*.97),r=s*(1.42-.26*j)
    // Overlapping boughs with stepped snow caps, lit from the left.
    const crown=[0xf0f9ff,0xd8ebf9,0x9cb5d2,0xb1c8de,0xecfaff,0xffffff,0xf5fbff,0xd7e7ef]
    const branch=(l,scale,h)=>{
     const a=l*PI/4+j*.52
     return [x+r*scale*cos(a),y+s*h,z+r*scale*sin(a)]
    }
    for(let l=0;l<8;l++){
     const drop=n=>n%2?.31:0
     const tip=n=>branch(n,1,drop(n)),cap=n=>branch(n,.94,drop(n)+.33)
     tri(tip(l),tip(l+1),[x,y+s*2,z],shade(k,.72+.47*cos(l*PI/4+j*.52)))
     if(t.id===2)tri(cap(l),cap(l+1),[x,y+s*2.12,z],crown[(l+j)%8])
    }
   }
  }
 }
 function building(x,z,s,a){
  let h=s*1.7,c=[0xf1bb83,0xd9e6d1,0xb38375,0x7297a0,0xf0cb85][Math.floor(rnd()*5)]
  box(x,0,z,8,h,7,c,a);box(x,h,z,8.3,.28,7.35,0x455463,a)
  box(x,h+.28,z,7.5,.08,6.5,0x8e9da0,a)
  box(x,h+.37,z,2,.6,2,0xd6d8cf,a)
  for(let d of [-1,1])for(let y=1;y<h-1;y+=2.2){
   box(x+d*cos(a)*4,y,z-d*sin(a)*4,.07,1.05,5.9,0x304d64,a)
   for(let j of [-1,1])box(x+4*d*cos(a)+j*sin(a),y,z-4*d*sin(a)+j*cos(a),.1,1.05,.2,c,a)
  }
 }
 for(let i=0;i<t.n;i++){
  const p=t.at(i),q=t.at(i+1),asphalt=p.paved
  const strip=(l,r,y,c)=>quad(path(i,l,y),path(i,r,y),path(i+1,r,y),path(i+1,l,y),c)
  const surface=asphalt?0x545f72:road
  for(let lane=-5;lane<5;lane++){
   const tone=.98+.022*cos(lane*.98)+.015*sin(.26*i+lane)+.012*rnd()
   strip(lane*w/5,(lane+1)*w/5,0,~shade(surface,tone))
  }
  for(const d of [-1,1]){
   strip(w*d,(w+1.1)*d,-.01,~shade(asphalt?0x939499:edge,1.07))
   strip((w+1.1)*d,(w+3)*d,-.017,~(asphalt?0x88939c:edge))
  }
  if(asphalt&&i%4<2)strip(-.08,.08,.016,white)
  for(const d of [-1,1]){
   let e=w*d
   if(asphalt||t.id===3&&abs(angle(q.a-p.a))>.025)strip(e,e-d*.38,.025,i%4<2?white:red)
   else{
    strip(e,e-.18*d,.024,~shade(road,.89))
    if(t.id===0){
     // Scuffed shoulder, feathered toward the racing line.
     const dust=(j,q)=>path(j,e-d*q,.026)
     const k=rnd()
     quad(dust(i,0),dust(i,.25+.49*k),dust(i+1,.13+k*.31),dust(i+1,0),~0xe39657)
     for(let u=0;u<5;u++){
      const x=rnd()*2.2,u0=.04+rnd()*.085
      tri(dust(i,x),dust(i,x+u0),dust(i+1,x+.23),~(u%2?0xec9d61:0xffc782))
     }
    }
   }
   if(!asphalt){
    for(let f of [1.15,3.38]){
     const band=(j,u)=>path(j,(f+.19*sin(.15*j)+.11*cos(.132*j+f)+u)*d,.026)
     const groove=(l,r,k)=>quad(band(i,l),band(i,r),band(i+1,r),band(i+1,l),~shade(road,k))
     groove(-.24,-.17,.97)
     groove(-.17,.03,.89+.024*rnd())
     groove(.03,.11,.79)
     groove(.11,.24,.94+.03*rnd())
    }
    for(let j=0;j<9;j++){
     const [x,,z]=path(i,d*rnd()*w),r=.035+rnd()*.13
     tri([x,.022,z],[x+r,.022,z+.23],[x+r,.022,z-.24],shade(road,.76+rnd()*.43))
    }
   }
   const bend=angle(t.at(i+5).a-t.at(i-5).a)
   if(bend*d<-.21||asphalt||t.id===2||t.id===0||i<13||i>t.n-15){
    const [x,,z]=path(i,e+d*(asphalt?1.55:2.73))
    // Consecutive panels share end vertices on bends and grades.
    const post=(j,b,h)=>path(j,e+d*((asphalt?1.55:2.73)+b),h)
    const paint=i%4<2?0xef492e:0xfff5dc
    quad(post(i,-.26,.58),post(i,.26,.58),post(i+1,.26,.58),post(i+1,-.26,.58),paint)
    for(const side of [-.26,.26]){
     const face=(lo,hi,k)=>quad(post(i,side,lo),post(i,side,hi),post(i+1,side,hi),post(i+1,side,lo),shade(paint,k))
     face(-.19,.06,.51);face(.06,.52,side*d<0?.83:.71);face(.52,.58,1.13)
    }
    if(i%4===0||i%4===3) {
     const j=i%4===0?i:i+1
     quad(post(j,-.26,0),post(j,-.26,.58),post(j,.26,.58),post(j,.26,0),shade(paint,.69))
    }
    if(i%6===0){
     const [px,,pz]=path(i,e+d*1.11)
     box(px,0,pz,.135,.88,.135,white,p.a)
     box(px,.62,pz,.14,.16,.14,red,p.a)
    }
    if(i%4===0&&bend*d<-.21){
     box(x,.18,z,.12,1.6,.12,black)
     box(x,1.13,z,1.48,1.37,.105,black,p.a)
     box(x,1.185,z,1.37,1.25,.118,0xffbd35,p.a)
     box(x,1.23,z,1.27,1.16,.128,dark,p.a)
     quad([x-.18,.013,z-.12],[x+.12,.013,z+.14],[x+1.8,.013,z+.74],[x+2.13,.013,z+.61],shadow)
     for(let k of [-1,1]){
      const X=(u,y)=>[x+u*p.dx-.084*sin(p.a),y,z+u*p.dz-.084*cos(p.a)]
      quad(X(.45*d,1.8+k*.4),X(-.1*d,1.8+k*.4),X(-.55*d,1.8),X(0,1.8),0xfdea3e)
     }
    }
   }else if(i%5===0){
    const [x,,z]=path(i,e+d*.83);box(x,0,z,.18,.95,.18,white);box(x,.69,z,.19,.17,.19,red)
   }
   if(i%2===0||t.id===0){
    const [x,,z]=path(i,e+d*(3.2+rnd()*3.7))
    if(t.id===0){
     tuft(x,z,.8+rnd()*.63)
     if(rnd()<.51)sandstone(x+1.1,z,.22+rnd()*.43)
    }else cone(x,-.1,z,.24+rnd()*.63,.29+rnd()*.49,t.id===2?0x9ab4c4:rnd()>.5?leaf:patch,5,.35)
   }
   for(let layer=0;layer<3;layer++){
    if(city(p)?i%5!==0:rnd()>(layer===0?.75:.32))continue
    let [x,,z]=path(i,d*(w+4.6+layer*8+(asphalt?4:rnd()*5.5)))
    if(t.track.some(v=>(x-v.x)**2+(z-v.z)**2<(w+(city(p)?7.3:4.4))**2))continue
    const start=out.length
    let s=.76+rnd()*(layer===0?1.13:1.5)
    if(city(p)&&rnd()<.9){s=1.76+rnd()*1.37;building(x,z,s,p.a)}
    else tree(x,z,s)
    const r=s*(t.id===0?.85:1)
    quad([x-r,-.052,z-r*.52],[x+r,-.052,z-r*.84],[x+r*2.6,-.052,z+r*.09],[x+r*1.77,-.052,z+r*1.11],shadow)
    tri([x-r,-.052,z-r*.52],[x+r*1.77,-.052,z+r*1.11],[x-.35*r,-.052,z+r*.82],shadow)
    props.push({x,z,city:city(p),verts:new Float32Array(out.splice(start))})
   }
  }
 }
 const a=t.at(0).a
 for(let j=-6;j<6;j++)for(let k=0;k<2;k++){
  const u=j*w/6,v=k*.58
  box(u*cos(a)+v*sin(a),.023,v*cos(a)-u*sin(a),w/6,.02,.59,(j+k)%2?white:black,a)
 }
 for(let s of [-1,1]){
  const [x,,z]=path(0,(w+.55)*s)
  box(x,0,z,.66,4.8,.68,dark,a)
  box(x,1,z,.73,2.4,.72,red,a)
  for(let i=-9;i<12;i+=3){
   const [x,,z]=path(i,s*(w+4.7))
   box(x,0,z,.11,4,.11,white)
   box(x,2.8,z,.12,1.17,1.81,i%2?red:dark,a)
   box(x,3.21,z,.13,.23,1.83,white,a)
  }
 }
 box(0,4.48,0,2*w+1.85,1.04,.63,dark,a)
 for(let i=-5;i<=5;i++)box(i*.59*cos(a),4.61,-i*.59*sin(a),.42,.78,.65,i%2?white:red,a)
 lift(out,t.id)
 return new Float32Array(out)
}
// Exposed rock and soil follow the elevation at the two near faces.
// Adapt the bottom to the camera so the plinth stays level as the car climbs.
function plinth(t,f){
 const [x,z,a]=f,r=f[45]-.012
 const skin=[0xea9056,0x798995,0xd9eefb,0x8fba62][t.id]
 const strata=[skin,0x935537,0x663834,0x854a32,0x422e33,0x243145]
 const n=52,base=f[44]-r*.25
 for(const d of [-1,1]){
  function section(k){
   const u=k/n*r*d,v=k/n*r-r
   const X=x+u*cos(a)+v*sin(a),Z=z-u*sin(a)+v*cos(a)
   const h=height(t.id,X,Z),ridge=.18*sin(k*.23)+.11*sin(k*.51)
   const depth=Math.max(1,h-base)
   return [.012,-.32,-.31*depth+ridge,-.38*depth+ridge,-.66*depth+ridge*.65,-depth+.34,-depth].map(y=>[X,y+h,Z])
  }
  let prev=section(0)
  for(let i=1;i<=n;i++){
   const curr=section(i)
   for(let j=0;j<strata.length;j++){
    const c=shade(strata[j],(d<0?1.08:.73)*(j===0||j===5?1:.94+.07*sin(i*38+j*11)))
    quad(prev[j],prev[j+1],curr[j+1],curr[j],j>0&&j<5?~c:c)
   }
   prev=curr
  }
 }
}

let smoke=[],marks=[],last={},cam,wet=0
function prepare(t){
 const mesh=world(t)
 // Cache geometry by spatial cell instead of uploading a kilometre of
 // roadside scenery to the GPU at once.
 chunks=new Map()
 function bucket(x,z){
  const u=Math.floor(x/16),v=Math.floor(z/16),key=u*1000+v
  if(!chunks.has(key))chunks.set(key,{x:u*16+8,z:v*16+8,land:[],details:[]})
  return chunks.get(key)
 }
 for(let i=0;i<mesh.length;i+=12){
  const cell=bucket(mesh[i],mesh[i+2])
  for(let k=i;k<i+12;k++)cell.land.push(mesh[k])
 }
 for(const p of props)bucket(p.x,p.z).details.push(p)
 for(const cell of chunks.values())cell.land=new Float32Array(cell.land)
 region=null;out=[];cam=null;last={};smoke=[];marks=[]
}

function nearby(rr,player){
 if(region&&hypot(player.x-region.x,player.z-region.z)<12)return
 const visible=[],details=[]
 let total=0
 for(const cell of chunks.values()){
  if(hypot(cell.x-player.x,cell.z-player.z)>51)continue
  visible.push(cell.land)
  total+=cell.land.length
  details.push(...cell.details)
 }
 const mesh=new Float32Array(total)
 let offset=0
 for(const v of visible){mesh.set(v,offset);offset+=v.length}
 rr.mesh[0]=mesh
 rr.revision++
 region={x:player.x,z:player.z,details}
}
function boardScenery(f){
 const [x,z,a]=f,C=cos(a),S=sin(a)
 for(const p of region.details){
  const u=p.x-x,v=p.z-z
  const margin=f[45]-abs(C*u-S*v)-abs(S*u+C*v)
  if(margin<=0)continue
  const size=clamp(margin/(p.city?6.5:2.85),0,1)
  const verts=p.verts
  for(let i=0;i<verts.length;i+=4){
   out.push(p.x+(verts[i]-p.x)*size,(verts[i+1]+.16)*size-.16,
     p.z+(verts[i+2]-p.z)*size,verts[i+3])
  }
 }
}

// Frame slots 44, 45 and 46–51 hold the elevation, footprint and car pitches.
// Clearing these slots when leaving the menu switches Unity back to race mode.
let selected
export function drawBoard(rr,t,player,me,time,delta){
 const f=rr.frame
 if(t!==selected||!f[45]){
  if(t!==selected)prepare(t)
  selected=t;region=null;cam=null;last={};marks=[];smoke=[]
  wet=weather(t,time)?1:0
 }
 nearby(rr,player)
 const focus=t.at(player.i+5),trail=t.at(player.i-4)
 const target=Math.atan2(focus.x-trail.x,focus.z-trail.z)-.79
 if(cam===null)cam=target
 cam+=angle(target-cam)*(1-Math.exp(-delta*2.75))
 const radius=t.multi?22:19.7
 wet+=((weather(t,time)?1:0)-wet)*delta*1.45
 f.fill(0)
 f.set([player.x,player.z,cam,radius*.985,34,1-.28*wet,1-.17*wet,1-.04*wet])
 f[44]=height(t.id,player.x,player.z)
 f[45]=radius
 out=[]
 const j=me,c=player,p=t.at(c.i),speed=hypot(c.vx,c.vz)
 const [y,pitch,roll]=attitude(t.id,c.x,c.z,c.a)
 f[46+j]=pitch
 f.set([c.x,c.z,c.a,y+.022+(c.off?.04*random():0),roll+c.steer*Math.min(3,speed*.14),1],8+6*j)
 const dot=(u,d)=>[c.x+u*cos(c.a)+d*sin(c.a),.059,c.z-u*sin(c.a)+d*cos(c.a)]
 quad(dot(-1.09,-2.23),dot(1.35,-2.23),dot(1.37,2.12),dot(-1.09,2.12),p.paved?0x343749:shade(palettes[t.id][1],.56))
 if(!c.done&&speed>4){
  if((!p.paved||c.slip>.27||c.off)&&random()<delta*56){
   const [x,,z]=dot(random()>.5?1:-1,-2)
   smoke.push({x,z,age:0,s:random()*.44+.16,u:random()*2-1,k:wet>.5||t.id===2?0xf2faff:p.paved?0xc2bcbc:random()<.5?0xffd28a:0xffbb66})
  }
  const rear=[dot(-.91,-1.38),dot(.91,-1.38)]
  if(last[j]&&(c.slip>.24||!p.paved))for(let i=0;i<2;i++){
   let [x,,z]=rear[i],b=last[j][i],len=hypot(x-b[0],z-b[2])
   if(len<2)marks.push([(x+b[0])/2,.033,(z+b[2])/2,.22,.006,len+.04,p.paved?0x383745:t.id===2?0xadc6d9:shade(palettes[t.id][1],.72),Math.atan2(x-b[0],z-b[2])])
  }
  last[j]=rear
 }
 if(marks.length>176)marks.splice(0,marks.length-176)
 for(const b of marks)box(...b)
 smoke=smoke.filter(p=>(p.age+=delta)<.79)
 for(const p of smoke){
  const r=p.s*Math.sin(p.age*3.95)
  // A changing cloud of soft colours and gravel, emitted by the rear tyres.
  for(let k=0;k<8;k++){
   const x=p.x+p.age*(p.u+cos(k*5+p.u)*1.5)
   const z=p.z+sin(k*23+p.u)*p.age*2
   const y=.085+p.age*(.6+sin(k*6.6)*.56)
   const b=r*(k<3?.63:.15)*(1+.37*cos(2*k+p.u))
   const hue=shade(p.k,.94+.14*sin(k*13.4+p.u))
   box(x,y,z,b,b*.8,b,hue)
  }
 }
 boardScenery(f)
 lift(out,t.id)
 plinth(t,f)
 rr.mesh[7]=new Float32Array(out)
}
