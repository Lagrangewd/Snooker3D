const fs=require('fs'),assert=require('node:assert/strict');
eval(fs.readFileSync('work/engine.js','utf8')+'\n'+`
const size=(j1,j2)=>hypot(j1.x-j2.x,j1.y-j2.y)-j1.r-j2.r;
const openings=jaws.map(a=>Math.min(...jaws.filter(b=>b!==a).map(b=>size(a,b))));
console.log(openings.map(Math.round));
assert.equal(openings.filter(w=>abs(w-80)<1e-7).length,8);
assert.equal(openings.filter(w=>abs(w-85)<1e-7).length,4);
const sample=rack(); assert(sample.balls.every(b=>b.mass===.142));assert.equal(D,52.5);
let runs=0;
for(const k of pockets){
 const a=k.mid?-k.sy*PI/2:atan2(-k.sy,-k.sx);
 let counts=[];
 for(const off of [0,8,-8,26,-26,55,-55]){
  let count=0;
  for(const p of [13,25,50,80,100]){
   const s=rack();s.balls.length=1;
   const b=s.balls[0];
   b.x=k.x-cos(a)*520+off*sin(a);b.y=k.y-sin(a)*520-off*cos(a);
   shoot(s,a,p);let bounce=false;
   while(step(s,(kind)=>{if(kind==='rail')bounce=true})){
    if(b.live)assert(b.x>-70&&b.x<W+70&&b.y>-70&&b.y<H+70);
    if(bounce)break;
   }
   if(!b.live)count++;
   if(abs(off)<=8)assert(!b.live);
   if(abs(off)>=26)assert(bounce);
   runs++;
  }
  counts.push(count);
 }
 console.log(k.x0,k.y0,counts.join(','));
}
for(const i of [1,2]){
 const s=rack(i),q=s.balls[0],b=s.balls[i===2?1:13],k=pockets[i===2?3:1],l=dist(b,k),a=atan2(b.y-q.y+D*(b.y-k.y)/l,b.x-q.x+D*(b.x-k.x)/l);
 shoot(s,a,23);while(step(s)){}const r=settle(s);console.log('drill',i,r);assert.equal(r.points,i);
}
console.log(runs,'pocket trials passed');
`);
