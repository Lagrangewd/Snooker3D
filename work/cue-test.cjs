const fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('work/'+n,'utf8').trim();
const ui=read('ui.js');
const source=[read('engine.js'),read('cue.js'),ui.slice(ui.indexOf('function backLength'),ui.indexOf('function strike(')),
 ui.slice(ui.indexOf('let last=0,elapsed='),ui.indexOf('function tick('))].join('\n');
eval(source+'\n'+`
const {vertices:verts,indices:idx}=makeCueMesh();
assert(verts.every(Number.isFinite)&&idx.every(i=>i<verts.length/10));
const near=(x,y,eps=1e-7)=>assert(abs(x-y)<eps,x+' ≠ '+y);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
near(CUE_LENGTH,58*25.4);near(cueRadius(1.45)*2,9.5);
for(let i=0;i<verts.length;i+=10)near(hypot(verts[i+3],verts[i+4],verts[i+5]),1,1e-6);
const spins=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.6,.8],[-.8,-.6]];
let poses=0;
for(const [sx,sy] of spins)for(let i=0;i<36;i++)for(const x of [R,46,85,201,559,1666,W-R]){
 const a=TAU*i/36,q={x,y:840,n:0,live:true},p=cuePose(q,a,sx,sy,[q]);
 near(dot(p.axis,p.side),0);near(dot(p.top,p.axis),0);near(dot(p.top,p.side),0);
 near(hypot(...p.axis),1);
 const cap=cueAt(p,CROWN);
 near(hypot(cap[0]-x,cap[1]-q.y,cap[2]-R),R+CROWN);
 for(const d of [0,5,24,42,85,150,370,650,1040,1450]){
  const tip=cueAt(p,d);
  assert(tip[2]>cueRadius(d)*cos(p.lift),'cloth penetration');
 }
 poses++;
}
for(const [sx,sy] of spins)for(const d of [R,40,170,500,1000,1330]){
 const q={x:d,y:640,n:0,live:true},p=cuePose(q,0,sx,sy,[q]);
 for(const [inc,h] of [[0,NOSE],[5,42.6],[24,43.4]]){
  const along=p.edge+inc/cos(p.lift),z=cueAt(p,along)[2];
  assert((z-h)*cos(p.lift)>cueRadius(max(5,along))-.03,'intersects cushion, spin '+sx+','+sy+' distance '+d);
 }
 const q2={...q,x:X},obj={...q,x:X-64,n:1},p2=cuePose(q2,0,sx,sy,[q2,obj]);
 const vec=[obj.x-p2.tip[0],obj.y-p2.tip[1],R-p2.tip[2]],t=dot(vec,p2.axis);
 assert(sqrt(dot(vec,vec)-t*t)>R+cueRadius(t),'intersects obstructing ball');
}
console.log(poses,'cue poses, rounded-tip tangency, rails and obstructing balls passed');
let power,pull=0,game,rolling=true;
for(power=1;power<=100;power++){
 for(pull of [0,backLength(power)]){
  const h=swing(0),total=h.back+h.pause+h.forward;
  near(swingDistance(h,0),pull);near(swingDistance(h,total),-REST_GAP);
  near(swingDistance(h,h.back),h.travel);
  for(let i=0;i<total;i++)assert(swingDistance(h,i)>=-REST_GAP);
 }
}
function finish(){rolling=false}
let event;function sound(type,speed,b){if(type==='rail')event=[b.x,b.y]}
let count=0;
for(const fps of [24,30,50,60,90,120,144,165])for(const zoom of [1,.5])for(const p of [32,75,100]){
 game=rack();game.balls.length=1;Object.assign(game.balls[0],{x:526,y:500});
 shoot(game,-1.26,p,.3);elapsed=0;rolling=true;event=null;
 const ref=structuredClone(game);
 for(let i=0;i<fps*3&&!event;i++){
  const shown=advanceFrame(zoom/fps);
  if(event){
   near(shown[0].x,event[0]);near(shown[0].y,event[1]);near(event[1],R);
   count++;
  }
 }
 assert(event);
 while(ref.hit.age<game.hit.age-1e-8)step(ref);
 near(dist(game.balls[0],ref.balls[0]),0);
}
console.log('200 stroke cycles and',count,'frame rate/replay checks passed');
`);
const output=fs.readFileSync('outputs/Snooker3D.html','utf8');
for(const f of ['engine.js','cue.js','club.js','ui.js','render.js','surfaces.js','table-gpu.js','inspect.js'])assert(output.includes(read(f).replace('BACKDROP_DATA',()=>fs.readFileSync('work/club.png').toString('base64'))),f+' is out of date');
console.log('Bundled program and artwork match disk');
