mergeInto(LibraryManager.library,{
 RRCount:function(i){var rr=window.rasante;return rr && rr.mesh[i]?rr.mesh[i].length:0;},
 RRCopy:function(i,ptr){HEAPF32.set(window.rasante.mesh[i],ptr>>2);},
 RRFrame:function(ptr){
  var rr=window.rasante;
  if(!rr||!rr.frame)return 0;
  HEAPF32.set(rr.frame,ptr>>2);
  rr.live=performance.now();
  return rr.revision;
 },
 RRAtlas:function(ptr){HEAPU8.set(window.rasante.art,ptr);}
});
