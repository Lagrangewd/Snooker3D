// All profiles are in table millimetres. Positive v points out across the rail.
function profileLine(points,color,width,dash=[]){
 const pts=points.map(p=>project(...p));
 if(pts.some(p=>p.depth<32))return;
 path(pts,false);c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
}
function nap(alpha){
 c.save();c.clip();c.globalCompositeOperation='overlay';c.globalAlpha=alpha;c.fillStyle=loom;c.fillRect(0,0,cw,ch);c.restore();
}
function railGeometry({start,end,r1,r2,at},shadow=false){
 const pt=(u,v,z)=>[...at(u,v),z];
 // Offsetting the same circular jaws as the collision model preserves the throat.
 const curve=(u,r,s,v,z)=>{
  const pts=[],n=shadow?22:24;
  for(let i=0;i<=n;i++){
   const a=i*PI*(shadow?1:.5)/n;
   pts.push(pt(u+s*(r-v)*sin(a),r-(r-v)*cos(a),z));
  }
  return pts;
 };
 const contour=(v,z)=>[...curve(start,r1,-1,v,z).reverse(),...curve(end,r2,1,v,z)];
 return {pt,contour};
}
function cushionShade(rail){
 // Layer offsets of the entire profile so the penumbra wraps around both ends.
 const {contour}=railGeometry(rail,true),n=cam.closeup?48:12;
 for(let j=n;j>0;j--){
  const t=(j-.5)/n;
  poly(contour(11-83*t,0),'rgba(0,17,9,'+(4.25*(1-t)**3/n)+')');
 }
}
function cushion(rail){
 const {start,end,r1,r2,at,vertical,s}=rail,{pt,contour}=railGeometry(rail);
 const p=(u,v,z)=>project(...pt(u,v,z));
 const edge=contour(0,NOSE),a=project(...edge[0]),b=project(...edge.at(-1));
 const near=max(a.k,b.k),lod=near>.58;
 // Evaluate light gradients on a visible part of the rail, even if its midpoint
 // lies behind the eye. Keep the color transitions perpendicular to the rail.
 const onScreen=o=>o.depth>32&&o.x>=-o.k*100&&o.x<cw+o.k*100&&o.y>=-o.k*110&&o.y<ch+o.k*110;
 const mid=onScreen(a)&&!onScreen(b)?start:onScreen(b)&&!onScreen(a)?end:(start+end)/2;
 const shade=(v,z,w,h,...stops)=>across(p(mid-5,v,z),p(mid+5,v,z),p(mid,v,z),p(mid,w,h),...stops);
 const [x,y]=at(mid,0),normal=s*(vertical?cam.ox-cam.L*cam.co*cam.uy-x:cam.oy+cam.L*cam.co*cam.ux-y);
 const visible=normal>0;
 // The rubber has a relieved underside, a rounded striking edge and a sloping top.
 const layer=(v,z,w,h,colors)=>{
  const fill=shade(v,z,w,h,...colors);
  poly([...contour(v,z),...contour(w,h).reverse()],fill);
 };
 const face=[...edge,pt(end+r2-6,62,42),pt(end+12,65,42),pt(start-12,65,42),pt(start-r1+6,62,42)];
 poly(face,'#125124');
 if(visible){
  layer(11,0,0,NOSE,['#03150a',[.18,'#042b14'],[.53,'#095223'],[.86,'#107435'],'#248d46']);
  nap(.17);
  if(lod)layer(11,0,8,11,['#021509d9','#072f1880','#15572200']);
 }
 // Shade each jaw independently in its own tangent frame.
 for(const [u,r,dir] of [[start,r1,-1],[end,r2,1]]){
  const o=p(u,r,NOSE);
  if(o.depth<32||o.x< -o.k*95||o.x>cw+o.k*95||o.y< -o.k*95||o.y>ch+o.k*95)continue;
  const jaw=(v,z)=>dir<0?contour(v,z).slice(0,25).reverse():contour(v,z).slice(-25);
  const base=jaw(11,0),lip=jaw(0,NOSE);
  const endLight=dir*(vertical?cam.oy+cam.L*cam.co*cam.ux-u:cam.ox-cam.L*cam.co*cam.uy-u);
  const startIdx=visible?0:Math.ceil(48/PI*Math.atan2(-normal,max(1,endLight)));
  const endIdx=endLight>0?24:Math.floor(48/PI*Math.atan2(max(0,normal),-endLight));
  if(endIdx<=startIdx)continue;
  const fill=linear(p(u+dir*(r-11),r,0),p(u+dir*r,r,NOSE),'#011009','#042711','#0b4a20','#177a31');
  const side=[...base.slice(startIdx,endIdx+1),...lip.slice(startIdx,endIdx+1).reverse()];
  if(!visible)poly(side,fill);
  poly(side,across(p(u,0,NOSE),p(u,11,0),p(u,0,NOSE),p(u+dir*r,r,NOSE),'#00160900',[.4,'#012f130a'],[.75,'#00220e61'],'#001609ac'));
 }
 const top=shade(0,NOSE,65,42,
  '#35a357',[.09,'#238b42'],[.32,'#1b7b36'],[.72,'#14682e'],[.95,'#0c4921'],'#052410');
 poly(face,top);
 c.save();c.clip();
 for(const [u,r,dir] of [[start,r1,-1],[end,r2,1]]){
  const o=p(u,r,40);if(o.depth<32||o.x< -o.k*100||o.x>cw+o.k*100)continue;
  const fill=across(p(u,0,39),p(u,65,42),p(u,0,39),p(u+dir*r,r,39),'#0b6d2a00',[.52,'#034d2516'],'#00201067');
  poly([pt(u,0,40),pt(u+dir*(r+8),0,40),pt(u+dir*(r+8),70,40),pt(u,70,40)],fill);
 }
 c.restore();
 poly(face,null);nap(.19);
 layer(0,39,2.7,39.8,['#abefaa69','#58c56e76','#3aaa5a12']);
 profileLine(edge,'#94e79092',clamp(near*.84,.65,1.75));
 profileLine([pt(start-12,64,42),pt(end+12,64,42)],'#031e13',max(.75,near*1.45));
}

