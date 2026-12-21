// Unity 6000.7 WebGL clears ONLY the alpha plane of the default framebuffer
// to 1 after its final linear-to-sRGB blit. The URP color texture already has
// the right alpha, including the outline of every branch. Keep that output
// for the menu. Limit the guard to this player's context and never change
// RGB, offscreen clears, depth clears, or the opaque races.
export function preserveBoardAlpha(gl,frame){
 const clear=gl.clear.bind(gl)
 gl.clear=function(mask){
  if(frame[45]>0 && mask===gl.COLOR_BUFFER_BIT && !gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)){
   const [r,g,b,a]=gl.getParameter(gl.COLOR_WRITEMASK)
   if(a&&!r&&!g&&!b && gl.getParameter(gl.COLOR_CLEAR_VALUE)[3]===1)return
  }
  clear(mask)
 }
}
