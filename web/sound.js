let ctx,master,engine,noise,rumble,filter,enabled=true,crash=false
export function sound(on){
 enabled=on
 if(!window.AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  const gain=(vol,out)=>{const g=ctx.createGain();g.gain.value=vol;g.connect(out);return g}
  master=gain(.45,ctx.destination)
  engine=gain(0,master)
  filter=ctx.createBiquadFilter();filter.frequency.value=330;filter.connect(engine)
  rumble=[1,1.02,2,3].map((f,j)=>{
   let osc=ctx.createOscillator();osc.type=j===3?'triangle':'sawtooth';osc.connect(gain(.23,filter));osc.start();return osc
  })
  noise=gain(0,master)
  const s=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),x=b.getChannelData(0)
  for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1
  const band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=1220;band.Q.value=.68
  s.buffer=b;s.loop=true;s.connect(band);band.connect(noise);s.start()
 }
 ctx.resume().catch(()=>{});master.gain.value=on?.45:0
}
export function ping(f=660,t=.14){
 if(!ctx||!enabled)return
 const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;o.connect(g);g.connect(master)
 g.gain.setValueAtTime(.18,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+t)
 o.start();o.stop(ctx.currentTime+t)
}
export function motor(c,gas,rain){
 if(!ctx)return
 let t=ctx.currentTime
 engine.gain.setTargetAtTime(c?(gas?.29:.15):0,t,.052)
 noise.gain.setTargetAtTime(c?.slip*.28+(c?.off?.12:0)+(rain?.05:0)||0,t,.045)
 if(!c)return
 const base=(28+125*c.rpm)*(c.shift?.74:1)
 rumble.forEach((o,j)=>o.frequency.setTargetAtTime(base*[1,1.02,2,3][j],t,.041))
 filter.frequency.setTargetAtTime(185+c.rpm*(gas?880:440),t,.042)
 if(c.hit>.2&&!crash){noise.gain.value=.74;ping(64,.22)}
 crash=c.hit>.2
}
