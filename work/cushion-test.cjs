const fs=require('node:fs'),assert=require('node:assert/strict');
const source=['engine.js','club.js'].map(n=>fs.readFileSync('work/'+n,'utf8')).join('\n');
eval(source+'\n'+`
const energy=b=>b.vx**2+b.vy**2+.4*b.side**2;
const approx=(a,b,e=1e-7)=>assert(abs(a-b)<e,a+' != '+b);
let tests=0;
for(const speed of [16,50,250,1500,3800,5120]){
 for(let deg=-89;deg<90;deg++){
  for(const sx of [-1,-.25,0,.25,1]){
   const a=deg*PI/180;
   const b={vx:speed*sin(a),vy:-speed*cos(a),side:speed*sx*.48};
   const e=energy(b),slip=b.side-b.vx;
   rebound(b,0,1);
   assert(b.vy>0&&energy(b)<e);
   assert(abs(b.side-b.vx)<=abs(slip)+1e-7);
   if(!sx)assert(hypot(b.vx,b.vy)<speed);
   if(deg===0&&sx)assert(b.vx*sx>0);
   tests++;
  }
 }
}
console.log(tests,'angle/speed/spin combinations passed');
function solo(x,y){
 const s=rack();s.balls.length=1;Object.assign(s.balls[0],{x,y});return s;
}
let n=0;
function compare(x,y,u,v,p,sx,at){
 const s=solo(x,y),a=atan2(v,u),pred=trace(s,a,p,sx);
 assert(!pred.hole&&pred.reachable);
 const q=s.balls[0];
 shoot(s,a,p,sx);
 let contacts=0;
 while(!contacts&&step(s,(type,speed,b)=>{
  if(contacts++)return;
  assert.equal(type,'rail');
  approx(b.x,pred.x);approx(b.y,pred.y);
  if(at){approx(at[0],b.x);approx(at[1],b.y)}
  const l=hypot(b.vx,b.vy);
  approx(b.vx/l,pred.rx);approx(b.vy/l,pred.ry);
 })){}
 assert(contacts);n++;
}
for(const r of rails)for(const p of [24,54,100])for(const sx of [-1,0,1]){
 const at=r.at((r.start+r.end)/2,-R),nx=r.vertical?r.s:0,ny=r.vertical?0:r.s;
 for(const d of [-2,0,.35,2]){
  const u=-nx+d*ny,v=-ny-d*nx;
  compare(at[0]-100*u,at[1]-100*v,u,v,p,sx,at);
 }
}
for(const j of jaws)for(const p of [24,54,100])for(const sx of [-1,0,1]){
 for(const theta of [.02,.12,.24,.39,.58]){
  const c=j.s*cos(theta),d=j.dir*sin(theta);
  const nx=j.vertical?c:d,ny=j.vertical?d:c;
  const at=[j.x+nx*(j.r+R),j.y+ny*(j.r+R)];
  compare(at[0]+nx*98,at[1]+ny*98,-nx,-ny,p,sx,at);
 }
}
console.log(n,'actual vs preview, all 6 rails and 12 jaws passed');
for(const r of rails){
 const at=r.at((r.start+r.end)/2,-R),u=r.vertical?r.s:0,v=r.vertical?0:r.s;
 const s=solo(at[0]+88*u,at[1]+88*v);
 const obj={...s.balls[0],x:at[0],y:at[1],n:1};
 s.balls.push(obj);shoot(s,atan2(-v,-u),100);
 let bumps=0,touches=0;
 for(let i=0;i<100;i++){
  step(s,(t,v)=>{if(t==='rail'){touches++;if(v>80)bumps++}});
  for(const b of s.balls)assert(min(b.x,b.y,W-b.x,H-b.y)>=R-1e-7);
  assert(dist(obj,s.balls[0])>=D-1e-6);
 }
 assert.equal(bumps,1);assert(touches<=2);
 assert(s.balls[0].vx*u+s.balls[0].vy*v>100);
 const slide=solo(...at);
 shoot(slide,atan2(u,-v),23);
 for(let i=0;i<140;i++)step(slide,()=>assert.fail('parallel rail chatter'));
 approx((slide.balls[0].x-at[0])*u+(slide.balls[0].y-at[1])*v,0);
}
console.log('6 frozen-ball combinations and 6 parallel slides passed');
let game=solo(541,610),angle=PI/2,power=100,spinX=0,spinY=0;
const seq=forecast().white;
let lastY=0,count=0;
for(const p of seq)if(abs(p.y-R)<1e-7||abs(p.y-H+R)<1e-7){
 if(abs(lastY-p.y)>1){count++;lastY=p.y}
}
console.log(count,'consecutive bends on a full-power forecast');assert(count>=3);
`);
