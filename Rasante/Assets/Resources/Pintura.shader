Shader "Rasante/Pintura" {
 Properties { _Tint ("Luz", Vector) = (1,1,1,1) }
 SubShader {
 Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
 Pass {
 Cull Off
 HLSLPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
 struct Varyings { float4 pos: SV_POSITION; half3 rgb: COLOR; };
 float4 _Tint;
 Varyings vert(float4 pos: POSITION, half4 color: COLOR) {
  Varyings o;
  o.pos=TransformObjectToHClip(pos.xyz);
  o.rgb=color.rgb*_Tint.xyz;
  return o;
 }
 half4 frag(Varyings v): SV_Target {
  half3 rgb=v.rgb;
  #ifndef UNITY_COLORSPACE_GAMMA
  rgb=pow(rgb,2.2);
  #endif
  return half4(rgb,1);
 }
 ENDHLSL
 }
 }
}
