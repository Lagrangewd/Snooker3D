const canvas=$('game'),ctx=canvas.getContext('2d'),back=document.createElement('canvas');
let cw,ch,dpr,cam,cache='',c=ctx,grain;
function resize(){
 cw=max(1,innerWidth);ch=max(1,innerHeight);dpr=min(2,max(devicePixelRatio||1,min(1.6,sqrt(3100000/(cw*ch)))));
 canvas.width=back.width=round(cw*dpr);canvas.height=back.height=round(ch*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);back.getContext('2d').setTransform(dpr,0,0,dpr,0,0);cache='';
}
function camera(){
 const tall=ch>cw*1.03,fp=cueView();
 if(fp){
  const elevation=max(tilt,pose.lift+.131);
  cam={ox:pose.ox,oy:pose.oy,ux:-sin(angle),uy:cos(angle),si:sin(elevation),co:cos(elevation),F:min(cw*1.08,ch*1.4),L:598,cx:cw/2,cy:ch*.632,z:R};
 }else{
  const compact=cw<=660&&ch>=510;
  const top=compact?134:ch<510?74:ch<730?110:139,bt=compact?142:ch<510?82:ch<730?119:148;
  const width=(tall?H:W)+310,height=(tall?W:H)+310;
  const L=view===1?1e8:tall?19200:10200;
  const room=view!==1&&!tall?min(36,ch*.048):0,space=max(1,ch-top-bt-room),ratio=height*.5/L;
  let si=view===1?1:clamp(space/(cw*.90)*width/height,.58,.924),co=sqrt(1-si*si);
  const k=min(cw*(tall?.94:.92)*(1-ratio*co)/width,space*(1-(ratio*co)**2)/(height*si+100*co));
  cam={ox:X,oy:Y,ux:tall?0:1,uy:tall?1:0,si,co,F:L*k,L,cx:cw/2,cy:top+space*.5-k*si*height*.5*ratio*co/(1-(ratio*co)**2)-8*k,z:0};
 }
}
function project(x,y,z=0){
 const m=cam,dx=x-m.ox,dy=y-m.oy,dz=z-m.z,u=m.ux*dx+m.uy*dy,v=-m.uy*dx+m.ux*dy;
 const depth=m.L-v*m.co-dz*m.si,k=m.F/max(22,depth);
 return {x:m.cx+u*k,y:m.cy+(v*m.si-dz*m.co)*k,k,depth};
}
function world(x,y,z=R){
 const m=cam,dy=y-m.cy,dz=z-m.z,v=(dy*(m.L-dz*m.si)+m.F*dz*m.co)/(m.si*m.F+dy*m.co),u=(x-m.cx)*(m.L-v*m.co-dz*m.si)/m.F;
 return {x:m.ox+u*m.ux-v*m.uy,y:m.oy+u*m.uy+v*m.ux};
}
function path(points,close=true){
 c.beginPath();for(const p of points)c.lineTo(p.x,p.y);if(close)c.closePath();
}
function poly(pts,fill,edge,w=1){
 let pp=pts.map(p=>project(...p));
 if(pp.some(p=>p.depth<32)){
  const out=[];
  for(let j=0;j<pts.length;j++){
   let l=(j+1)%pts.length,p=pts[j],q=pts[l],a=pp[j],b=pp[l];
   if(a.depth>=32)out.push(a);
   if((a.depth>=32)!==(b.depth>=32)){
    let t=(32-a.depth)/(b.depth-a.depth);out.push(project(...p.map((v,i)=>v+t*(q[i]-v))));
   }
  }pp=out;
 }
 path(pp);if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function line(p,q,color,w=1){
 if(p.depth<22||q.depth<22)return;
 path([p,q],false);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function oval(x,y,rx,ry,col){
 c.beginPath();c.ellipse(x,y,abs(rx),abs(ry),0,0,TAU);c.fillStyle=col;c.fill();
}
function gradient(g,list){list.forEach((v,i)=>Array.isArray(v)?g.addColorStop(...v):g.addColorStop(i/(list.length-1),v));return g}
function linear(p,q,...list){return gradient(c.createLinearGradient(p.x,p.y,q.x,q.y),list)}
function across(a,b,p,q,...list){
 const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy||1;
 const dot=((q.x-p.x)*dx+(q.y-p.y)*dy)/l;
 return linear(p,{x:q.x-dx*dot,y:q.y-dy*dot},...list);
}
function diffuse(p,r,...list){return gradient(c.createRadialGradient(p.x,p.y,0,p.x,p.y,r),list)}
function texture(){
 if(!grain){
  const t=document.createElement('canvas');t.width=t.height=320;
  let g=t.getContext('2d'),img=g.createImageData(320,320);
  for(let i=0;i<img.data.length;i+=4){
   let v=Math.random()*255;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255
  }
  g.putImageData(img,0,0);grain=c.createPattern(t,'repeat');
 }
 return grain;
}
function rect(d,z,r=0){
 const pts=[];
 for(const [x,y,a] of [[W+d-r,H+d-r,0],[-d+r,H+d-r,PI/2],[-d+r,-d+r,PI],[W+d-r,-d+r,PI*1.5]]){
  for(let j=0;j<=8;j++)pts.push([x+r*cos(a+j*PI/16),y+r*sin(a+j*PI/16),z]);
 }
 return pts;
}
function disk(x,y,r,z,fill,stroke,lw=1){
 const pts=[];
 for(let i=0;i<48;i++)pts.push([x+r*cos(i*PI/24),y+r*sin(i*PI/24),z]);
 poly(pts,fill,stroke,lw);
}
function wood(a,b,f){
 const [x1,y1]=a,[x2,y2]=b,len=hypot(x2-x1,y2-y1),dx=(x2-x1)/len,dy=(y2-y1)/len;
 const at=(u,v,z=NOSE)=>[x1+dx*u+dy*v*f,y1+dy*u-dx*v*f,z];
 const p=(u,v)=>project(...at(u,v));
 const strip=(l,h,col)=>poly([at(0,l),at(len,l),at(len,h),at(0,h)],col);
 strip(58,145,across(p(0,58),p(len,58),p(len/2,58),p(len/2,145),'#1e0909','#87301e','#531d15','#69271a','#391315','#120d10'));
 c.save();c.clip();
 let seed=317;
 function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const fine=view===2&&!rolling;
 for(let i=0;i<(fine?24:90);i++){
  let v=59+rand()*88,phase=rand()*6;
  const pts=[];
  for(let j=0;j<14;j++)pts.push(project(...at(len*j/13,v+2.6*sin(phase+j*.69)+rand()*.75)));
  path(pts,false);c.lineWidth=.3+rand()*.85;c.strokeStyle=i%3?'#f9a5671b':'#0e030840';c.stroke();
 }
 c.restore();
 strip(64,68,'#110c0c');strip(69,70.8,'#e6ad745c');strip(131,134,'#d59e5b88');
 strip(139,142,'#fdaa7573');
 strip(73,130,linear(p(0,100),p(len,100),'#1b080e63','#f2a67c15','#ffdd9c26','#1a060f61'));
}
function drawFlatTable(){
 const fp=cueView();
 c.clearRect(0,0,cw,ch);
 if(fp)club();
 c.lineJoin='round';
 if(!fp){
  c.save();c.shadowColor='#000e';c.shadowOffsetY=18*dpr;c.shadowBlur=32*dpr;poly(rect(141,-56,114),'#08060b');c.restore();
  for(const [z,col] of [[-65,'#100b0b'],[-56,'#804227'],[-51,'#251619'],[-38,'#422016'],[-34,'#231213'],[0,'#100b10'],[7,'#af763f'],[12,'#49241c'],[29,'#1c1212'],[37,'#855139']])poly(rect(144,z,116),col);
  const mid=project(X,H+145,-14);
  if(cam.uy===0&&cam.co>.2){
   c.save();c.translate(mid.x,mid.y);c.scale(1,cam.co+.1);
   c.textAlign='center';c.textBaseline='middle';c.font='bold '+max(8,mid.k*28)+'px Georgia';c.fillStyle='#f7d69e';c.fillText('—   S N O O K E R   —',0,0);c.restore();
  }
 }
 poly(rect(145,NOSE,116),'#311716','#a4734a',.7);
 felt();
 for(const rail of rails)cushionShade(rail);
 const chalk='#eef9db9a';
 line(project(B,0),project(B,H),chalk,1);
 let last;
 for(let j=0;j<=80;j++){
  const a=PI/2+PI*j/80,p=project(B+DR*cos(a),Y+DR*sin(a));
  if(last)line(last,p,chalk,1);last=p;
 }
 for(const [x,y] of spots.slice(2))disk(x,y,4,0,'#182914cc');
 for(const i of [0,1]){
  const y=H*i,x=W*i,f=i?-1:1;
  wood([0,y],[X,y],f);wood([X,y],[W,y],f);wood([x,0],[x,H],-f);
 }
 for(const k of pockets)pocketTrim(k);
 for(const rail of rails)cushion(rail);
}

function guide(){
 const q=game.balls[0],t=trace(game,angle,power,spinX),g=project(t.x,t.y,R);
 const hue=t.hole||t.hit&&!legal(t.hit.n,game.target)?'#ff9980':'#fff';
 c.save();c.lineCap='round';
 poly(rect(62,R),null);c.clip();
 const a=project(q.x+t.u*(R+8),q.y+t.v*(R+8),R);
 if(view===2){
  const edge=(l,w)=>[q.x+t.u*l-t.v*w,q.y+t.v*l+t.u*w,R];
  poly([edge(R,-R*.58),edge(t.len,-R*.58),edge(t.len,R*.58),edge(R,R*.58)],hue==='#fff'?'#efffea26':'#ffa38056',hue==='#fff'?'#f1ffe990':'#ff907b',1);
 }
 line(a,g,'#ffffff58',1);
 c.setLineDash([5,6]);line(a,g,'#ffffffe0',1.55);c.setLineDash([]);
 if(t.hit){
  let b=t.hit,nx=(b.x-t.x)/D,ny=(b.y-t.y)/D,vn=nx*t.u+ny*t.v;
  const x=t.u-nx*vn,y=t.v-ny*vn;
  const len=guideLevel===2?min(1380,270+vn*1080):260;
  let out=project(b.x+nx*len,b.y+ny*len,R),bp=project(b.x,b.y,R);
  line(bp,out,linear(bp,out,hue,'#ffffff00'),2);
  if(hypot(x,y)>.08){
   let end=project(t.x+x*410,t.y+y*410,R);
   line(g,end,linear(g,end,'#ffffffaa','#ffffff00'),1.5);
  }
 }else if(!t.hole&&t.reachable){
  const out=project(t.x+t.rx*384,t.y+t.ry*384,R);
  line(g,out,linear(g,out,'#ffffffac','#ffffff00'),1.6);
 }
 // The elevated ball silhouette can project above the cloth at low angles.
 c.restore();c.save();
 oval(g.x,g.y,g.k*R,g.k*R,'#ffffff1c');c.lineWidth=1.45;c.strokeStyle=hue;c.stroke();
 c.restore();
}
// A ball on the rear side of the near cushion sits partly behind the lip.
// Restore just that piece of the cached table above the ball sprites.
function coverNearCushion(list){
 if(cueView()||cam.co<.03)return;
 const near=cam.uy===1?(b=>b.x):(b=>H-b.y);
 if(!list.some(b=>near(b)<68)&&!game.hit?.pots.length)return;
 for(const r of rails){
  if(cam.uy===1?(!r.vertical||r.s<0):(r.vertical||r.s>0))continue;
  const {contour,pt}=railGeometry(r);
  c.save();
  poly([...contour(0,NOSE),pt(r.end+r.r2-1,67,43),pt(r.start-r.r1+1,67,43)],null);
  c.clip();c.drawImage(back,0,0,cw,ch);c.restore();
 }
}
function paint(){
 pose=cueFrame();
 camera();
 const k=[cw,ch,view,cam.ux,cam.uy,cam.si,cam.ox,cam.oy,cam.L].join();
 if(k!==cache){c=back.getContext('2d');drawTable();cache=k;c=ctx}
 ctx.clearRect(0,0,cw,ch);ctx.drawImage(back,0,0,cw,ch);
 const list=(displayBalls||game.balls).filter(b=>b.live).sort((a,b)=>project(b.x,b.y).depth-project(a.x,a.y).depth);
 if(pose)cueShadow(pose);
 for(const b of list)shadow(b);
 if(!rolling&&!game.over&&game.hand&&view!==2&&!cpu()){
  const q=game.balls[0],p=project(q.x,q.y,R);
  c.save();c.setLineDash([2.5,3.5]);oval(p.x,p.y,p.k*R+6,p.k*R+6,'#d8ffab09');c.strokeStyle='#efffc7b0';c.stroke();c.restore();
 }
 const predicting=!rolling&&!game.over&&prediction&&!cpu();
 if(!rolling&&!game.over&&guideLevel&&!cpu()&&(!predicting||view===2))guide();
 if(predicting&&view!==2)plotForecast();
 if(rolling&&game.hit)for(const i of game.hit.pots)sinking(game.balls[i]);
 for(const b of list)sphere(b);
 coverNearCushion(list);
 if(pose){
  drawCue(pose);
  const q=(displayBalls||game.balls)[0];
  if(q.live&&project(...pose.origin).depth>project(q.x,q.y,R).depth)sphere(q);
 }
 if(predicting&&view===2)plotForecast();
}
