let prediction=false,simKey='',sim=null;
function forecast(){
 const key=[game.shots,angle,power,spinX,spinY,...game.balls.map(b=>b.live?b.x+','+b.y:'-')].join('|');
 if(key===simKey)return sim;
 const s=structuredClone(game),q=s.balls[0],white=[{x:q.x,y:q.y}],object=[];
 shoot(s,angle,power,spinX,-spinY);
 let alive=true,b=null;
 for(let i=0;alive&&i<Math.ceil(18/dt)+2;i++){
  alive=step(s,(type,force,a,other)=>{
   if(type==='ball'&&!b&&s.hit.first!==null)b=s.balls[s.hit.first];
   // Include the exact turning points between the regular samples.
   if(a===q||other===q)white.push({x:q.x,y:q.y});
   if(b&&(a===b||other===b))object.push({x:b.x,y:b.y});
  });
  if(i%8===0||!alive){
   if(q.live)white.push({x:q.x,y:q.y});
   if(b?.live)object.push({x:b.x,y:b.y});
  }
 }
 simKey=key;sim={white,object,scratch:!q.live,pot:b&&!b.live,ok:b&&legal(b.n,s.target)};
 return sim;
}
function plotForecast(){
 const f=forecast(),inset=view===2;
 c.save();
 const w=min(cw*.27,258,ch*.36),x=cw-w-30,y=ch<510?69:117;
 const pt=inset?(b=>({x:x+w*b.x/W,y:y+w*b.y/W})):b=>project(b.x,b.y,R);
 if(inset){
  c.fillStyle='#091622ed';c.beginPath();c.roundRect(x-10,y-10,w+20,w*.5+20,12);c.fill();
  c.fillStyle='#11513f';c.fillRect(x,y,w,w*.498);
  c.strokeStyle='#c5e4d766';c.lineWidth=1;c.strokeRect(x,y,w,w*.498);
  for(const b of pockets){const p=pt(b);oval(p.x,p.y,3.6,3.6,'#030711')}
  for(const b of game.balls)if(b.live){const p=pt(b);oval(p.x,p.y,2.5,2.5,colors[b.n])}
 }
 for(const [seq,col] of [[f.white,f.scratch?'#ff7d72':'#dbf8ff'],[f.object,!f.ok?'#ff826d':f.pot?'#baff69':'#ffdb74']]){
  if(seq.length<2)continue;
  const arr=seq.map(pt),last=arr.at(-1);
  c.lineCap='round';c.lineJoin='round';c.lineWidth=inset?1.25:2.2;c.strokeStyle=col;
  c.setLineDash(seq===f.white?[5,4]:[]);path(arr,false);c.stroke();c.setLineDash([]);
  const r=inset?3:R*last.k;
  oval(last.x,last.y,r,r,col+'33');c.stroke();
 }
 c.restore();
}
function updateMode(){
 const fp=cueView();
 document.body.classList.toggle('low',fp);
 $('predict').classList.toggle('lit',prediction);
 $('predict').setAttribute('aria-pressed',String(prediction));
 $('predict').disabled=rolling||cpu()||game.over;
 $('aiming').textContent=guideLevel===2?'长线':guideLevel===1?'短线':'关';
 $('predictLabel').textContent=prediction?'预测中':'走位预测';
}
function togglePrediction(){
 if(!ready())return;
 prediction=!prediction;dirty=true;updateMode();
}
function cycleLine(){
 guideLevel=(guideLevel+1)%3;dirty=true;updateMode();
}
let manual=null,modKey='',holdTimer=null;
function clearManual(){
 manual=null;modKey='';pull=0;dirty=true;
 clearTimeout(holdTimer);
}
function adjustCue(e){
 if(!ready())return false;
 if(modKey==='KeyF'){spin(spinX+e.movementX/105,spinY+e.movementY/105);return true}
 if(modKey==='ControlLeft'||modKey==='ControlRight'){powerTo(power-e.movementY*.25);return true}
 if(!manual)return false;
 let t=performance.now(),dy=e.movementY;
 if(dy>0||manual.back>0){
  if(dy<0)manual.speed=manual.speed*.5+.5*(-dy)/clamp(t-manual.time,5,45);
  else manual.speed=0;
  manual.time=t;
  manual.back=clamp(manual.back+dy,0,180);pull=manual.back;dirty=true;
  if(manual.back>14)manual.armed=true;
  if(manual.armed&&manual.back===0){
   const amount=clamp(manual.speed*52,6,100);
   clearManual();powerTo(amount);strike(true);
  }
 }
 return true;
}
