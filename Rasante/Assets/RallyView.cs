using UnityEngine;
using System.Runtime.InteropServices;
using UnityEngine.Rendering;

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
 Material paint;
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
  cam.backgroundColor=new Color(.31f,.47f,.44f);
  paint=new Material(Resources.Load<Shader>("Pintura"));
  for(int i=0;i<Count;i++){
   var go=new GameObject(i==0?"Tramo":i==7?"Estela":"Piloto "+i);
   var m=meshes[i]=new Mesh(){indexFormat=IndexFormat.UInt32};
   if(i==7)m.MarkDynamic();
   go.AddComponent<MeshFilter>().sharedMesh=m;
   var r=go.AddComponent<MeshRenderer>();
   r.shadowCastingMode=ShadowCastingMode.Off;r.receiveShadows=false;r.sharedMaterial=paint;
   bodies[i]=go.transform;
  }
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
   int c=(int)scratch[j+3];rgb[i]=new Color32((byte)(c>>16),(byte)(c>>8),(byte)c,255);
  }
  m.SetVertices(pos,0,count);m.SetColors(rgb,0,count);m.SetIndices(indices,0,count,MeshTopology.Triangles,0);
 }
 void LateUpdate(){
  int rev=RRFrame(frame);if(rev==0)return;
  if(revision!=rev){for(int i=0;i<7;i++)Upload(i);revision=rev;}
  Upload(7);
  cam.orthographicSize=frame[3];
  cam.transform.rotation=Quaternion.Euler(frame[4],frame[2]*Mathf.Rad2Deg,0);
  cam.transform.position=new Vector3(frame[0],0,frame[1])-cam.transform.forward*120;
  paint.SetVector("_Tint",new Vector4(frame[5],frame[6],frame[7],1));
  for(int i=1,j=8;i<=6;i++,j+=6){
   bodies[i].gameObject.SetActive(frame[j+5]>0);
   bodies[i].SetPositionAndRotation(new Vector3(frame[j],frame[j+3],frame[j+1]),Quaternion.Euler(0,frame[j+2]*Mathf.Rad2Deg,frame[j+4]));
  }
 }
}
