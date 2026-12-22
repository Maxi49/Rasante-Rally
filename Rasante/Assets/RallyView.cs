using UnityEngine;
using System.Runtime.InteropServices;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

// World and liveries are emitted as contiguous unindexed, flat-colour triangles.
// A single packed camera + transform buffer crosses the WebAssembly boundary per frame.
public sealed class RallyView : MonoBehaviour {
 [DllImport("__Internal")] static extern int RRCount(int slot);
 [DllImport("__Internal")] static extern void RRCopy(int slot,[Out] float[] buffer);
 [DllImport("__Internal")] static extern int RRFrame([Out] float[] buffer);
 const int Count=8;
 readonly Mesh[] meshes=new Mesh[Count];
 readonly Transform[] bodies=new Transform[Count];
 readonly float[] frame=new float[64];
 int revision;
 Camera cam;
 readonly MeshRenderer[] renderers=new MeshRenderer[Count];
 Material trackPaint,boardPaint,paint;
 UniversalRenderPipelineAsset pipeline;
 float boardScale;
 UniversalAdditionalCameraData urp;
 bool raceHDR,racePost;
 // The browser shares a single WebGL player between the transparent
 // menu diorama and the opaque race. Restore the original camera on exit.
 void SetView(bool board){
  var material=board?boardPaint:trackPaint;
  if(material==paint)return;
  cam.backgroundColor=board?Color.clear:new Color(.31f,.47f,.44f);
  if(pipeline)pipeline.renderScale=board?boardScale:1f;
  cam.allowHDR=!board && raceHDR;
  if(urp)urp.renderPostProcessing=!board && racePost;
  paint=material;
  foreach(var r in renderers)r.sharedMaterial=material;
 }
 [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
 static void Create() {
 #if UNITY_WEBGL && !UNITY_EDITOR
  WebGLInput.captureAllKeyboardInput=false;
  new GameObject("Rasante").AddComponent<RallyView>();
 #endif
 }
 void Start(){
  cam=Camera.main;
  if(!cam)cam=gameObject.AddComponent<Camera>();
  cam.orthographic=true;cam.nearClipPlane=.1f;cam.farClipPlane=300;
  cam.clearFlags=CameraClearFlags.SolidColor;
  pipeline=GraphicsSettings.currentRenderPipeline as UniversalRenderPipelineAsset;
  if(pipeline)boardScale=pipeline.renderScale;
  raceHDR=cam.allowHDR;
  if(cam.TryGetComponent(out urp))racePost=urp.renderPostProcessing;
  trackPaint=new Material(Resources.Load<Shader>("Pintura"));
  boardPaint=new Material(Resources.Load<Shader>("Maqueta"));
  for(int i=0;i<Count;i++){
   var go=new GameObject(i==0?"Tramo":i==7?"Estela":"Piloto "+i);
   var m=meshes[i]=new Mesh(){indexFormat=IndexFormat.UInt32};
   if(i==7)m.MarkDynamic();
   go.AddComponent<MeshFilter>().sharedMesh=m;
   var r=renderers[i]=go.AddComponent<MeshRenderer>();
   r.shadowCastingMode=ShadowCastingMode.Off;r.receiveShadows=false;
   bodies[i]=go.transform;
  }
  SetView(true);
 }
 float[] scratch=new float[0];
 Vector3[] pos=new Vector3[0]; Color32[] rgb=new Color32[0]; int[] indices=new int[0];
 void Upload(int k){
  int size=RRCount(k),count=size/4;var m=meshes[k];m.Clear();
  if(count==0)return;
  if(scratch.Length<size){
   scratch=new float[size];pos=new Vector3[count];rgb=new Color32[count];indices=new int[count];
   for(int i=0;i<count;i++)indices[i]=i;
  }
  RRCopy(k,scratch);
  for(int i=0,j=0;i<count;i++,j+=4){
   pos[i]=new Vector3(scratch[j],scratch[j+1],scratch[j+2]);
   int c=(int)scratch[j+3];
   byte texture=(byte)(c<0?128:255);
   if(c<0)c=~c;
   rgb[i]=new Color32((byte)(c>>16),(byte)(c>>8),(byte)c,texture);
  }
  m.SetVertices(pos,0,count);m.SetColors(rgb,0,count);m.SetIndices(indices,0,count,MeshTopology.Triangles,0);
 }
 void LateUpdate(){
  int rev=RRFrame(frame);if(rev==0)return;
  // Slots 44–51 are populated exclusively by the menu renderer.
  bool board=frame[45]>0;
  SetView(board);
  // The orthographic zoom ratio is display-only. Board meshes stay at 1:1.
  float carScale=board||frame[54]<=0?1f:frame[54];
  if(revision!=rev){
   Upload(0);
   // Car meshes are immutable across menu, races and sector changes.
   if(revision==0)for(int i=1;i<7;i++)Upload(i);
   revision=rev;
  }
  Upload(7);
  cam.orthographicSize=frame[3];
  cam.transform.rotation=Quaternion.Euler(frame[4],frame[2]*Mathf.Rad2Deg,0);
  cam.transform.position=new Vector3(frame[0],frame[44],frame[1])-cam.transform.forward*120;
  paint.SetVector("_Tint",new Vector4(frame[5],frame[6],frame[7],board?frame[45]:1));
  if(board)paint.SetVector("_Board",new Vector4(frame[0],frame[1],Mathf.Cos(frame[2]),-Mathf.Sin(frame[2])));
  for(int i=1,j=8;i<=6;i++,j+=6){
   bodies[i].gameObject.SetActive(frame[j+5]>0);
   bodies[i].localScale=Vector3.one*carScale;
   bodies[i].SetPositionAndRotation(new Vector3(frame[j],frame[j+3],frame[j+1]),Quaternion.Euler(frame[45+i],frame[j+2]*Mathf.Rad2Deg,frame[j+4]));
  }
 }
}