function pocketTrim(k){
 const {cx,cy,x0,y0,mid,sx,sy}=k;
 const center=project(cx,cy,NOSE),px=center.k,extent=px*210;
 if(!(px>0)||center.depth<32||center.x< -extent||center.x>cw+extent||center.y< -extent||center.y>ch+extent)return;
 const at=(x,y,z=42)=>[x0+sx*x,y0+sy*y,z];
 const uv=(t,v,z)=>mid?[cx+sx*t,cy-sy*v,z]:[cx+sx*(t-v)*Math.SQRT1_2,cy-sy*(t+v)*Math.SQRT1_2,z];
 const r=mid?44:48,span=mid?2.10:1.99,detail=px>.58;
 const ring=(a,r,z)=>uv(r*sin(a),r*cos(a),z);
 const arc=(rr,z,theta=span,n=48)=>Array.from({length:n+1},(_,i)=>ring(theta*(1-i*2/n),rr,z));
 const screen=(t,v,z)=>project(...uv(t,v,z));
 const band=(r1,h1,r2,h2,fill)=>poly([...arc(r1,h1),...arc(r2,h2).reverse()],fill);
 const gloss=(...stops)=>linear({x:center.x-100*px,y:center.y-72*px},{x:center.x+100*px,y:center.y+72*px},...stops);
 // Slate cutout, green cloth rolled down into the opening, and the recessed net.
 const base=project(cx,cy,0);
 // Lined cheeks bridge the return of the rubber and the back of the pocket.
 for(const dir of [-1,1]){
  const cheek=(d,z)=>uv(dir*(r+d),-3,z);
  const opening=[cheek(-4,0),cheek(21,0),cheek(21,39),cheek(-4,39)];
  poly(opening,linear(project(...cheek(-4,0)),project(...cheek(21,0)),'#100a07','#072515','#082b14'));
 }
 for(let j=6;j>=1;j--)disk(cx,cy,r+2+j*2,0,'#00160a14');
 disk(cx,cy,r+2,0,gloss('#093b19','#50a352','#186629','#073115'));
 disk(cx,cy,r,0,diffuse(base,r*px,'#020408','#05080a','#101b13','#062611'));
 disk(cx,cy,r-2,-.6,'#040709');
 c.save();c.clip();
 // Only the far wall is visible through the slate. Clip cords at the front lip.
 const netPt=(i,z)=>ring(i*PI/12,r-2+z*.105,z);
 const viewX=cam.ox-cam.uy*cam.L*cam.co-cx,viewY=cam.oy+cam.ux*cam.L*cam.co-cy;
 const inward=a=>{const p=ring(a,1,0);return (p[0]-cx)*viewX+(p[1]-cy)*viewY<r};
 for(let i=-12;i<12;i++){
  if(!inward(i*PI/12))continue;
  for(let row=0;row<(detail?5:2);row++){
   const z=-2-row*12;
   for(const d of [-1,1]){
    const segment=[netPt(i,z),netPt(i+d,z-12)];
    if(detail)profileLine(segment,'#170e09',px*2.25);
    profileLine(segment,'rgba(231,209,159,'+(.45*exp(-row*.59)*max(.2,cam.co))+')',max(.55,px*1.17));
   }
  }
 }
 if(detail){
  profileLine(arc(r-2,-2,PI,88),'#70553a',2.1*px);
  profileLine(arc(r-2,-2,PI,88),'#dbc38d7d',px,[px*2,px]);
 }
 c.restore();
 // A curved dark liner sits below the folded hide. Draw only inward-facing sections.
 const ids=[];
 for(let i=0;i<48;i++)if(inward(span*(1-(i+.5)/24)))ids.push(i);
 const strip=(i,j)=>{
  const side=[...arc(r,-1).slice(i,j+1),...arc(r,40).slice(i,j+1).reverse()];
  poly(side,linear(screen(0,r,0),screen(0,r,40),'#080707','#231710','#422510','#26120b'));
  poly(side,linear(screen(-r,0,21),screen(r,0,21),'#000000ac','#ad683b25','#050301a3'));
  if(detail&&cam.co>.1){
   nap(.22);
   const seam=arc(r,7).slice(i,j+1);
   profileLine(seam,'#060503aa',px*1.55);
   profileLine(seam,'#a9794e80',px*.92,[px*3,px*2]);
  }
 };
 for(let i=0;i<ids.length;){
  let j=i;while(j+1<ids.length&&ids[j+1]===ids[j]+1)j++;
  strip(ids[i],ids[j]+1);i=j+1;
 }
 // A single U-shaped leather cap, open toward the cloth on both types of pocket.
 const outside=(d=0,z=42)=>{
  if(mid)return [at(-88+d,-64,z),at(-88+d,-145+d,z),at(88-d,-145+d,z),at(88-d,-64,z)];
  const pts=[at(-63,92-d,z),at(-145+d,92-d,z)];
  for(let i=0;i<=40;i++)pts.push(at(-29-(116-d)*cos(i*PI/80),-29-(116-d)*sin(i*PI/80),z));
  pts.push(at(92-d,-145+d,z),at(92-d,-63,z));return pts;
 };
 const shape=[...outside(),...arc(r+1,42)];
 const hide=gloss('#77401e','#ba7741','#e8b677','#c08349','#77411e');
 poly(shape,hide,'#49230f',max(.6,px*1.55));
 c.save();c.clip();
 const highlight=diffuse(center,px*135,'#472107b9',[.36,'#73341174'],[.48,'#f8bd8312'],[.86,'#ffd29d29'],'#5b290f72');
 c.fillStyle=highlight;c.fillRect(center.x-extent,center.y-extent,2*extent,2*extent);
 c.globalCompositeOperation='overlay';c.globalAlpha=.25;c.fillStyle=texture();c.fillRect(center.x-extent,center.y-extent,2*extent,2*extent);c.restore();
 profileLine(outside(2),'#ffda9eaf',max(.6,px*1.7));
 profileLine(outside(5),'#633110a8',max(.45,px*.9));
 const rim=gloss('#643417','#d69656','#ffda96','#d89a59','#502813');
 band(r,35,r+1,42,'#542612');
 band(r,40,r+3,44,rim);
 band(r+3,44,r+6,43,gloss('#875329','#ffd493','#ffe1a9','#ba7845'));
 band(r+6,43,r+8,42,'#79421e');
 profileLine(arc(r+3,44),'#ffe6b17b',max(.55,px));
 if(detail){
  for(const seam of [arc(r+12,42,span-.08),outside(9)]){
   profileLine(seam,'#612d148c',px*1.68);
   profileLine(seam,'#ffe1a9cf',px*1.02,[px*4,px*2.5]);
  }
 }
 // Brass collars follow the timber end grain, separate from the padded facing.
 for(const dir of [-1,1]){
  const end=(u,v,z=42)=>mid?at(dir*(88+u),-v,z):dir>0?at(92+u,-v,z):at(-v,92+u,z);
  const brass=linear(project(...end(0,63)),project(...end(0,145)),'#4a2813','#d3a45b','#fff3b6','#ac7736','#80501f','#ffde8d','#543111');
  poly([end(0,63),end(9,63),end(9,145),end(0,145)],brass,'#291816c0',max(.45,px*.8));
  if(detail)profileLine([end(2,64),end(2,144)],'#fff1b59c',px);
 }
}

