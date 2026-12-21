// 16 × 8 tiles, 64 px square. Row zero is the top of each sprite.
// Built once per surface. No external textures or browser image decoding.
export function randomSeries(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
const {cos,sin,floor,min,max,round,hypot}=Math
const shade=(c,f)=>min(255,round((c>>16)*f))<<16|min(255,round(((c>>8)&255)*f))<<8|min(255,round((c&255)*f))
const address=(id,x,y)=>4*((id>>4)*65536+(id%16)*64+x+y*1024)
const colors=[
 [0xdb7648,0xf8af62,0xffdc79,0x993e32],
 [0x7f994d,0xda9659,0xe9c76b,0x39523b],
 [0xbdcfe6,0xe6eff7,0xfffaff,0x88a3c3],
 [0x939337,0xd69557,0xf2c448,0x45562d]
]
export function makeAtlas(id,car){
 const bytes=new Uint8Array(1024*512*4),rand=randomSeries(id+125)
 let tile=0
 const point=(x,y,k,a=255)=>{
  x=round(x);y=round(y)
  if(x<0||y<0||x>63||y>63)return
  const i=address(tile,x,y)
  bytes[i]=k>>16;bytes[i+1]=k>>8;bytes[i+2]=k;bytes[i+3]=a
 }
 const rect=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)point(x+i,y+j,c)}
 const blob=(x,y,w,h,c,noise=0)=>{
  for(let j=-h;j<=h;j++){
   const d=round(w*Math.sqrt(1-(j/h)**2))
   for(let i=-d;i<=d;i++)if(Math.abs(i)<d||rand()>=noise)point(x+i,y+j,c)
  }
 }
 const outline=k=>{
  const filled=(x,y)=>x>=0&&x<64&&y>=0&&y<64&&bytes[address(tile,x,y)+3]>0
  const edges=[]
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(!filled(x,y)&&(filled(x-1,y)||filled(x+1,y)||filled(x,y+1)||filled(x,y-1)))edges.push([x,y])
  for(const [x,y] of edges)point(x,y,k)
 }
 // Repeating noise with a low-frequency channel for broken-up verges.
 const noise=Array.from({length:4096},rand),at=(x,y)=>noise[(y&63)*64+(x&63)]
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  let n=0
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)n+=at(x+i,y+j)
  point(x,y,floor(256*at(x,y))<<16|max(0,min(255,round((n-4.5)*56+128)))<<8)
 }
 const [grass,road,accent,deep]=colors[id]
 for(tile=1;tile<=4;tile++){
  const base=[0,grass,road,0x565a6d,0xa29a8d][tile]
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   const r=rand(),patch=at(x>>2,y>>2)*.055
   const v=r<.012?.68:r<.035?1.22:r<.18?.87:r<.4?.97:1.02
   let k=shade(base,1+(v-1+patch-.03)*(id===2?.55:1))
   if(tile===1&&r<.013)k=r<.002?accent:shade(deep,1.27)
   if(tile===4&&(y%16===0||x%16===0))k=0x746e73
   point(x,y,k)
  }
 }
 // Wood, leaves and snow use separate stepped colour ramps.
 const fir=[0x182e27,0x21432d,0x325e36,0x4e7937,0x779040,0xacc354]
 const snowy=[0x25445e,0x467392,0x8caac9,0xb7d6e9,0xe7f5ff,0xfffdf4]
 const broad=[0x374328,0x5a6724,0x83932d,0xaeb337,0xd3cc51,0xf7de76]
 const trunk=(h,w)=>{
  rect(32-w,63-h,w*2,h,0x54332a);rect(32-w,63-h,w,h,0xae6a3e)
  rect(32-w,60-h/2,1,h/2,0xe1a457)
  for(let i=0;i<5;i++)point(32-w+1,63-rand()*h,0x67412f)
 }
 function tuft(cx,cy,w,h,pal,base){
  for(let j=-h;j<=h;j++){
   const half=round(w*Math.sqrt(1-(j/h)**2))
   for(let i=-half;i<=half;i++){
    const r=rand()
    if(r<.28&&Math.abs(i)===half)continue
    const step=floor(base-1.2*i/w-1.45*j/h+(r-.5)*1.26+((i+j)&1)*.28)
    point(cx+i,cy+j,pal[max(0,min(5,step))])
   }
  }
 }
 for(tile=5;tile<14;tile++){
  const snow=tile>=10,p=snow?snowy:fir
  trunk(40,3)
  const width=14+(tile%4)*2
  for(let j=4;j>=0;j--){
   const w=round(width*(.32+j*.17)),y=16+j*10
   for(let i=-w;i<=w;i++){
    const k=Math.abs(i)/w,low=y-4+round(k*4+1.3*sin(i*1.4)+rand()*1.6)
    for(let l=low;l>=y-15+floor(k*13);l--){
     const top=(y-l)/15
     let n=floor(1.85+top*2.3-i/w*1.22+sin(i*.92+j)*.6+rand()*.85)
     if(low-l<2)n-=2
     if(snow&&low-l<4)n-=2
     point(32+i,l,p[max(0,min(5,n))])
    }
   }
  }
  outline(snow?0x213649:0x172524)
 }
 for(tile=14;tile<22;tile++){
  const pal=tile<18?broad:fir
  trunk(41,3)
  const r=15+tile%4
  blob(32,28,r+2,21,pal[0],.4)
  for(let j=0;j<11;j++){
   let a=j*2.4
   tuft(round(32+cos(a)*r*.67),round(34-j*1.9+sin(a)*7),9+floor(rand()*4),9+floor(rand()*4),pal,1.15+j*.19)
  }
  outline(0x243125)
 }
 for(tile=22;tile<27;tile++){
  const p=tile===24?snowy:tile===25?[0x652f2d,0x913c30,0xb2543a,0xd36b42,0xee9450,0xffb665]:[0x3b3436,0x584445,0x78574b,0x92745b,0xb39172,0xd7b992]
  const h=12+tile%4*3
  for(let j=0;j<h*2;j++){
   const w=min(26,13+floor(j*1.4),16+(h*2-j)*2)
   for(let i=-w;i<=w;i++){
    let c= (j<h*.33+i*.16?4:i>7+j*.18?1:i<-10+j*.12?3:2)
    if(j>h*1.59-i*.18)c--
    if(rand()<.05)c++
    point(32+i,62-h*2+j,p[c])
   }
  }
  outline(p[0])
 }
 for(tile=27;tile<31;tile++){
  for(let j=0;j<8;j++)tuft(round(32+cos(j*2.4)*17),round(47+sin(j*2.4)*6),10,8,tile%2?fir:broad,1.9)
  outline(0x2c3321)
 }
 tile=31
 for(const [x,y,w,h] of [[28,6,9,56],[13,36,19,6],[11,19,7,20],[34,30,16,6],[45,12,6,22]]){
  rect(x,y,w,h,0x245044);rect(x,y,w*.65,h,0x538349);rect(x+1,y,1,h,0xc4bd59)
  blob(x+floor(w/2),y,floor(w/2),3,0x82a348)
 }
 outline(0x37332c)
 for(tile=32;tile<35;tile++){
  for(let j=-8;j<=8;j++){
   const h=floor(rand()*24+14)
   for(let y=0;y<h;y++){
    const x=32+j*(.4+y/15)
    rect(x,62-y,2,1,y>h*.7?accent:j%2?deep:shade(deep,1.4))
   }
  }
  outline(shade(deep,.8))
 }
 for(tile=35;tile<=36;tile++){
  for(const x of [11,49]){rect(x,33,4,30,0x4d3030);rect(x,36,1,26,0xc5894e)}
  rect(2,7,60,33,0x211d27);rect(4,9,56,29,0xffb42e)
  for(let j=-13;j<=13;j++)for(let k=0;k<3;k++)
   rect(6+17*k+(tile===35?1:-1)*(12-Math.abs(j))+(tile===36?11:0),23+j,8,1,0x241c24)
  outline(0x302024)
 }
 // Prickly pear and sandstone formations for the arid stage.
 tile=37
 for(const [x,y,w,h] of [[33,51,8,10],[21,43,7,9],[41,36,8,11],[15,29,6,9],[48,20,6,9],[30,21,7,11]]){
  blob(x,y,w,h,0x244839);blob(x-2,y-2,w-2,h-1,0x668e43)
  blob(x-3,y-4,2,h-5,0xb1ba51)
  for(let j=0;j<9;j++)point(x+rand()*9-5,y+rand()*11-6,0x344733)
  if(y<35)blob(x-2,y-h-2,2,2,0xff6236)
 }
 outline(0x3d302e)
 for(tile=38;tile<41;tile++){
  for(let j=0;j<3;j++){
   const w=29-j*5,x=30+j+(tile-39)*2
   const y=53-j*12
   blob(x,y+1,w,8,0x783335)
   rect(x-w+1,y-10,w*2-2,12,0x9d4030)
   rect(x-w+1,y-10,w+3,12,0xc44f31)
   rect(x-w+6,y-10,4,11,0xde6c3d)
   blob(x,y-10,w-1,7,0xf48e4c)
   blob(x-2,y-12,w-6,5,0xffb268)
  }
  outline(0x72302b)
 }
 // Rasterise the game's own rally car from 64 bearings. Z tests preserve
 // the wing, lamps, glass and wheel arches even when the car slides.
 for(let f=0;f<64;f++){
  tile=64+f
  const a=f*Math.PI/32,c=cos(a),s=sin(a),depth=new Float32Array(4096).fill(Infinity)
  const project=i=>{
   const x=car[i]*c+car[i+2]*s,z=car[i+2]*c-car[i]*s,y=car[i+1]
   return [31.5+x*12,31.5-(z*.642788+(y-.9)*.766044)*12,z*.766044-y*.642788]
  }
  for(let i=0;i<car.length;i+=12){
   const [x,y,z]=project(i),[u,v,w]=project(i+4),[l,m,n]=project(i+8),k=car[i+3]
   const det=(u-x)*(m-y)-(l-x)*(v-y)
   if(Math.abs(det)<.001)continue
   const paint=(k>>16)>140&&((k>>8)&255)>38&&((k>>8)&255)<72&&(k&255)<36
   for(let b=Math.ceil(min(y,v,m));b<=max(y,v,m);b++)for(let e=Math.ceil(min(x,u,l));e<=max(x,u,l);e++){
    const r=((e-x)*(m-y)-(b-y)*(l-x))/det,t=((b-y)*(u-x)-(e-x)*(v-y))/det
    if(r<0||t<0||t+r>1)continue
    const d=z+r*(w-z)+t*(n-z),idx=e+b*64
    if(d>=depth[idx])continue
    depth[idx]=d
    point(e,b,k,paint?128:255)
   }
  }
  outline(0x221a25)
 }
 return bytes
}
