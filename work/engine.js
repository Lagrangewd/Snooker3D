'use strict';
const W=3569,H=1778,X=W/2,Y=H/2,R=26.25,D=R*2,B=737,DR=292,PI=Math.PI,TAU=2*PI;
const {hypot,abs,sqrt,sin,cos,atan2,min,max,round,exp}=Math;
const clamp=(x,l,h)=>max(l,min(x,h)),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const spots=[null,null,[B,Y+DR],[B,Y-DR],[B,Y],[X,Y],[X*1.5,Y],[W-324,Y]];
const names=['白球','红球','黄球','绿球','棕球','蓝球','粉球','黑球'];
const colors=['#fffdf0','#fc1729','#ffcf0c','#10aa54','#a44c1e','#1874ff','#ff8ab3','#252533'];
// Distances are millimetres, time is in seconds and mass is in kg.
const MASS=.142, NOSE=39, CORNER=80, MIDDLE=85;
const cr=46,mr=35,ct=(CORNER/2+cr)*Math.SQRT2-cr,mt=MIDDLE/2+mr;
const throat=(ct-cr)*.5;
const pockets=[],rails=[],jaws=[];
for(const side of [0,1]){
 const y=side*H,x=side*W,s=side?-1:1;
 for(const x0 of [0,X,W]){
  const mid=x0===X,sx=x0===0?1:-1;
  pockets.push({x:x0+(mid?0:sx*throat),y:y+s*(mid?-mr:throat),x0,y0:y,mid,sx,sy:s,
    cx:x0-(mid?0:sx*23),cy:y-s*(mid?59:23),r:mid?44:48});
 }
 // One rounded cushion nose at each end. The same arcs generate graphics and contacts.
 for(const [vertical,start,end,r1,r2] of [[false,ct,X-mt,cr,mr],[false,X+mt,W-ct,mr,cr],[true,ct,H-ct,cr,cr]]){
  const at=(u,v)=>vertical?[x-s*v,u]:[u,y-s*v];
  const a=at(start,0),b=at(end,0);
  const rail={a,b,at,start,end,r1,r2,vertical,s};
  rails.push(rail);
  for(const [u,r,dir] of [[start,r1,-1],[end,r2,1]]){
   const [jx,jy]=at(u,r);jaws.push({x:jx,y:jy,r,dir,vertical,s});
  }
 }
}
// Swept centre against the finite straights, circular knuckles and pocket
// throats. With a unit vector t is distance; with a velocity it is time.
function firstBoundary(x,y,vx,vy,limit){
 const ex=x+vx*limit,ey=y+vy*limit;
 if(min(x,ex,W-x,W-ex,y,ey,H-y,H-ey)>R+1e-7)return null;
 let next=null;
 function record(t,nx,ny,hole){
  if(t>limit||t< -1e-7)return;
  limit=max(0,t);next={t:limit,nx,ny,hole};
 }
 for(const r of rails){
  const speed=(r.vertical?vx:vy)*r.s;
  if(speed>=-1e-8)continue;
  const gap=r.s*(r.vertical?x-r.a[0]:y-r.a[1])-R;
  if(gap< -1e-5)continue;
  const t=-max(0,gap)/speed;
  if(t>limit)continue;
  const along=r.vertical?y+vy*t:x+vx*t;
  if(along>=r.start-1e-7&&along<=r.end+1e-7)record(t,r.vertical?r.s:0,r.vertical?0:r.s);
 }
 const vv=vx*vx+vy*vy;
 for(const j of jaws){
  const dx=x-j.x,dy=y-j.y,r=R+j.r,dot=dx*vx+dy*vy;
  if(dot>=0)continue;
  const miss=dx*vy-dy*vx,disc=r*r*vv-miss*miss;
  if(disc<=0)continue;
  const t=max(0,(-dot-sqrt(disc))/vv);
  if(t>limit)continue;
  const cx=dx+vx*t,cy=dy+vy*t;
  if(j.dir*(j.vertical?cy:cx)<-1e-7||j.s*(j.vertical?cx:cy)<-1e-7)continue;
  const l=hypot(cx,cy);
  if(l>0&&(cx*vx+cy*vy)/l< -1e-7)record(t,cx/l,cy/l);
 }
 for(const k of pockets){
  const nx=k.mid?0:k.sx*Math.SQRT1_2,ny=k.mid?k.sy:k.sy*Math.SQRT1_2;
  const vn=vx*nx+vy*ny;
  if(vn>=-1e-8)continue;
  const dx=x-k.x,dy=y-k.y,t=-(dx*nx+dy*ny)/vn;
  if(t>limit||t< -1e-7)continue;
  const offset=(dx+vx*t)*ny-(dy+vy*t)*nx;
  if(abs(offset)<=(k.mid?MIDDLE:CORNER)/2-R+1e-6)record(t,0,0,k);
 }
 return next;
}
// side is the peripheral speed from vertical spin, positive for right
// English. Floor and cushion losses are combined in an effective 2D bounce.
function rebound(b,nx,ny){
 const incoming=-(b.vx*nx+b.vy*ny);
 if(incoming<=0)return 0;
 const restitution=.87-.105*clamp((incoming-1100)/3600,0,1);
 const normal=(1+restitution)*incoming;
 const slip=nx*b.vy-ny*b.vx+b.side;
 // Friction opposes slip. Limit the tangential impulse at grazing angles.
 const tangent=-clamp(.192*slip,-.14*normal,.14*normal);
 b.vx+=normal*nx-tangent*ny;b.vy+=normal*ny+tangent*nx;
 b.side+=2.5*tangent; // I = 2/5 m R²
 return incoming;
}

