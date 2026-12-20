const mural=new Image();
mural.onload=()=>{cache='';dirty=true};
mural.src='data:image/png;base64,BACKDROP_DATA';
let lounge,loom;
function club(){
 if(!lounge||lounge.width!==round(back.width*1.22)||lounge.height!==back.height){
  const t=document.createElement('canvas');t.width=round(back.width*1.22);t.height=back.height;
  const g=t.getContext('2d');g.scale(dpr,dpr);
  g.fillStyle='#130f0d';g.fillRect(0,0,cw,ch);
  if(mural.naturalWidth){
   const w=max(cw*1.24,ch*1.48),h=max(ch*.55,w/3.44);
   g.filter='blur('+max(1,cw/690*dpr)+'px)';
   g.drawImage(mural,(cw*1.22-w)/2,ch*.555-h,w,h);
   g.filter='none';
   const fade=gradient(g.createLinearGradient(0,0,0,ch*.6),['#070b10eb',[.42,'#0f0a0a45'],[.72,'#08050a55'],'#050608fa']);
   g.fillStyle=fade;g.fillRect(0,0,cw*1.22,ch);
   lounge=t;
  }
 }
 c.fillStyle='#0c0b0b';c.fillRect(0,0,cw,ch);
 if(lounge)c.drawImage(lounge,-cw*(.11+.105*sin(angle*2)),-ch*clamp((Math.asin(cam.si)-.166)*.78,-.13,.46),cw*1.22,ch);
}
function felt(){
 const fp=cueView();
 const macro=cam.closeup;
 const top=macro?0:fp?project(game.balls[0].x+cos(angle)*4000,game.balls[0].y+sin(angle)*4000).y:project(cam.uy?W:X,cam.uy?Y:0).y;
 const base=macro||fp?ch:project(cam.uy?0:X,cam.uy?Y:H).y;
 const light=linear({x:0,y:top},{x:0,y:base},'#12561f',[.16,'#187522'],[.46,'#208431'],[.8,'#177a2a'],'#10591e');
 poly(rect(66,0),light);
 c.save();c.clip();
 c.fillStyle=linear({x:0,y:0},{x:cw,y:0},'#0323116a',[.2,'#0a431420'],[.5,'#9dfb530e'],[.8,'#0a431420'],'#0323116a');
 c.fillRect(0,0,cw,ch);
 if(!loom){
  const m=document.createElement('canvas');m.width=m.height=512;
  const g=m.getContext('2d');let seed=1947;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const img=g.createImageData(512,512);
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
   const k=(j*512+i)*4;
   const v=124+(rand()-.5)*178+sin((i+j)*PI*.5)*14+sin((i-2*j)*PI*.25)*7;
   img.data[k]=img.data[k+1]=img.data[k+2]=v;img.data[k+3]=255;
  }
  g.putImageData(img,0,0);
  for(let i=0;i<28000;i++){
   const x=rand()*512,y=rand()*512;
   g.strokeStyle=i%2?'#fff9dd69':'#00080069';g.lineWidth=.5+rand()*.45;
   g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*3-1.5,y-rand()*2.8);g.stroke();
  }
  loom=c.createPattern(m,'repeat');
 }
 c.globalCompositeOperation='overlay';c.globalAlpha=fp?.122:.126;
 c.scale(.9,.76);c.fillStyle=loom;c.fillRect(0,0,cw*1.2,ch*1.4);c.restore();
 if(fp){
  c.save();poly(rect(60,0),null);c.clip();c.globalCompositeOperation='overlay';
  c.globalAlpha=.056;c.scale(2.4,1.4);c.fillStyle=texture();c.fillRect(0,0,cw,ch);c.restore();
 }
}
// Polished phenolic resin. Shade visible normals and reflect a rectangular light rig and the cloth.
const ballsAtlas=new Map();
function ballMap(n,overhead){
 const key=n+8*Number(overhead);
 if(ballsAtlas.has(key))return ballsAtlas.get(key);
 const rgb=[[249,245,220],[225,10,20],[255,192,1],[0,108,52],[129,56,19],[15,66,204],[253,116,151],[12,14,20]][n];
 const size=192,el=document.createElement('canvas');el.width=el.height=size;
 const g=el.getContext('2d'),img=g.createImageData(size,size),data=img.data;
 const smooth=(v,l,w)=>clamp((v-l)/w,0,1);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(x+size*y)*4;
  const u=(x+.5)/96-1,v=(y+.5)/96-1,rr=u*u+v*v;
  if(rr>1)continue;
  const z=sqrt(1-rr),edge=(1-z)**3;
  const ca=overhead?.86:.21,sa=sqrt(1-ca*ca);
  const h=ca*z-sa*v;
  const rx=2*z*u,ry=2*z*h-ca;
  const baseLight=clamp(.31+.62*smooth(h,-.56,1.32)+.155*z-.064*u-.075*rr,.26,1.04);
  const rim=exp(-((h+.71)**2)/.063);
  const shadow=1-.52*smooth(-h,.78,.23);
  const colorBounce=(.17+.42*edge)*smooth(-ry,-.03,.41);
  const yLamp=overhead?-.32:-.646;
  const band=abs(v-yLamp*(1-.65*u*u)-u*.055);
  const gloss=exp(-((band/.19)**2)-((u/.48)**2));
  const lit=1-smooth(band,.044,.022);
  const fixture=lit*(1-smooth(abs(u),.297,.033))*(abs(u)<.015?.32:1);
  const spec=exp(-(((u+.28)/.136)**2+((v+.48)/.082)**2));
  const side=exp(-(((abs(u)-.77)/.04)**2+((v+.28)/.085)**2));
  const wall=exp(-((ry/.16)**2))*(.5+.5*cos(rx*13));
  const shine=fixture*207+gloss*42+spec*52+side*72+edge*29+wall*6;
  for(let a=0;a<3;a++){
   const albedo=rgb[a]*baseLight*(1-.24*edge)*shadow;
   const bounce=[18,73,28][a]*colorBounce+rim*[3,17,7][a]*(n===0?1.4:.85);
   const glint=shine*[1,.997,.937][a];
   data[i+a]=albedo+bounce+glint*(n===0?.36:1)+(n===0?7*z:0);
  }
  data[i+3]=clamp((1-rr)*65,0,1)*255;
 }
 g.putImageData(img,0,0);
 const levels=[el];
 for(let dim=96;dim>=12;dim/=2){
  const pic=document.createElement('canvas');pic.width=pic.height=dim;
  const gc=pic.getContext('2d');gc.imageSmoothingQuality='high';gc.drawImage(levels.at(-1),0,0,dim,dim);levels.push(pic);
 }
 ballsAtlas.set(key,levels);return levels;
}
function sphere(b,fall=0){
 const p=project(b.x,b.y,R-fall*41),r=p.k*R*(1-.44*fall);
 if(p.depth<48||p.x<-r||p.y<-r||p.x>cw+r||p.y>ch+r)return;
 const atlas=ballMap(b.n,cam.si>.52);
 let idx=0;while(idx<4&&atlas[idx].width>r*dpr*3.6)idx++;
 c.save();c.translate(p.x,p.y);
 const ax=(p.x-cam.cx)/cam.F,ay=(p.y-cam.cy)/cam.F;
 if(cueView()){
  const a=atan2(ay,ax);c.rotate(a);c.scale(sqrt(1+ax*ax+ay*ay),1);c.rotate(-a);
 }
 c.globalAlpha=1-fall*.93;
 c.drawImage(atlas[idx],-r,-r,2*r,2*r);
 c.restore();
}
function shadow(b){
 const p=project(b.x,b.y),r=p.k*R;
 if(p.depth<48||p.x<-2*r||p.y<-r||p.x>cw+2*r||p.y>ch+2*r)return;
 const m=cam,k=clamp((m.L*m.si+m.z)/p.depth,.105,1.1);
 c.save();c.translate(p.x,p.y);c.scale(r,r*k);
 oval(.06,.04,2.03,2.03,diffuse({x:.06,y:.04},2.03,'#001304fa',[.35,'#000d04b7'],[.7,'#00160546'],'#04140900'));
 oval(0,0,1.04,1.04,diffuse({x:0,y:0},1.04,'#000501f0','#000804ac','#00180300'));
 c.restore();
}
function sinking(b){
 const f=b.fall,t=clamp((game.hit.age-f.t)/.155,0,1);
 if(t<1)sphere({...b,x:b.x+(f.x-b.x)*t,y:b.y+(f.y-b.y)*t},t*t);
}
