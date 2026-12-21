Shader "Rasante/Especial" {
 Properties { _Tint ("Luz", Vector) = (1,1,1,1)
              _Atlas ("Píxeles", 2D) = "white" {} }
 SubShader {
 Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
 Pass {
 Cull Off
 HLSLPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #pragma target 3.5
 #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
 TEXTURE2D(_Atlas); SAMPLER(sampler_Atlas);
 float4 _Tint, _Right;
 struct Varyings { float4 pos: SV_POSITION; float4 ink: COLOR; float2 ground:TEXCOORD0; float3 livery:TEXCOORD1; };
 Varyings vert(float4 pos:POSITION, float4 color:COLOR){
  Varyings o;
  o.livery=float3(1.,.26,.13);
  float tag=round(color.r*255.);
  float3 world=pos.xyz;
  float2 snap=0.;
  if(color.a<.8 && tag>=32.){
   // A sprite's four corners share a ground anchor and apparent height.
   // Trees stand on the ground. Car frames pivot at the axle midpoint.
   float size=pos.y;
   if(tag>=96.){
    int slot=(int)floor(size/8.);
    // Decode the driver first, then scale the quad around the tyre contact.
    size=(size-8.*slot)*_Right.z;
    if(slot==1)o.livery=float3(.15,.84,.90);
    if(slot==2)o.livery=float3(.99,.84,.18);
    if(slot==3)o.livery=float3(.52,.35,1.);
    if(slot==4)o.livery=float3(.55,.91,.16);
    if(slot==5)o.livery=float3(1.,.37,.62);
   }
   float2 offset=(color.gb-float2(.5,1.))*float2(1.,-1.)*size;
   if(tag>=96.){
    offset.y-=size*.5;
    // Limit depth compensation to the thickness of the car. Foreground
    // signs and the start arch can then correctly occlude the body.
    float bias=1.46*_Right.z;
    world.xz+=float2(-_Right.y,_Right.x)*(offset.y*.642788-bias*.766044);
    world.y=.90*_Right.z+offset.y*.766044+bias*.642788;
   }else world.y=offset.y/.766044;
   world.xz+=offset.x*_Right.xy;
   // All four vertices get the SAME correction. Moving the sprite by a
   // fraction of a screen pixel must not resample its leaves or headlights.
   float4 root=TransformWorldToHClip(float3(pos.x,0.,pos.z));
   float2 grid=_ScaledScreenParams.xy*.5;
   float2 anchor=root.xy*grid;
   snap=(floor(anchor+.5)-anchor)/grid;
  }
  o.pos=TransformWorldToHClip(world);
  o.pos.xy+=snap;
  o.ink=color;
  o.ground=world.xz;
  return o;
 }
 float4 tile(float index,float2 uv){
  float2 origin=float2(fmod(index,16.),floor(index/16.))*64.;
  float2 coord=origin+clamp(floor(uv*64.),0.,63.)+.5;
  return SAMPLE_TEXTURE2D_LOD(_Atlas,sampler_Atlas,coord/float2(1024.,512.),0);
 }
 // Continuous terrain samples, isolated from the next atlas tile. The
 // sprite sampler above still hits exact texel centres for hard pixel edges.
 float3 terrain(float index,float2 uv){
  float2 coord=float2(index*64.,0.)+clamp(frac(uv)*64.,.5,63.5);
  return SAMPLE_TEXTURE2D_LOD(_Atlas,sampler_Atlas,coord/float2(1024.,512.),0).rgb;
 }
 half4 frag(Varyings v):SV_Target {
  float3 rgb=v.ink.rgb;
  if(v.ink.a<.8){
   float tag=round(v.ink.r*255.);
   float2 uv=v.ink.gb;
   if(tag>=32.){
    float4 art=tile(tag-32.,uv);
    clip(art.a-.2);
    rgb=art.a<.75?v.livery*art.r:art.rgb;
   }else{
    float2 p=v.ground;
    float3 n=terrain(0.,p/9.);
    float3 m=terrain(0.,p.yx/39.);
    float3 field=terrain(1.,p/14.);
    float light=m.g*.68+terrain(0.,p/95.).g*.32;
    field*=.82+light*.36;
    if(tag==2. || tag==6.){
     float r=length(uv*2.-1.);
     clip(.96-r+(n.r-.5)*.09);
     field*=tag==2.?float3(.59,.61,.69):float3(.76,.8,.81);
    }
    if(tag==3. || tag==4.){
     bool paved=tag==4.;
     float d=abs(uv.x*2.-1.);
     float edge=d+(n.g-.5)*.064+(n.r-.5)*.094;
     float3 lane=terrain(paved?3.:2.,p/9.);
     float wear=d+(.5-m.g)*.023;
     float rut=min(abs(wear-.19),abs(wear-.49));
     float band=max(.006,.55*fwidth(wear));
     if(paved){
      if(d>.72)lane=terrain(4.,p/6.);
      if(d>.91)lane=field;
      lane*=.88+.12*smoothstep(.049-band,.049+band,rut);
     }else{
      lane*=.91+(m.g*.47+n.g*.32+.21*(1.-d))*.20;
      lane*=1.+.06*(1.-smoothstep(.055,.08,rut));
      lane*=.84+.16*smoothstep(.005,.05,rut);
      lane*=lerp(float3(1.,1.,1.),float3(.89,.84,.85),smoothstep(.675,.72,edge));
      field=lerp(lane,field,smoothstep(.73,.8,edge));
     }
     if(paved)field=lane;
    }
    rgb=field;
   }
  }
  rgb=saturate(rgb*_Tint.rgb);
  #ifndef UNITY_COLORSPACE_GAMMA
  rgb=pow(rgb,2.2);
  #endif
  return half4(rgb,1);
 }
 ENDHLSL
 }
 }
}