function rack(drill=0){
 const balls=[];
 function add(n,x,y){balls.push({n,x,y,mass:MASS,vx:0,vy:0,side:0,live:true})}
 add(0,604,Y+207);
 for(let n=2;n<=7;n++)add(n,...spots[n]);
 if(drill===1){
  for(const [l,r,count] of [[B,X,5],[X,X*1.5,5],[X*1.5,W-324,4],[W-324,W,1]]){
   for(let j=1;j<=count;j++)add(1,l+(r-l)*j/(count+1),Y);
  }
  Object.assign(balls[0],{x:2250,y:1340});
 }else if(drill===2){
  Object.assign(balls[0],{x:1300,y:735});
 }else for(let i=0;i<5;i++)for(let j=0;j<=i;j++)add(1,X*1.5+D+3+i*(D+.12)*.8660254,Y+(j-i/2)*(D+.12));
 return {balls,drill,turn:0,score:[0,0],run:0,best:[0,0],target:drill===2?2:1,shots:0,hand:!drill,tie:false,over:false};
}
function legal(n,t){return t===0?n>1:n===t}
function reds(s){return s.balls.filter(b=>b.live&&b.n===1).length}
function remaining(s){return reds(s)*8+(s.target===0?7:0)+s.balls.reduce((v,b)=>v+(b.live&&b.n>=2?b.n:0),0)}
function valid(s,x,y,b){return x>=R&&x<=W-R&&y>=R&&y<=H-R&&!s.balls.some(o=>o!==b&&o.live&&hypot(o.x-x,o.y-y)<D+.01)}
function spot(s,b){
 const [x,y]=spots[b.n];
 const put=(a,c)=>{if(!valid(s,a,c,b))return false; Object.assign(b,{x:a,y:c,live:true,vx:0,vy:0,side:0});return true};
 if(put(x,y))return;
 for(let i=7;i>=2;i--)if(put(...spots[i]))return;
 for(const dir of [1,-1])for(let i=1;i<W;i++)if(put(x+dir*i,y))return;
}
function inHand(s){
 const b=s.balls[0];s.hand=true;
 for(let r=0;r<=DR;r+=12)for(let j=0;j<64;j++){
  const a=PI/2+PI*j/63,x=B+r*cos(a),y=Y+r*sin(a);
  if(valid(s,x,y,b)){Object.assign(b,{x,y,vx:0,vy:0,live:true,side:0});return}
 }
}
const dt=1/480,spinDecay=.997998;
const shotSpeed=(p,mass=MASS)=>(220+p*49)*MASS/mass;
function shoot(s,a,p,sx=0,sy=0){
 const v=shotSpeed(p,s.balls[0].mass);
 s.hand=false;s.shots++;
 Object.assign(s.balls[0],{vx:v*cos(a),vy:v*sin(a),side:sx*v*.48});
 s.hit={first:null,pots:[],follow:sy,age:0,angle:a};
}
function ballImpact(a,b,i,j,h,notify){
 let x=b.x-a.x,y=b.y-a.y;
 const l=hypot(x,y);if(l<1e-7)return;
 x/=l;y/=l;
 const vn=(a.vx-b.vx)*x+(a.vy-b.vy)*y;
 if(vn<=0)return;
 const impulse=1.956*vn/(1/a.mass+1/b.mass),k=impulse/a.mass;
 const side=clamp((a.side+b.side)*.035,-k*.045,k*.045);
 a.vx-=k*x+side*y;a.vy-=k*y-side*x;
 b.vx+=impulse/b.mass*x+side*y;b.vy+=impulse/b.mass*y-side*x;
 a.side-=2.5*side;b.side-=2.5*side;
 if(i===0&&h.first===null){
  h.first=j;
  const f=h.follow*vn*.56*exp(-.74*h.age);
  a.vx+=f*cos(h.angle);a.vy+=f*sin(h.angle);a.side*=.72;
 }
 notify?.('ball',vn,a,b);
}
// Advance to the earliest impact, then integrate the remainder with the
// new velocities. A frozen ball can hit the rail and another ball in one tick.
function moveBalls(bs,h,notify){
 let left=dt;
 for(let pass=0;left>1e-10&&pass<64;pass++){
  let t=left,i=-1,j=-1,boundary=null;
  for(let idx=0;idx<bs.length;idx++){
   const a=bs[idx];if(!a.live||(!a.vx&&!a.vy))continue;
   const hit=firstBoundary(a.x,a.y,a.vx,a.vy,t);
   if(hit){t=hit.t;i=idx;j=-1;boundary=hit}
   for(let k=0;k<bs.length;k++){
    const b=bs[k];if(!b.live||k===idx||(k<idx&&(b.vx||b.vy)))continue;
    const x=b.x-a.x,vx=a.vx-b.vx;
    if(abs(x)>D+abs(vx)*t+1e-7)continue;
    const y=b.y-a.y,vy=a.vy-b.vy;
    if(abs(y)>D+abs(vy)*t+1e-7)continue;
    const approach=x*vx+y*vy;
    if(approach<=1e-5)continue;
    const vv=vx*vx+vy*vy,cross=x*vy-y*vx,disc=D*D*vv-cross*cross;
    if(disc<=1e-10)continue;
    const impact=max(0,(approach-sqrt(disc))/vv);
    if(impact>t)continue;
    t=impact;i=min(idx,k);j=max(idx,k);boundary=null;
   }
  }
  for(const b of bs)if(b.live&&(b.vx||b.vy)){b.x+=b.vx*t;b.y+=b.vy*t}
  left-=t;
  if(i===-1)return;
  const a=bs[i];
  if(j!==-1)ballImpact(a,bs[j],i,j,h,notify);
  else if(boundary.hole){
   const k=boundary.hole;
   h.pots.push(i);a.live=false;
   a.fall={t:h.age,x:k.cx,y:k.cy};a.vx=a.vy=a.side=0;
   notify?.('pot',1,a);
  }else{
   const speed=rebound(a,boundary.nx,boundary.ny);
   if(i===0)h.follow*=.45;
   notify?.('rail',speed,a);
  }
 }
}
function rollingLoss(speed){return speed>14?max(0,1-dt*(350/speed+.092)):0}
function step(s,notify){
 const h=s.hit,bs=s.balls;h.age+=dt;
 moveBalls(bs,h,notify);
 let moving=false;
 for(const b of bs){
  if(!b.live)continue;
  b.side*=spinDecay;
  if(!b.vx&&!b.vy)continue;
  const speed=hypot(b.vx,b.vy);
  // A slow ball can topple over the last few millimetres of the slate lip.
  if(speed<165&&min(b.x,b.y,W-b.x,H-b.y)<R){
   for(const k of pockets){
    const dx=(b.x-k.x)*k.sx,dy=(b.y-k.y)*k.sy;
    const depth=k.mid?dy:(dx+dy)*Math.SQRT1_2;
    const side=k.mid?abs(dx):abs(dx-dy)*Math.SQRT1_2;
    if(depth<12&&depth>=0&&side<(k.mid?MIDDLE:CORNER)*.5-R){
     const g=1750*dt*(k.mid?1:Math.SQRT1_2);
     if(!k.mid)b.vx-=k.sx*g;
     b.vy-=k.sy*g;
    }
   }
  }
  const k=rollingLoss(hypot(b.vx,b.vy));b.vx*=k;b.vy*=k;
  if(k)moving=true;
 }
 return (moving||h.pots.some(i=>h.age-bs[i].fall.t<.155))&&h.age<18;
}
function settle(s){
 const {first,pots}=s.hit,bs=s.balls,t=s.target,p=s.turn;
 const n=first===null?-1:bs[first].n, on=t||(n>1?n:4);
 const bad=pots.filter(i=>bs[i].n!==on);
 let reason=pots.includes(0)?'白球落袋':n<0?'未碰球':!legal(n,t)?'先碰'+names[n]:bad.length?'误入'+names[bs[bad[0]].n]:'';
 const penalty=reason?max(4,on,n,...pots.map(i=>bs[i].n)):0;
 const points=penalty?0:pots.length*on;
 const last=t===7&&(points||penalty);
 bs.forEach(b=>{delete b.fall;b.vx=b.vy=b.side=0});
 for(const i of [...pots].sort((a,b)=>bs[b].n-bs[a].n)){
  if(bs[i].n>1&&(penalty||t===0))spot(s,bs[i]);
 }
 if(points){
  s.score[p]+=points;s.run+=points;s.best[p]=max(s.best[p],s.run);
  s.target=t===1?0:t===0?(reds(s)?1:2):min(7,t+1);
 }else{
  s.score[1-p]+=penalty;s.run=0;
  if(s.mode!=='solo')s.turn=1-p;
  if(t<=1)s.target=reds(s)?1:2;
 }
 if(last&&s.mode!=='solo'&&s.score[0]===s.score[1]){
  s.tie=true;s.run=0;spot(s,bs[6]);inHand(s);s.turn=1-p;
 }else if(last)s.over=true;
 else if(!bs[0].live)inHand(s);
 delete s.hit;
 return {reason,penalty,points,n};
}
// Use the same cast, travel losses and cushion impulse as an actual shot.
function trace(s,a,power=56,sx=0){
 const q=s.balls[0],u=cos(a),v=sin(a);
 const face=firstBoundary(q.x,q.y,u,v,W+H);
 let len=face?.t??W+H,hit=null;
 for(const b of s.balls){
  if(!b.live||!b.n)continue;
  const x=b.x-q.x,y=b.y-q.y,p=x*u+y*v,d=D*D-(x*v-y*u)**2;
  if(d<=0||p<=0)continue;
  const t=p-sqrt(d);
  if(t<len){len=max(0,t);hit=b}
 }
 const x=q.x+u*len,y=q.y+v*len,hole=!hit&&!!face?.hole;
 let rx=0,ry=0,reachable=true;
 if(!hit&&face&&!hole){
  let speed=shotSpeed(power,q.mass),side=sx*speed*.48,toGo=len;
  while(speed>0&&toGo>speed*dt){
   toGo-=speed*dt;speed*=rollingLoss(speed);side*=spinDecay;
  }
  reachable=speed>0;
  if(!reachable){speed=1;side=0}
  const b={vx:u*speed,vy:v*speed,side};
  rebound(b,face.nx,face.ny);
  const l=hypot(b.vx,b.vy)||1;rx=b.vx/l;ry=b.vy/l;
 }
 return {hit,x,y,u,v,len,hole,rx,ry,reachable};
}
function blocked(s,a,b,skip){
 const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
 return s.balls.some(o=>{
  if(!o.live||!o.n||o===skip)return false;
  const t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/l,0,1);
  return (a.x+t*dx-o.x)**2+(a.y+t*dy-o.y)**2<(D-.05)**2;
 });
}
function plan(s,level=1){
 const q=s.balls[0],options=[];
 for(const b of s.balls){
  if(!b.live||!legal(b.n,s.target))continue;
  for(const k of pockets){
   const l=dist(k,b),u=(k.x-b.x)/l,v=(k.y-b.y)/l,g={x:b.x-D*u,y:b.y-D*v},d=dist(g,q);
   const cut=((g.x-q.x)*u+(g.y-q.y)*v)/d;
   if(cut<.32||g.x<R||g.y<R||g.x>W-R||g.y>H-R||blocked(s,q,g,b)||blocked(s,b,k,b))continue;
   const a=atan2(g.y-q.y,g.x-q.x),p=clamp((sqrt(860*(d+(l+270)/(cut*cut)))-180)/49,14,94);
   options.push({a,p,value:cut*2.4-d/2400-l/2000+b.n*.09,b});
  }
 }
 options.sort((a,b)=>b.value-a.value);
 let best=options[0];
 if(!best){
  const aims=[];
  for(const b of s.balls){
   if(!b.live||!legal(b.n,s.target))continue;
   for(const offset of [0,.55,-.55,.92,-.92]){
    const a=atan2(b.y-q.y,b.x-q.x)+Math.asin(D*offset/max(D,dist(q,b))),t=trace(s,a);
    if(t.hit&&legal(t.hit.n,s.target))aims.push({a,p:clamp(19+t.len/105,22,59),value:abs(offset)*.24-t.len/W});
   }
  }
  best=aims.sort((a,b)=>b.value-a.value)[0];
  if(!best){
   for(let i=0;i<180;i++){
    const a=i*TAU/180,t=trace(s,a);if(t.hit||t.hole)continue;
    const u=t.rx,v=t.ry;
    const s2={balls:[{n:0,x:t.x,y:t.y},...s.balls.slice(1)]};
    const r=trace(s2,atan2(v,u));
    if(r.hit&&legal(r.hit.n,s.target)){best={a,p:56};break}
   }
  }
 }
 const a=best?.a??Math.random()*TAU;
 return {a:a+(Math.random()-.5)*[.033,.012,.0022][level],p:best?.p??45};
}
