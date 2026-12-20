// Model space is in millimetres. +X runs from the crown of the leather
// tip to the bumper, +Y is the player's right and +Z is the top of the cue.
const CUE_LENGTH=1473.2,TIP=4.75,CROWN=8.5,REST_GAP=12;
const cueProfile=[
 [0,0],[.06,1.008],[.24,2.006],[.55,3.008],[1,4],[1.45,TIP],
 [1.8,4.8],[4.65,4.8],[4.95,4.71],[5.1,4.71],[5.28,4.76],[14.6,4.79],[14.8,4.75],
 [15,4.79],[80,5.05],[190,5.58],[365,6.62],[590,8.27],[820,10.05],[1052,11.86],
 [1060,11.92],[1060.4,11.86],[1061,11.92],[1074,12.02],[1074.6,11.95],[1075,12.03],
 [1210,13.05],[1400,14.34],[1454,14.53],[1456,14.44],[1457,14.04],
 [1458,13.65],[1458.6,13.86],[1468,13.86],[1471.6,12.85],[CUE_LENGTH,10.3],[CUE_LENGTH,0]
];
function cueRadius(x){
 for(let i=1;i<cueProfile.length;i++){
  const [a,r]=cueProfile[i-1],[b,s]=cueProfile[i];
  if(x<=b)return r+(s-r)*clamp((x-a)/(b-a),0,1);
 }
 return 14.5;
}
function makeCueMesh(){
 const vertices=[],indices=[],steps=64;
 for(let i=0;i<cueProfile.length;i++){
  const [x,r]=cueProfile[i],a=cueProfile[max(i-1,0)],b=cueProfile[min(i+1,cueProfile.length-1)];
  const dx=b[0]-a[0],dr=b[1]-a[1],length=hypot(dx,dr);
  for(let j=0;j<=steps;j++){
   const w=TAU*j/steps,s=sin(w),c=cos(w),index=vertices.length/10;
   vertices.push(x,r*s,r*c,-dr/length,s*dx/length,c*dx/length,x,w,1,15);
   if(i&&j)indices.push(index-steps-2,index-steps-1,index,index-steps-2,index,index-1);
  }
 }
 return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices)};
}
function cuePose(q,a,sx,sy,balls){
 const u=cos(a),v=sin(a),right=sx*.59*R,up=-sy*.59*R;
 const x=q.x-v*right,y=q.y+u*right;
 const toEdge=(p,f,w)=>abs(f)<1e-8?Infinity:(p-(f<0?w:0))/f;
 const rail=max(0,min(toEdge(x,u,W),toEdge(y,v,H)));
 // Elevation is held through the stroke. Include the radius of the wood
 // at the obstacle and allow for the shaft sliding forwards after impact.
 let lift=.024;
 if(rail<CUE_LENGTH+224){
  for(const [inset,height] of [[0,NOSE],[5,42.6],[24,43.4]]){
   const along=rail+inset,dz=height-R,len=hypot(along,dz);
   lift=max(lift,atan2(dz,along)+Math.asin(clamp((cueRadius(along+72)+1.2-up)/len,-1,1)));
  }
 }
 for(const b of balls){
  if(!b.live||!b.n)continue;
  const dx=b.x-x,dy=b.y-y,along=-dx*u-dy*v;
  if(along<1||along>CUE_LENGTH+224)continue;
  const cross=-dx*v+dy*u,size=R+cueRadius(along+72)+1;
  if(abs(cross)>size)continue;
  lift=max(lift,Math.asin(clamp((sqrt(size*size-cross*cross)-up)/along,0,1)));
 }
 lift=min(1.24,lift);
 const si=sin(lift),co=cos(lift),axis=[-u*co,-v*co,si],side=[-v,u,0],top=[u*si,v*si,co];
 // Tangency of the domed tip and the cue ball, including off-centre hits.
 const setback=sqrt((R+CROWN)**2-right**2-up**2)-CROWN;
 const tip=[x+axis[0]*setback+top[0]*up,y+axis[1]*setback+top[1]*up,R+si*setback+co*up];
 return {tip,axis,side,top,lift,edge:(rail+up*si)/co-setback,ox:q.x,oy:q.y};
}
function cueAt(p,d){
 return p.tip.map((x,i)=>x+d*p.axis[i]);
}
let stroke=null,pose=null;
function cueView(){return view===2&&(!rolling||!!stroke)&&!game.over}
function startStroke(){
 const q=game.balls[0],base=cuePose(q,angle,spinX,spinY,game.balls);
 const reach=min(13+power*.96,trace(game,angle,power,spinX).len*.8,max(0,(base.tip[2]-6)/base.axis[2]));
 stroke={base,reach};
}
function cueFrame(){
 if(game.over||rolling&&!stroke)return null;
 const base=stroke?stroke.base:cuePose(game.balls[0],angle,spinX,spinY,game.balls);
 const t=stroke?game.hit.age:0;
 const f=clamp(t/.102,0,1),follow=stroke?-stroke.reach*(1-(1-f)**3):0;
 const gap=stroke?follow:REST_GAP+pull;
 return {...base,origin:cueAt(base,gap),gap,opacity:1-clamp((t-.092)/.075,0,1)};
}
function cueShadow(p){
 const start=p.gap,finish=start+CUE_LENGTH;
 // Project a soft pool of shadow on the cloth and a narrower one on the rail.
 function cast(z,near,far,softness){
  near=max(start,near);far=min(finish,far);
  if(near>=far)return;
  const a=cueAt(p,near),b=cueAt(p,far);
  if(min(a[2],b[2])>z+225)return;
  const at=(pos,r,s)=>{
   const h=max(0,pos[2]-z);
   return [pos[0]+p.side[0]*r*s+.085*h,pos[1]+p.side[1]*r*s+.062*h,z];
  };
  const u=cueRadius(near-start),v=cueRadius(far-start);
  const strength=exp(-max(0,a[2]-z)/92)*.052*softness;
  for(let j=1;j<=9;j++){
   const l=j/9,r=u*.65+l*(u*.53+.42*max(0,a[2]-z)),s=v*.65+l*(v*.53+.42*max(0,b[2]-z));
   poly([at(a,r,-1),at(b,s,-1),at(b,s,1),at(a,r,1)],'rgba(0,11,6,'+strength*(1.4-l)+')');
  }
 }
 const edge=p.edge;
 c.save();c.globalAlpha=p.opacity;
 poly(rect(0,0),null);c.clip();
 cast(0,start,min(edge+45,finish,(183-p.tip[2])/p.axis[2]),1);
 c.restore();
 c.save();c.globalAlpha=p.opacity;
 poly(rect(131,43,118),null);c.clip();
 cast(43,edge,min(edge+205,finish),.91);
 c.restore();
}

