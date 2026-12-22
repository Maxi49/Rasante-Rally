import {weather,clamp,angle} from './physics.js'
export const colors=[0xff4321,0x26d5e6,0xfdd52e,0x8459ff,0x8de929,0xff5e9d]
export const hex=n=>'#'+n.toString(16).padStart(6,'0')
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
function wheel(s,z){
 const ring=(x,r,i)=>[s*x,.388+r*cos(i*PI/6),z+r*sin(i*PI/6)]
 for(let i=0;i<12;i++){
  const face=(x,r,c)=>tri([s*x,.388,z],ring(x,r,i),ring(x,r,i+1),c)
  quad(ring(.88,.386,i),ring(1.2,.386,i),ring(1.2,.386,i+1),ring(.88,.386,i+1),i%2?0x252b33:black)
  face(1.201,.386,black);face(1.212,.278,0xf8f1d8)
  if(i%2)tri(ring(1.219,.105,i),ring(1.219,.22,i),ring(1.219,.22,i+1),0x4a5160)
  face(1.228,.1,0x192334);face(1.23,.05,0x9aa6af)
 }
}
const digits=['010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111']
function car(i){
 out=[];const c=colors[i],window=0x21394c
 box(0,.075,0,2,.14,4.19,black)
 box(0,.21,0,2.06,.38,4.36,c)
 box(0,.59,0,2.11,.31,4.13,c)
 box(0,.89,1.37,2,.04,1.32,c)
 for(let s of [-1,1]){
  box(s*.88,.57,0,.22,.36,4.19,white)
  box(s*1.061,.53,0,.03,.38,3.78,white)
  box(s*1.085,.41,-.02,.04,.49,.79,dark)
  const glyph=digits[i]
  for(let j=0;j<15;j++)if(glyph[j]==='1')box(s*1.12,.46+(4-Math.floor(j/3))*.079,(j%3-1)*.09*s,.03,.081,.092,white)
  box(s*1.093,.32,0,.06,.06,1.97,dark)
  box(s*.72,.32,2.18,.34,.085,.07,black)
  box(s*.84,.81,2.095,.32,.04,.07,0xffeb95)
  box(s*1.12,.76,.62,.26,.14,.24,c)
  box(s*.74,.59,2.09,.47,.24,.08,0xfffdd6)
  box(s*.72,.59,-2.09,.59,.24,.09,0xff2616)
  box(s*.59,.59,-2.145,.16,.2,.026,0xffb833)
  box(s*.74,.85,-1.85,.1,.45,.14,black)
  box(s*.31,.92,1.16,.41,.065,.48,black)
  for(let z of [-1.39,1.39]){
   box(s*.99,.34,z,.36,.42,.98,c)
   wheel(s,z)
  }
  quad([s*.99,.91,-1.48],[s*.99,.91,.84],[s*.77,1.56,.23],[s*.77,1.56,-1.02],window)
  box(s*.89,.91,-.45,.21,.64,.11,dark)
 }
 quad([-.99,.91,.84],[.99,.91,.84],[.77,1.56,.23],[-.77,1.56,.23],0x527687)
 quad([-.99,.91,-1.48],[.99,.91,-1.48],[.77,1.56,-1.02],[-.77,1.56,-1.02],window)
 box(0,1.54,-.4,1.63,.09,1.36,white)
 box(0,1.26,-1.91,2.21,.14,.31,dark)
 box(-.59,1.63,-.66,.04,.68,.04,black)
 for(const d of [-1,1])box(d*1.085,1.205,-1.91,.065,.26,.37,black)
 // The roof number stays upright looking forward from the chase camera.
 for(const side of [-1,1])box(side*.68,1.63,-.4,.19,.021,1.31,c)
 for(let j=0;j<15;j++)if(digits[i][j]==='1'){
  const x=(j%3-1)*.235,z=(2-Math.floor(j/3))*.205-.44
  quad([x-.119,1.654,z-.104],[x+.119,1.654,z-.104],[x+.119,1.654,z+.104],[x-.119,1.654,z+.104],dark)
 }
 box(0,1.635,.18,.68,.093,.16,c)
 box(0,1.66,.266,.52,.048,.024,black)
 box(0,.44,2.19,.94,.27,.06,black)
 for(let j=0;j<3;j++)box(0,.48+j*.078,2.229,.82,.028,.02,0x535864)
 box(0,.185,2.17,2.16,.08,.21,dark)
 box(0,.188,-2.16,2.1,.09,.2,dark)
 box(.65,.12,-2.27,.31,.14,.22,0x484552)
 for(let i=0;i<3;i++)box(0,.905,1+i*.15,1.2,.07,.035,0x2b3142)
 quad([-.77,1.47,.35],[.77,1.47,.35],[.77,1.564,.236],[-.77,1.564,.236],dark)
 quad([.52,.92,.837],[.69,.92,.837],[-.25,1.467,.355],[-.42,1.467,.355],0x648998)
 box(0,.34,-2.193,1.89,.14,.05,black)
 box(0,.58,-2.1,.47,.18,.08,0xffdf87)
 box(0,.91,1.55,.18,.04,1.01,white)
 box(0,.99,1.84,1.01,.08,.13,dark)
 for(let f of [-.39,-.13,.13,.39])box(f,1.02,1.92,.2,.16,.08,white)
 box(0,1.341,-1.91,1.92,.022,.119,c)
 box(0,.84,-2.084,1.76,.055,.055,dark)
 return new Float32Array(out)
}
const palettes=[
 [0xed945b,0xffbb75,0xc4754f,0xbe674a,0x9a5342,0x74904a],
 [0xaab477,0xcb9965,0xa9845a,0x748152,0x62654d,0x41725f],
 [0xe2eff4,0xf3faff,0xc0d3e2,0xa8bccd,0x839ab6,0x184559],
 [0x8faa53,0xd79e63,0xbc864b,0x687c44,0x526739,0x1e6749]
]
function world(t){
 out=[]
 let seed=t.id*83+435,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const [grass,road,edge,patch,shadow,leaf]=palettes[t.id],w=t.w
 const path=(i,d,y=0)=>{const p=t.at(i);return [p.x+d*p.dx,y,p.z+d*p.dz]}
 quad([-300,-.09,-300],[720,-.09,-300],[720,-.09,620],[-300,-.09,620],grass)
 for(let j=0;j<2100;j++){
  let x=rnd()*520-96,z=rnd()*485-188,r=1+rnd()*11
  tri([x,-.063,z],[x+r*1.7,-.063,z+2],[x+r,-.063,z+r*.65],shade(grass,.91+rnd()*.17))
 }
 const city=p=>p.paved
 function tree(x,z,s){
  const k=shade(leaf,.72+.62*rnd())
  if(t.id===0){
   if(rnd()<.53){
    box(x,0,z,.52,s*2.7,.53,k)
    box(x-.1,.04,z-.27,.11,s*2.6,.025,shade(k,1.36))
    for(let d of [-1,1]){
     box(x+d*.35,s, z,.74,.33,.38,k)
     box(x+d*.7,s,z,.34,s*(.4+rnd()),.35,k)
    }
    }else{
    const rock=shade(0xcf6243,.87+.3*rnd())
    cone(x,-.15,z,s*1.54,s*.82,rock,7,.88)
    cone(x+s*.08,s*.62,z,s*1.31,s*.84,shade(rock,1.18),7,.77)
    cone(x+s*.17,s*1.45,z,s, .21*s,0xfaac6d,7,.77)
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
  // Lit windows, roof vents and awnings facing the road at Puerto Sur.
  const detail=(u,y,v,w,H,l,k)=>box(x+u*cos(a)+v*sin(a),y,z+v*cos(a)-u*sin(a),w,H,l,k,a)
  for(const d of [-1,1]){
   for(let j=-2;j<=2;j++)for(let r=0;1.92+r*2<h;r++)
    detail(j*1.41,1+r*2,d*3.5,.88,.92,.08,rnd()<.23?0xffcf73:0x243854)
   detail(d*4.2,.89,0,.77,.23,5.8,rnd()<.5?0xd84831:0xf4cb7f)
   detail(d*2.68,h+.4,1.7,1.2,.34,2,0x546778)
   for(let j=-2;j<=2;j++)detail(d*2.68,h+.75,1.7+j*.32,.86,.018,.13,0x2b3f53)
  }
  for(let d of [-1,1])for(let y=1;y<h-1;y+=2.2){
   box(x+d*cos(a)*4,y,z-d*sin(a)*4,.07,1.05,5.9,0x304d64,a)
   for(let j of [-1,1])box(x+4*d*cos(a)+j*sin(a),y,z-4*d*sin(a)+j*cos(a),.1,1.05,.2,c,a)
  }
 }
 for(let i=0;i<t.n;i++){
  const p=t.at(i),q=t.at(i+1),asphalt=p.paved
  const strip=(l,r,y,c)=>quad(path(i,l,y),path(i,r,y),path(i+1,r,y),path(i+1,l,y),c)
  strip(-w-2.9,w+2.9,-.02,asphalt?0x939499:edge)
  strip(-w,w,0,shade(asphalt?0x525966:road,.99+rnd()*.02))
  if(asphalt&&i%4<2)strip(-.08,.08,.016,white)
  for(const d of [-1,1]){
   let e=w*d
   if(asphalt||abs(angle(q.a-p.a))>.025||t.id===2)strip(e,e-d*.38,.02,i%4<2?white:red)
   else strip(e,e-.18*d,.012,shade(road,.88))
   if(!asphalt){
    for(let f of [1.15,3.38]){
     const streak=f+.13*sin(.15*i)
     strip((streak-.22)*d,(streak+.22)*d,.012,shade(road,.90+rnd()*.04))
     strip((streak-.17)*d,(streak-.10)*d,.018,shade(road,.84))
    }
    for(let j=0;j<5;j++){
     const [x,,z]=path(i,d*rnd()*w),r=.035+rnd()*.13
     tri([x,.022,z],[x+r,.022,z+.23],[x+r,.022,z-.24],shade(road,.76+rnd()*.43))
    }
   }
   const bend=angle(t.at(i+5).a-t.at(i-5).a)
   if((bend*d<-.21||asphalt||t.id===2||i<13||i>t.n-15)){
    // Join adjacent barriers at the shoulder instead of overlapping boxes.
    const paint=i%4<2?red:white
    const section=n=>{
     const point=(u,y)=>path(n,d*(t.at(n).edge+u),y)
     return [point(0,-.04),point(0,.6),point(.08,.73),point(.46,.73),point(.46,-.04)]
    }
    const start=section(i),end=section(i+1)
    for(let k=0;k<4;k++)quad(start[k],end[k],end[k+1],start[k+1],shade(paint,[.73,1.15,1,.63][k]))
    for(const side of [start,end]){
     quad(side[0],side[1],side[3],side[4],shade(paint,.64))
     tri(side[1],side[2],side[3],shade(paint,.64))
    }
    if(i%4===0&&bend*d<-.21){
     const [x,,z]=path(i,d*(p.edge+.91))
     box(x,.7,z,.12,1.2,.12,black)
     box(x,1.32,z,1.55,.93,.09,black,p.a)
     for(let k of [-1,1]){
      const X=(u,y)=>[x+u*p.dx-.07*sin(p.a),y,z+u*p.dz-.07*cos(p.a)]
      quad(X(.45*d,1.8+k*.4),X(-.1*d,1.8+k*.4),X(-.55*d,1.8),X(0,1.8),0xfdea3e)
     }
    }
   }else if(i%5===0){
    const [x,,z]=path(i,d*(p.edge+.24));box(x,0,z,.18,.95,.18,white);box(x,.69,z,.19,.17,.19,red)
   }
   if(i%2===0){
    const [x,,z]=path(i,e+d*(3.9+rnd()*3.5))
    if(t.id===0&&i%4===0){
     for(let g=-3;g<=3;g++){
      const dx=.14*g,dz=.4*sin(2*g)
      tri([x+dx,-.05,z+dz],[x+dx+.15,-.05,z+dz+.12],[x+dx*1.65,.26+rnd()*.61,z+dz*1.67],g%2?0xffcf72:0x995b38)
     }
    }else cone(x,-.1,z,.24+rnd()*.63,.29+rnd()*.49,t.id===2?0x9ab4c4:rnd()>.5?leaf:patch,5,.35)
   }
   for(let layer=0;layer<3;layer++){
    if(city(p)?i%5!==0:rnd()>(layer===0?.72:.32))continue
    let [x,,z]=path(i,d*(w+4.6+layer*8+(asphalt?4:rnd()*5.5)))
    if(t.track.some(v=>(x-v.x)**2+(z-v.z)**2<(w+(city(p)?7.3:4.4))**2))continue
    let s=.75+rnd()*1.5
    if(city(p)&&rnd()<.69){s=2+rnd()*2.1;building(x,z,s,p.a)}
    else tree(x,z,s)
    // Taper the ground shadow away from the base of each tree or rock.
    const ground=(u,v)=>[x+u*s,-.043,z+v*s]
    quad(ground(-.65,-.38),ground(.16,-.86),ground(2.92,.23),ground(1.63,1.16),shadow)
    tri(ground(2.92,.23),ground(3.12,.86),ground(1.63,1.16),shadow)
   }
  }
 }
 const a=t.at(0).a,post=t.at(0).edge+.5
 for(let j=-6;j<6;j++)for(let k=0;k<2;k++){
  const u=j*w/6,v=k*.58
  box(u*cos(a)+v*sin(a),.023,v*cos(a)-u*sin(a),w/6,.02,.59,(j+k)%2?white:black,a)
 }
 for(let s of [-1,1]){
  const [x,,z]=path(0,post*s)
  box(x,0,z,.66,4.8,.68,dark,a)
  box(x,1,z,.73,2.4,.72,red,a)
  for(let i=-9;i<12;i+=3){
   const [x,,z]=path(i,s*(w+4.7))
   box(x,0,z,.11,4,.11,white)
   box(x,2.8,z,.12,1.17,1.81,i%2?red:dark,a)
   box(x,3.21,z,.13,.23,1.83,white,a)
  }
 }
 box(0,4.48,0,2*post+.75,1.04,.63,dark,a)
 for(let i=-5;i<=5;i++)box(i*.59*cos(a),4.61,-i*.59*sin(a),.42,.78,.65,i%2?white:red,a)
 return new Float32Array(out)
}
// A flat skid segment or a puff needs one face, not a box with hidden sides.
function streak(x,y,z,w,h,len,k,a){
 const dx=.5*w*cos(a),dz=-.5*w*sin(a),ux=.5*len*sin(a),uz=.5*len*cos(a)
 quad([x-dx-ux,y,z-dz-uz],[x+dx-ux,y,z+dz-uz],[x+dx+ux,y,z+dz+uz],[x-dx+ux,y,z-dz+uz],k)
}
let smoke=[],marks=[],last={},cam,wet=0
let dynamic=new Float32Array(16384)
const rr=window.rasante={mesh:[null,...colors.map((_,n)=>car(n)),new Float32Array()],frame:new Float32Array(64),revision:0}
let lastTrack,layout
export function loadTrack(t){
 if(lastTrack!==t){layout=world(t);lastTrack=t}
 rr.mesh[0]=layout
 rr.revision++;out=[]
 cam=null;last={};smoke=[];marks=[]
}
// Project onto the closest adjacent segment so the view direction changes
// continuously instead of stepping forward every two metres.
function courseHeading(t,c){
 const p=t.at(c.i),x=c.x-p.x,z=c.z-p.z
 const side=x*(-p.dz)+z*p.dx>=0?1:-1
 const q=t.at(c.i+side),u=q.x-p.x,v=q.z-p.z
 const f=clamp((x*u+z*v)/(u*u+v*v),0,1)
 const a=t.at(c.i+5),b=t.at(c.i-4),m=t.at(c.i+5+side),n=t.at(c.i-4+side)
 return Math.atan2((a.x-b.x)*(1-f)+(m.x-n.x)*f,(a.z-b.z)*(1-f)+(m.z-n.z)*f)
}
export function draw(t,cars,me,time,delta){
 const f=rr.frame,player=cars[me]
 const target=courseHeading(t,player)-.47
 if(!cam){
  cam={a:target,size:14};last={};marks=[];smoke=[]
  wet=weather(t,time)?1:0
 }
 cam.a+=angle(target-cam.a)*(1-Math.exp(-delta*4.9))
 const a=cam.a
 // Original speed curve, with visual compensation relative to the fixed
 // 12.5-unit view. Keep the aspect correction out of the car scale.
 const targetSize=10+Math.min(hypot(player.vx,player.vz)*.19,7)
 cam.size+=clamp(delta*3,0,1)*(targetSize-cam.size)
 const size=cam.size*Math.max(1,1.01*innerHeight/innerWidth)
 const carScale=cam.size/12.5
 const lead=size*.42
 const shake=player.hit*(random()-.5)*1.2
 wet+=((weather(t,time)?1:0)-wet)*delta*1.45
 f.fill(0)
 f.set([player.x+lead*sin(a)+shake,player.z+lead*cos(a),a,size,40,1-.28*wet,1-.17*wet,1-.04*wet])
 f[54]=carScale
 out=[]
 for(const [key,c] of Object.entries(cars)){
  const j=+key,p=t.at(c.i),speed=hypot(c.vx,c.vz)
  if(me!==j&&(c.done||hypot(c.x-player.x,c.z-player.z)<1.95))continue
  f.set([c.x,c.z,c.a,c.off?.04*random():0,c.steer*Math.min(3,speed*.14),1],8+6*j)
  const dot=(u,d)=>[c.x+carScale*(u*cos(c.a)+d*sin(c.a)),.059,c.z+carScale*(d*cos(c.a)-u*sin(c.a))]
  quad(dot(-1.09,-2.23),dot(1.35,-2.23),dot(1.37,2.12),dot(-1.09,2.12),p.paved?0x343749:shade(palettes[t.id][1],.56))
  if(!c.done&&speed>4){
   if((!p.paved||c.slip>.27||c.off)&&random()<delta*32){
    const [x,,z]=dot(random()>.5?1:-1,-2)
    smoke.push({x,z,age:0,s:random()*.37+.15,u:random()*2-1,k:wet>.5||t.id===2?0xf2faff:p.paved?0xc2bcbc:0xffd9a8})
   }
   const rear=[dot(-.91,-1.38),dot(.91,-1.38)]
   if(last[j]&&(c.slip>.24||t.id===2))for(let i=0;i<2;i++){
    let [x,,z]=rear[i],b=last[j][i],len=hypot(x-b[0],z-b[2])
    if(len<2)marks.push([(x+b[0])/2,.033,(z+b[2])/2,.22,.006,len+.04,p.paved?0x383745:t.id===2?0xadc6d9:shade(palettes[t.id][1],.72),Math.atan2(x-b[0],z-b[2])])
   }
   last[j]=rear
  }
 }
 if(marks.length>176)marks.splice(0,marks.length-176)
 for(const b of marks)streak(...b)
 smoke=smoke.filter(p=>(p.age+=delta)<.79)
 for(const p of smoke){
  const r=p.s*Math.sin(p.age*3.95)
  cone(p.x+p.age*p.u,.18+p.age*1.4,p.z,r,1.35*r,p.k,5,.62)
 }
 // A small camera-facing chevron identifies the local car in a tight pack.
 if(t.multi&&!player.done){
  const point=(x,y,depth)=>{
   const z=-depth*carScale
   return [player.x+x*carScale*cos(a)+z*sin(a),(y+.38)*carScale,player.z-x*carScale*sin(a)+z*cos(a)]
  }
  for(const side of [-1,1]){
   const v=(x,y,d)=>point(x*side,y,d)
   quad(v(0,4.26,1),v(.63,4.72,1),v(.63,4.19,1),v(0,3.7,1),black)
   quad(v(0,4.13,1.02),v(.53,4.51,1.02),v(.53,4.27,1.02),v(0,3.86,1.02),0xdfff42)
  }
 }
 if(dynamic.length<out.length)dynamic=new Float32Array(out.length*2)
 dynamic.set(out)
 rr.mesh[7]=dynamic.subarray(0,out.length)
}
