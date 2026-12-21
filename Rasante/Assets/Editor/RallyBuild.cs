using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;
public static class RallyBuild {
 public static void Web(){
  PlayerSettings.productName="Rasante Rally";
  PlayerSettings.companyName="Rasante";
  PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Gzip;
  PlayerSettings.WebGL.decompressionFallback=false;
  PlayerSettings.runInBackground=true;
  PlayerSettings.WebGL.template="APPLICATION:Minimal";
  var report=BuildPipeline.BuildPlayer(new[]{"Assets/Scenes/SampleScene.unity"},"../dist/Rally",BuildTarget.WebGL,BuildOptions.None);
  if(report.summary.result!=BuildResult.Succeeded)throw new System.Exception("Web build failed");
 }
}
