// The macro lens uses the same mesh and shader as the playing camera.
function inspectCue(section,turn,zoom){
 const [focus,scale,azimuth,from,to]=[
  [15,14.7,-.49,0,29],
  [229,4.37,-.41,141,317],
  [1100,1.47,-.24,846,1354]
 ][section];
 const background=diffuse({x:447,y:67},548,'#41545c',[.52,'#202f39'],'#0a111b');
 c.fillStyle=background;c.fillRect(0,0,cw,ch);
 function display(offset,mag,a,cy,pitch){
  const co=cos(a),si=sin(a),cs=cos(turn),sn=sin(turn);
  const L=1760/mag;
  cam={ox:0,oy:0,ux:1,uy:0,si:sin(pitch),co:cos(pitch),F:L*mag,L,cx:410,cy,z:0};
  const axis=[co,si,0],side=[-si*cs,co*cs,sn],top=[si*sn,-co*sn,cs];
  const origin=[-offset*co,-offset*si,0];
  drawCue({origin,axis,side,top,opacity:1});
 }
 c.save();c.beginPath();c.rect(0,0,820,370);c.clip();
 c.save();c.translate(411,283);c.rotate(Math.atan2(sin(azimuth)*.63,cos(azimuth)));c.scale(1,.15);
 oval(0,0,557,557,diffuse({x:0,y:0},557,'#05090fcc','#03080d00'));
 c.restore();display(section?focus:focus/min(1.5,max(1,zoom/100)),scale*zoom/100,azimuth,186,.68);
 c.restore();
 c.fillStyle='#0a121dee';c.fillRect(0,370,820,90);
 c.fillStyle='#d3efe424';c.fillRect(0,370,820,.9);
 const mag=724/CUE_LENGTH;
 const left=48+from*mag-12,right=48+to*mag+12;
 c.fillStyle='#bcf68212';c.strokeStyle='#c2fa88a6';c.lineWidth=1.35;
 c.beginPath();c.roundRect(left,392,right-left,46,7);c.fill();c.stroke();
 display(CUE_LENGTH/2,mag,0,415,PI/2);
}
// A separate inspection camera reuses the playing mesh. It never changes aim.
function inspectPocket(){
 if(rolling||hitAnim||charge||review||modal.open)return;
 const q=game.balls[0],score=k=>((k.x-q.x)*cos(angle)+(k.y-q.y)*sin(angle))/max(1,dist(k,q));
 let selected=pockets.reduce((best,k,i)=>score(k)>score(pockets[best])?i:best,0);
 const names=['左上角袋','上中袋','右上角袋','左下角袋','下中袋','右下角袋'];
 const positions=['袋内','袋外','整台','球杆'];
 const parts=['皮头','前节','后把'];
 let section=0;
 const angles=[43,23,21,100],rotation=[0,0,.54,0];
 let mode=0,frameId=0;
 const tabs=useMesh()?'<div class="lensTabs options">'+positions.map((n,i)=>'<button data-lens="'+i+'">'+n+'</button>').join('')+'</div>':'';
 panel('模型细节',tabs+'<canvas id="detail" width="1640" height="920" aria-label="三维近景，拖动可改变角度"></canvas><div class="lensBar"><div id="pocketMap">'+names.map((n,i)=>'<button aria-label="'+n+'" title="'+n+'" data-slot="'+i+'"></button>').join('')+'</div><div class="options" id="cueMap">'+parts.map((n,i)=>'<button data-part="'+i+'">'+n+'</button>').join('')+'</div><div id="sizeInfo"></div><span id="rotateHint">拖动画面旋转</span><label><span id="lensLabel">俯角</span><input aria-label="俯视角度" id="pitch" type="range" min="12" max="90" value="43"></label></div>');
 const detail=$('detail'),pitch=$('pitch'),buttons=[...$('pocketMap').children],choices=[...modal.querySelectorAll('[data-lens]')];
 const pieces=[...$('cueMap').children];
 const studio=()=>{
  const phi=rotation[2],elev=angles[2]*PI/180,L=6900;
  cam={studio:true,ox:X,oy:Y,ux:cos(phi),uy:sin(phi),si:sin(elev),co:cos(elev),F:L,L,cx:0,cy:0,z:-336};
  const bounds=[...rect(142,51),...rect(-6,-812)].map(p=>project(...p));
  const x=bounds.map(p=>p.x),y=bounds.map(p=>p.y);
  const s=min(cw*.934/(max(...x)-min(...x)),ch*.87/(max(...y)-min(...y)));
  cam.F=L*s;cam.cx=(cw-s*(min(...x)+max(...x)))/2;cam.cy=(ch-s*(min(...y)+max(...y)))/2;
 };
 function refresh(){
  frameId=0;
  if(!modal.open||!detail.isConnected)return;
  const k=pockets[selected],a=atan2(-k.sy,k.mid?0:-k.sx)+rotation[mode]+(mode===1?PI:0),elev=angles[mode]*PI/180;
  const save={cw,ch,view,dpr,cam,c};
  try{
   cw=820;ch=460;dpr=2;view=0;
   c=detail.getContext('2d');c.setTransform(2,0,0,2,0,0);
   if(mode===3){inspectCue(section,rotation[3],angles[3]);return}
   const outside=mode===1,L=outside?815:620;
   if(mode===2)studio();
   else cam={closeup:true,exterior:outside,ox:k.cx,oy:k.cy,ux:-sin(a),uy:cos(a),si:sin(elev),co:cos(elev),F:L*(outside?1.35:2.16),L,cx:cw/2,cy:ch*(outside?.48:.468),z:outside?-70:11};
   if(drawTable())return;
   const list=game.balls.filter(b=>b.live&&(mode===2||dist(b,k)<420)).sort((a,b)=>project(b.x,b.y).depth-project(a.x,a.y).depth);
   for(const b of list)shadow(b);
   for(const b of list)sphere(b);
  }finally{({cw,ch,view,dpr,cam,c}=save)}
 }
 function schedule(){if(!frameId)frameId=requestAnimationFrame(refresh)}
 function select(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected&&mode!==2));
  choices.forEach((b,i)=>{b.classList.toggle('sel',i===mode);b.setAttribute('aria-pressed',i===mode)});
  const k=pockets[selected],cue=mode===3;
  $('pocketMap').style.display=cue?'none':'grid';
  $('cueMap').style.display=cue?'flex':'none';
  pieces.forEach((b,i)=>{b.classList.toggle('sel',i===section);b.setAttribute('aria-pressed',i===section)});
  $('lensLabel').textContent=cue?'缩放':'俯角';
  $('rotateHint').textContent=cue?'左右旋转 · 上下缩放':'拖动画面旋转';
  pitch.setAttribute('aria-label',cue?'球杆放大比例':'俯视角度');
  const specs=['<b>9.5 mm 皮头</b><small>黄铜先角</small>','<b>白蜡木前节</b><small>全长 58 英寸</small>','<b>乌木后把</b><small>枫木与花梨木拼接</small>'];
  $('sizeInfo').innerHTML=cue?specs[section]:mode===2?'<b>12 英尺</b><small>台面 '+W+' × '+H+' mm</small>':'<b>'+names[selected]+'</b><small>袋宽 '+(k.mid?MIDDLE:CORNER)+' mm</small>';
  pitch.max=cue?170:90;pitch.min=cue?60:mode===2?9:12;pitch.value=angles[mode];schedule();
 }
 buttons.forEach((b,i)=>b.onclick=()=>{selected=i;if(mode===2)mode=0;select()});
 pieces.forEach((b,i)=>b.onclick=()=>{section=i;angles[3]=100;select()});
 choices.forEach((b,i)=>b.onclick=()=>{mode=i;select()});
 pitch.oninput=()=>{angles[mode]=Number(pitch.value);schedule()};
 let dragState;
 detail.onpointerdown=e=>{
  detail.setPointerCapture(e.pointerId);
  dragState={x:e.clientX,y:e.clientY,angle:rotation[mode],pitch:angles[mode]};
 };
 detail.onpointermove=e=>{
  if(!dragState||!detail.hasPointerCapture(e.pointerId))return;
  if(mode===3){
   rotation[3]=dragState.angle+(e.clientX-dragState.x)/detail.clientWidth*TAU;
   pitch.value=dragState.pitch-(e.clientY-dragState.y)/detail.clientHeight*120;
   pitch.oninput();return;
  }
  const turn=dragState.angle+(e.clientX-dragState.x)/detail.clientWidth*(mode===2?4.8:2);
  rotation[mode]=mode===2?turn:clamp(turn,-.75,.75);
  pitch.value=dragState.pitch+(e.clientY-dragState.y)/detail.clientHeight*79;
  pitch.oninput();
 };
 detail.onlostpointercapture=()=>dragState=null;
 detail.ondblclick=()=>{angles[mode]=[43,23,21,100][mode];rotation[mode]=[0,0,.54,0][mode];select()};
 select();
}
$('inspect').onclick=inspectPocket;
