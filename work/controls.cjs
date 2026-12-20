const fs=require('fs'),assert=require('node:assert/strict');
const code=fs.readFileSync('work/engine.js','utf8')+'\n'+fs.readFileSync('work/club.js','utf8');
eval(code+'\n'+`
let game=rack(),angle=-.056508111462067794,power=65,spinX=0,spinY=0;
let pulls=0,pull=0,dirty=false,hitAnim=null;
const ready=()=>true,powerTo=x=>power=x,strike=()=>{pulls++;hitAnim={t:500}};
for(const dy of [4,30]){
 manual={back:0,speed:0,time:performance.now()};
 adjustCue({movementY:75});
 assert.equal(pull,75);
 clearManual();assert.equal(pull,0);assert(!manual);
 manual={back:0,speed:0,time:performance.now()};
 adjustCue({movementY:75});
 while(manual){manual.time=performance.now()-12;adjustCue({movementY:-dy})}
 console.log('stroke',dy,power);
 if(dy===4)assert(power<25);else assert(power>80);
}
assert.equal(pulls,2);
for(let i=0;i<45;i++){
 game=rack(i%3);
 spinX=[0,.3,-.75][i%3];spinY=[.3,-.5,0][i%3];
 angle=i*.71;power=10+2*i;
 const guess=forecast();assert(!game.hit);
 shoot(game,angle,power,spinX,-spinY);while(step(game)){}
 assert.equal(guess.scratch,!game.balls[0].live);
 if(!guess.scratch)assert(dist(guess.white.at(-1),game.balls[0])<1e-6);
 if(game.hit.first!==null){
  const o=game.balls[game.hit.first];
  assert.equal(guess.pot,!o.live);
  if(o.live)assert(dist(guess.object.at(-1),o)<1e-6);
 }
}
console.log('Manual stroke, cancellation, 45 forecast cases passed');
`);