// The procedural grain is attached to the lathed surface, so individual
// pores and ash chevrons stay put as the player rotates or draws the cue.
const cueGL=`
vec3 cueMaterial(vec3 n,vec3 v,vec3 r){
 float x=uv.x,a=uv.y;
 float skylight=clamp(.52+.43*n.z+.085*n.x-.07*n.y,.21,1.05);
 float t=dot(n,cross(v,cueBasis[0]))/max(length(cross(v,cueBasis[0])),.001);
 float along=dot(n,v);
 float edge=pow(1.-clamp(abs(t),0.,1.),.35);
 float strip=.64*roll((t+.32)*14.)+.43*roll((t+.21)*40.)+.18*roll((t-.67)*12.);
 float glint=roll((t+.27)*3.8)+.44*roll((t-.74)*7.);
 float bounce=max(0.,-n.z)*.19;
 vec3 env=vec3(.13,.295,.155)*bounce+vec3(.063,.072,.08)*(1.-edge);
 float fleck=texelFetch(weave,ivec2(gl_FragCoord.xy)&ivec2(255),0).r-.5;
 float mark=grain(vec2(x*2.45,a*28.));
 if(x<5.1){
  vec2 dome=vec2(sin(a),cos(a))*sqrt(max(0.,x*(17.-x)));
  float dust=grain(dome*6.)*.38+grain(dome*13.)*.31;
  float chalk=1.-smoothstep(1.31,2.54,x+mark*.74);
  vec3 hide=mix(vec3(.17,.113,.082),vec3(.208,.559,.666),chalk);
  hide+=vec3(.045,.079,.095)*roll((x-2.6)/.74);
  hide*=1.-.55*roll((x-4.78)*5.);
  return hide*(skylight+mix(.25*mark,dust,chalk)+.19*fleck+.12*chalk)+env+.032*strip;
 }
 if(x<14.94||(x>=1060.4&&x<1074.6)||(x>1452.&&x<1455.)){
  float seam=min(abs(x-1067.4),min(abs(x-5.14),abs(x-14.91)));
  float light=.32+.48*skylight+.175*sin(t*10.+.7)+.13*r.z+.28*glint;
  vec3 gold=vec3(.982,.694,.314)*light+vec3(1.,.94,.84)*(.96*strip+.27*glint)+env;
  gold*=1.-.84*roll(seam*3.6);
  return gold*(.96+.1*grain(vec2(x*10.,a*2.))+.038*fleck);
 }
 if(x>=1457.)return vec3(.055,.049,.054)*(.41+skylight+.25*fleck)+.046*strip+env*.67;
 float curve=cos(a+.13+.036*sin(x*.036));
 float fibre=a*5.4+.15*sin(x*.047)+.25*sin(x*.012+a*2.);
 float rings=x*.0116+(1.-curve)*2.26+.041*sin(x*.057+3.*a);
 float feather=abs(fract(rings)-.5);
 float focus=1.-smoothstep(.14,.47,fwidth(rings));
 float line=roll(feather/.032)+.48*roll((feather-.066)*55.);
 float grainA=grain(vec2(fibre*2.3,x*.037))*.12+grain(vec2(fibre*7.,x*.073))*.16;
 float pores=grain(vec2(fibre*4.3,x*.25))*.091+fleck*.045;
 float textureAmount=grainA+pores+.024*cos(rings*6.283)-focus*line*.196;
 vec3 ash=vec3(.939,.779,.538)+vec3(.79,.97,.92)*textureAmount;
 ash*=mix(vec3(.69,.77,.81),vec3(1.),smoothstep(13.,66.,x));
 vec3 wood=ash;
 float gloss=.108;
 if(x>910.){
  float chisel=abs(fract(a*.63662+.574)-.5)*2.;
  float splice=915.+135.*pow(chisel,1.57);
  vec3 ebony=vec3(.071,.052,.047)+vec3(.32,.18,.12)*grainA;
  vec3 rose=vec3(.43,.158,.084)+vec3(.74,.52,.39)*textureAmount;
  float w=max(.52,.55*fwidth(x-splice));
  float maples=1155.+175.*pow(1.-chisel,1.45);
  float edgeWidth=clamp(.47*fwidth(x-maples),.75,18.);
  ebony=mix(ebony,vec3(.95,.76,.462),smoothstep(-edgeWidth,edgeWidth,x-maples));
  ebony=mix(ebony,rose,smoothstep(5.-edgeWidth,5.+edgeWidth,x-maples));
  ebony=mix(ebony,vec3(.069,.045,.043),smoothstep(22.-edgeWidth,22.+edgeWidth,x-maples));
  wood=mix(ash,ebony,smoothstep(-w,w,x-splice));
  gloss=mix(.108,.27,smoothstep(-w,w,x-splice));
 }
 return wood*skylight*(.76+.24*edge)+env+vec3(1.,.96,.884)*gloss*(strip+.62*glint+.086*along);
}
`;
// Canvas fallback for machines without WebGL2. Project the same taper and
// split the shaft into short spans so perspective also affects the lighting.
function flatCue(p){
 const center=(d)=>project(...p.origin.map((x,i)=>x+p.axis[i]*d));
 const gold=['#5a3818','#db9f4a','#fff7c2','#ad6825','#68401d'];
 const ash=['#694727','#cb9d60','#ffeabb','#eaca91','#a37640','#64421d'];
 const butt=['#120e13','#39251d','#8e7460','#251815','#0c0a0c'];
 const sections=[0,1.5,5,15,35,75,135,190,245,295,340,380,415,450,490,530,570,620,760,915,1060,1075,1160,1240,1400,1454,1457,CUE_LENGTH];
 for(let i=1;i<sections.length;i++){
  const d=sections[i-1],e=sections[i],a=center(d),b=center(e);
  if(a.depth<28||b.depth<28)continue;
  const l=hypot(b.x-a.x,b.y-a.y)||1,nx=(b.y-a.y)/l,ny=(a.x-b.x)/l;
  const edge=(q,w,s)=>({x:q.x+nx*w*s*q.k,y:q.y+ny*w*s*q.k});
  const start=max(2.7,cueRadius(d)),end=cueRadius(e),point=(u)=>edge(a,start,u),last=(u)=>edge(b,end,u);
  const paint=d<1.5?['#294d52','#8ecacc','#1a4751']:d<5?['#160f10','#775646','#161316']:d<15||d===1060||d===1454?gold:d<915?ash:butt;
  path([point(-1),last(-1),last(1),point(1)]);
  c.fillStyle=linear(point(-1),point(1),...paint);c.fill();
  if(d>=15&&d<915)for(let k=-4;k<=4;k++){
   const t=.205*k;
   line(point(t+.022*sin(k+d*.03)),last(t+.022*sin(k+e*.03)),k%2?'#682d131c':'#fff6db26',.6);
  }
 }
}
function drawCue(p){
 c.save();c.globalAlpha=p.opacity;
 const draw=useMesh();
 if(!draw||!draw(cam,false,p))flatCue(p);
 c.restore();
}

