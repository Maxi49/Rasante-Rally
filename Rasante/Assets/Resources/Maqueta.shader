Shader "Rasante/Maqueta" {
 Properties { _Tint ("Luz", Vector) = (1,1,1,1) }
 SubShader {
 Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
 Pass {
 Cull Off
 HLSLPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
 struct Varyings { float4 pos: SV_POSITION; half4 ink: COLOR; float2 ground: TEXCOORD0; };
 float4 _Tint, _Board;
 Varyings vert(float4 pos: POSITION, half4 color: COLOR) {
  Varyings o;
  float3 world=TransformObjectToWorld(pos.xyz);
  o.pos=TransformWorldToHClip(world);
  o.ground=world.xz;
  o.ink=half4(color.rgb*_Tint.xyz,color.a);
  return o;
 }
 float grain(float2 uv) {
  float3 p=frac(uv.xyx*float3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return frac((p.x+p.y)*p.z);
 }
 half4 frag(Varyings v): SV_Target {
  // Cut across the landscape in world space. No limit on the height of a branch.
  if(_Tint.w>0.0){
   float2 d=v.ground-_Board.xy;
   float2 local=float2(dot(d,_Board.zw),dot(d,float2(-_Board.w,_Board.z)));
   clip(_Tint.w-abs(local.x)-abs(local.y));
  }
  half3 rgb=v.ink.rgb;
  float checker=frac(dot(floor(v.pos.xy),float2(.5,.5)))*2.-.5;
  if(v.ink.a<.8){
   float2 uv=v.ground;
   float s=grain(floor(uv*14.0));
   float n=grain(floor(uv*2.5));
   float dust=grain(floor(uv*5.0));
   float broken=smoothstep(.25,.8,n)*smoothstep(.35,.68,dust);
   rgb*=1.+(s-.5)*.065+(n-.5)*.034+broken*checker*.105;
   if(s>.984)rgb*=.81;
  }
  rgb=saturate(floor(rgb*46.+.5+checker*.46)/46.);
  #ifndef UNITY_COLORSPACE_GAMMA
  rgb=pow(rgb,2.2);
  #endif
  return half4(rgb,1);
 }
 ENDHLSL
 }
 }
}
