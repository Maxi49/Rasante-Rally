// Render-space height field, in metres. Same sample for the tyre contact
// patches, terrain, camera, props, particles and exposed cross-section.
const {sin,cos}=Math
const gain=[1,.38,1.14,.86]
export function height(id,x,z){
 return gain[id]*(2.45*sin(.044*x+.052*z)+1.1*sin(.074*x-.054*z)+.52*cos(.116*z+.021*x))
}
export function attitude(id,x,z,a){
 const u=sin(a),v=cos(a),h=(dx,dz)=>height(id,x+dx,z+dz)
 const front=h(1.39*u,1.39*v),back=h(-1.39*u,-1.39*v)
 const side=h(v,-u)-h(-v,u)
 return [(front+back)*.5,-Math.atan((front-back)/2.78)*180/Math.PI,Math.atan(side*.5)*180/Math.PI]
}

export function lift(vertices,id){
 for(let j=0;j<vertices.length;j+=4)
  vertices[j+1]+=height(id,vertices[j],vertices[j+2])
}
