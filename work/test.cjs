const fs=require('fs');eval(fs.readFileSync('work/engine.js','utf8')+'\n'+`
const assert=require('node:assert/strict');
let s=rack();
assert.equal(remaining(s),147);assert.equal(s.balls.length,22);
function pot(i){s.hit={first:i,pots:[i]};s.balls[i].live=false;settle(s)}
for(let i=7;i<22;i++){pot(i);assert.equal(s.target,0);pot(6);assert(s.balls[6].live)}
for(let i=1;i<7;i++){assert.equal(s.target,i+1);pot(i)}
assert.equal(s.score[0],147);assert(s.over);
s=rack();s.score=[0,7];s.target=7;pot(6);assert(s.tie&&s.hand&&s.balls[6].live&&!s.over);pot(6);assert(s.over);
s=rack();s.hit={first:4,pots:[0]};s.balls[0].live=false;settle(s);assert.equal(s.score[1],5);assert(s.hand&&s.balls[0].live);
s=rack();const q=s.balls[0],a=atan2(Y+79-q.y,X*1.5+190-q.x);
console.log('default target',trace(s,a).hit?.n);shoot(s,a,65);while(step(s)){}console.log(s.hit,settle(s));
for(let match=0;match<15;match++){
 s=rack();let fouls=0;
 while(!s.over&&s.shots<200){
  const m=plan(s,match%3);shoot(s,m.a,m.p);while(step(s)){}const res=settle(s);
  if(res.penalty)fouls++;
  assert(s.over||s.balls[0].live);
  assert(s.balls.every(b=>!b.live||Number.isFinite(b.x+b.y)));
 }
 console.log(match,s.shots,s.score,fouls,s.over);
}
`);



