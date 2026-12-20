let tableRenderer,tableMesh;
function useMesh(){
 if(tableRenderer===undefined){
  try{
   tableMesh??=makeTableMesh();
   tableRenderer=gpuRenderer(tableMesh);
  }catch(e){console.warn('Table rendering fallback:', e);tableRenderer=null}
 }
 return tableRenderer;
}
function drawTable(){
 const fp=cueView();
 c.clearRect(0,0,cw,ch);
 if(fp)club();
 c.lineJoin='round';
 const draw=useMesh();
 if(draw){
  if(cam.studio){
   const wall=linear({x:0,y:0},{x:0,y:ch},'#101720','#27343c','#27333b','#151d29');
   c.fillStyle=wall;c.fillRect(0,0,cw,ch);
   // Project a feathered shadow onto the same floor as the feet.
   for(let i=0;i<40;i++){
    const t=i/39;
    poly(rect(305-690*t,-810,266),'rgba(2,5,11,'+(.028*sin(t*PI))+')');
   }
   for(let side=0;side<2;side++)for(let i=0;i<4;i++){
    const p=project(115+(W-230)*i/3,side?H-115:115,-810),r=p.k*175;
    c.save();c.translate(p.x,p.y);c.scale(1,cam.si+.09);
    oval(0,0,r,r,diffuse({x:0,y:0},r,'#030307f0','#04050a94','#03050900'));c.restore();
   }
  }else if(!fp&&!cam.closeup){
   c.save();c.shadowColor='#010309ec';c.shadowOffsetY=13*dpr;c.shadowBlur=28*dpr;poly(rect(90,-102,130),'#080a0d');c.restore();
  }
  if(draw(cam,!fp&&!cam.closeup||cam.exterior)){
   if(!fp&&!cam.closeup&&!cam.studio&&cam.co>.1){
    const lip=max(...rect(138,-69,148).map(p=>project(...p).y));
    const limit=ch-(cw<=660&&ch>=510?115:ch<510?58:ch<730?91:111);
    if(limit>lip){
     c.save();c.globalCompositeOperation='destination-in';
     c.fillStyle=linear({x:0,y:lip},{x:0,y:limit},'#fff',[.34,'#ffffffbf'],'#ffffff00');
     c.fillRect(0,0,cw,ch);c.restore();
    }
   }
   if(!cam.exterior&&!cam.closeup&&!cam.studio){
    for(const [x,y] of spots.slice(2)){
     const p=project(x,y);
     if(p.depth>32)disk(x,y,4,0,'#101e13a6');
    }
   }
   return true;
  }
 }
 drawFlatTable();return false;
}
