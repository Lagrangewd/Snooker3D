const icons={
 down:'M6 9l6 6 6-6',volume:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 refresh:'M4 11a8 8 0 1 1 2 7M4 4v7h7',help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 4.7 2.5Q12 12.4 12 14M12 17h.01',full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',cue:'M3 18.5 18.5 3l2.5 2.5L5.5 21 3 18.5ZM14 8l2 2M21 17.8a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0',
 cube:'M12 2 3 7v10l9 5 9-5V7L12 2Zm0 20V12M3 7l9 5 9-5',table:'M2 5h20v14H2zM6 5v14M6 9a3 3 0 1 1 0 6M16 12h.01',eye:'M1 12Q12-4 23 12 12 28 1 12ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',undo:'M9 5 3 11l6 6M3 11h12q6 0 6 6v2',play:'M6 4v16l14-8z',close:'M6 6l12 12M18 6 6 18'
};
function icon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const modes={ai:'人机对战',local:'同屏双人',solo:'单人练习'},modal=$('modal');
let game,frame=1,level=1,view=innerWidth>innerHeight&&innerHeight>500?2:0,guideLevel=1,tilt=.166,angle=0,power=65,spinX=0,spinY=0,pull=0;
let rolling=false,dirty=true,enabled=true,undo=null,previous=null,review=null,aiTime=0,charge=null,drag=null,placing=null,hitAnim=null,held=0,noticeTimer;
let audio,lastSound=0,playerPower=[65,65];
function unlock(){
 if(!enabled)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}
}
let strikeNoise;
function impactAudio(type,v,b,now){
 // A woody attack or a muted rubber thud, with a much shorter noisy onset.
 const rail=type==='rail',drive=clamp(v/(rail?3600:2700),0,1);
 const out=audio.createGain(),amp=.021+.16*Math.pow(drive,.78);
 out.gain.value=amp;
 if(b&&audio.createStereoPanner){
  const pan=audio.createStereoPanner();pan.pan.value=clamp((project(b.x,b.y,R).x/cw-.5)*1.24,-.7,.7);
  out.connect(pan);pan.connect(audio.destination);
 }else out.connect(audio.destination);
 if(!strikeNoise){
  strikeNoise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.044),audio.sampleRate);
  const data=strikeNoise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 const source=audio.createBufferSource(),band=audio.createBiquadFilter(),snap=audio.createGain();
 source.buffer=strikeNoise;band.type='bandpass';band.Q.value=rail?.95:.69;
 band.frequency.value=rail?950+drive*740:2950+drive*1910;
 snap.gain.setValueAtTime(rail?1.3:1.7,now);snap.gain.exponentialRampToValueAtTime(.001,now+(rail?.032:.018));
 source.connect(band);band.connect(snap);snap.connect(out);source.start(now);
 const tones=rail?[[151,.86,.112],[264,.44,.071],[538,.23,.039]]:[[570,.74,.046],[1172,.39,.032],[2110,.28,.027]];
 for(const [hz,level,length] of tones){
  const tone=audio.createOscillator(),vol=audio.createGain(),pitch=hz*(.91+.12*drive);
  tone.frequency.setValueAtTime(pitch*1.14,now);tone.frequency.exponentialRampToValueAtTime(pitch,now+.012);
  vol.gain.setValueAtTime(0,now);vol.gain.linearRampToValueAtTime(level,now+.0008);vol.gain.exponentialRampToValueAtTime(.0001,now+length);
  tone.connect(vol);vol.connect(out);tone.start(now);tone.stop(now+length);
 }
}
function sound(type,v,b){
 if(!enabled||!audio||audio.state!=='running')return;
 if((type==='rail'&&v<=80)||(type==='ball'&&v<=70))return;
 const now=audio.currentTime;
 if(type==='ball'&&now-lastSound<.023)return;
 if(type==='rail'||type==='cue'){impactAudio(type,v,b,now);return}
 lastSound=now;
 const freq=type==='pot'?125:1460,dur=type==='pot'?.22:.045;
 for(let i=0;i<3;i++){
  const osc=audio.createOscillator(),gain=audio.createGain(),t=now+i*.001;
  osc.type=i===1?'triangle':'sine';osc.frequency.setValueAtTime(freq*[1,1.83,3.2][i],t);osc.frequency.exponentialRampToValueAtTime(freq*.7,t+dur);
  gain.gain.setValueAtTime((type==='pot'?.16:clamp(v/9000,.008,.16))/(1+i),t);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
  osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+dur+.01);
 }
}
function toast(msg,duration=2200){
 clearTimeout(noticeTimer);$('notice').textContent=msg;$('notice').classList.toggle('shown',!!msg);
 if(duration)noticeTimer=setTimeout(()=>$('notice').classList.remove('shown'),duration);
}
function cpu(){return game.mode==='ai'&&game.turn===1}
function ready(){return !rolling&&!cpu()&&!modal.open&&!game.over&&!hitAnim&&!review}
function powerTo(p){
 power=clamp(round(p*10)/10,1,100);$('power').value=power;$('power').style.setProperty('--pct',power+'%');$('percent').textContent=power+'%';dirty=true;
}
function spin(x=0,y=0){
 const r=max(1,hypot(x,y));spinX=x/r;spinY=y/r;
 $('point').style.left=(50+spinX*39)+'%';$('point').style.top=(50+spinY*39)+'%';
 const side=abs(spinX)>.19?(spinX>0?'右':'左'):'';
 $('spinLabel').textContent=side+(abs(spinY)>.19?(spinY<0?'高杆':'低杆'):side?'塞':'中杆');dirty=true;
}
function status(){
 updateMode();
 $('inspect').disabled=!!(rolling||review||hitAnim);
 const s=game,solo=s.mode==='solo';
 $('modeName').textContent=modes[s.mode];$('player0').textContent=s.mode==='local'?'玩家一':'玩家';
 $('player1').textContent=solo?'最高杆':s.mode==='ai'?'电脑':'玩家二';
 $('t1').querySelector('svg').style.display=s.mode==='ai'?'':'none';
 $('t1').style.justifyContent=s.mode==='ai'?'':'center';
 $('frameNo').textContent='第 '+frame+' 局';
 $('s0').textContent=s.score[0];$('s1').textContent=solo?s.best[0]:s.score[1];
 $('run0').textContent=s.turn===0?s.run:0;
 $('runLabel').innerHTML=solo?'练习记录':'单杆 <span>'+(s.turn===1?s.run:0)+'</span>';
 for(let i=0;i<2;i++)$('t'+i).classList.toggle('active',i===s.turn&&!s.over);
 $('red').textContent=reds(s);$('rest').textContent=s.over?0:remaining(s);
 $('target').textContent=s.over?'已结束':s.target===0?'任意彩球':names[s.target];
 $('orb').style.setProperty('--ball',colors[s.target]);$('orb').style.backgroundImage=s.target?'':'conic-gradient(#ffdc4e,#25b865,#538bff,#ffaada,#ffdc4e)';
 $('hint').innerHTML='<i>'+icon('mouse')+'</i>'+(view===2?'拖动瞄准 · 滚轮调视角':'点击或拖动瞄准');
 $('hit').disabled=$('power').disabled=(!ready()&&!game.over)||!!review;
 $('hit').querySelector('b').textContent=review?'慢放':s.over?'再来':cpu()?'电脑':rolling?'走球':'击球';
 $('undo').disabled=!undo||!!review||rolling||!!hitAnim;$('replay').disabled=!previous||rolling||!!hitAnim||!!review;
 dirty=true;
}
function face(){
 const q=game.balls[0];
 if(!game.shots){
  if(!game.drill)angle=atan2(Y+79-q.y,X*1.5+190-q.x);
  else {
   const b=game.balls[game.drill===2?1:13],k=pockets[game.drill===2?3:1];
   const l=dist(b,k);angle=atan2(b.y-q.y+D*(b.y-k.y)/l,b.x-q.x+D*(b.x-k.x)/l);
  }
  return
 }
 let best=-Infinity;
 for(const b of game.balls){
  if(!b.live||!legal(b.n,game.target))continue;
  let a=atan2(b.y-q.y,b.x-q.x),t=trace(game,a),value=(t.hit&&legal(t.hit.n,game.target)?10:0)-dist(q,b)/W+b.n*.06;
  if(value>best){best=value;angle=a}
 }
}
function reset(mode,advance=false,drill=game?.drill||0){
 clearManual();stroke=null;tilt=.166;
 if(mode==='solo'&&drill)changeView(0);
 game=rack(mode==='solo'?drill:0);game.mode=mode;frame=advance?frame+1:1;
 undo=previous=review=hitAnim=charge=drag=placing=null;held=aiTime=pull=0;rolling=false;
 const startPower=game.drill?23:65;
 playerPower=[startPower,startPower];spin();powerTo(startPower);face();toast('');modal.close();status();
}
function snapshot(){return {game:structuredClone(game),angle,power,spinX,spinY}}
function restore(s){
 game=structuredClone(s.game);angle=s.angle;spin(s.spinX,s.spinY);powerTo(s.power);
 aiTime=0;rolling=false;stroke=null;hitAnim=drag=charge=null;pull=0;status();
}
function backLength(p){return 22+p*1.52}
function swing(t,manualPush=false){
 const travel=manualPush?0:backLength(power);
 const back=manualPush||pull>=travel-.5?0:125+power*.58;
 return {t,from:pull,travel,back,pause:manualPush?0:back?36:12,forward:manualPush?18:141-power*.57};
}
function swingDistance(h,age){
 if(age<h.back){
  const f=clamp(age/max(h.back,1),0,1);
  return h.from+(h.travel-h.from)*f*f*(3-2*f);
 }
 const f=clamp((age-h.back-h.pause)/h.forward,0,1);
 return h.travel-(h.travel+REST_GAP)*f*f;
}
function strike(manualPush=false){
 if(!ready())return;
 unlock();charge=null;manual=null;modKey='';hitAnim=swing(performance.now(),manualPush);status();
}
function launch(){
 hitAnim=null;pull=0;startStroke();
 previous=snapshot();if(!cpu()){undo=previous;playerPower[game.turn]=power}
 shoot(game,angle,power,spinX,-spinY);
 sound('cue',power*30);rolling=true;status();toast('');
}
function finish(){
 rolling=false;stroke=null;
 if(review){
  const save=review;review=null;restore(save);toast('慢放结束',1000);return;
 }
 const who=game.turn,r=settle(game),solo=game.mode==='solo';
 let msg=r.reason?r.reason+(solo?' · 本杆犯规':' · 对方 +'+r.penalty+' 分'):r.points?names[r.n]+' +'+r.points+' · 继续击球':solo?'未进球 · 继续练习':'未进球 · 换手';
 if(game.tie&&game.hand)msg='平分 · 重置黑球';
 if(game.hand&&!cpu()&&!game.over)msg+=' · 可在 D 区摆球';
 if(!cpu())powerTo(playerPower[game.turn]);
 spin();face();status();
 if(game.over){toast('');result();return}
 toast(msg,game.hand?3500:2100);
 aiTime=cpu()?performance.now()+1350:0;
}
function playAgain(){
 if(!previous||rolling||hitAnim||review)return;
 review=snapshot();restore(previous);startStroke();shoot(game,angle,power,spinX,-spinY);rolling=true;status();toast('0.5× 慢放 · 点击球桌退出',0);
}
function changeView(v){
 view=v;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('sel',+b.dataset.view===v));
 cache='';status();
}
function panel(title,html){
 clearManual();
 held=0;drag=null;charge=null;pull=0;dirty=true;
 $('title').textContent=title;$('content').innerHTML=html;
 if(!modal.open)modal.showModal();
}
function result(){
 const s=game,solo=s.mode==='solo',idx=s.score[0]>s.score[1]?0:1;
 panel(solo?'练习结束':$(idx?'player1':'player0').textContent+'获胜','<div class="result">'+s.score[0]+(solo?' 分':'　:　'+s.score[1])+'</div><p style="text-align:center">共 '+s.shots+' 杆　·　单杆最高 '+max(...s.best)+' 分</p><div class="action"><button class="alt" id="watch">回看末杆</button><button class="primary" id="again">再来一局</button></div>');
 $('again').onclick=()=>reset(game.mode,true);$('watch').onclick=()=>{modal.close();playAgain()};
}
function settings(){
 let picked=game.mode,skill=level,drill=game.drill;
 function draw(){
  panel('对局模式',Object.keys(modes).map((key,i)=>'<button class="choice '+(key===picked?'sel':'')+'" data-mode="'+key+'"><b>'+modes[key]+'</b><small>'+['与电脑轮流击球','两人共用一台设备','自由练球，挑战高分'][i]+'</small></button>').join('')+
   (picked==='ai'?'<div class="row">电脑难度<div class="options">'+['新手','标准','高手'].map((n,i)=>'<button data-skill="'+i+'" class="'+(i===skill?'sel':'')+'">'+n+'</button>').join('')+'</div></div>':'')+
   '<div class="row">辅助线<div class="options">'+['关闭','标准','加长'].map((n,i)=>'<button data-guide="'+i+'" class="'+(i===guideLevel?'sel':'')+'">'+n+'</button>').join('')+'</div></div><div class="action"><button class="alt" id="resume">返回球桌</button><button class="primary" id="start">开始新局</button></div>');
  if(picked==='solo'){
   $('content').querySelector('.row').insertAdjacentHTML('beforebegin','<div class="row">练习球型<div class="options">'+['开球','蛇彩','清彩'].map((n,i)=>'<button data-drill="'+i+'" class="'+(i===drill?'sel':'')+'">'+n+'</button>').join('')+'</div></div>');
   document.querySelectorAll('[data-drill]').forEach(b=>b.onclick=()=>{drill=+b.dataset.drill;draw()});
  }
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{picked=b.dataset.mode;draw()});
  document.querySelectorAll('[data-skill]').forEach(b=>b.onclick=()=>{skill=+b.dataset.skill;draw()});
  document.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>{guideLevel=+b.dataset.guide;draw()});
  $('start').onclick=()=>{level=skill;reset(picked,false,drill)};$('resume').onclick=()=>modal.close();
 }draw();
}
$('mode').onclick=settings;
$('restart').onclick=()=>{
 if(!game.shots&&!hitAnim){reset(game.mode);toast('已重新摆球');return}
 panel('重新开局','<p>本局比分将清空，球桌将恢复为本局开始时的球型。</p><div class="action"><button class="alt" id="back">继续本局</button><button class="primary" id="new">确认重开</button></div>');
 $('new').onclick=()=>reset(game.mode);$('back').onclick=()=>modal.close();
};
$('help').onclick=()=>{
 panel('规则与操作','<p><b>瞄准</b>　点球桌选方向，拖动调整。← → 微调，按住 Shift 更精细。V 切视角，球杆视角左右拖动瞄准，上下拖动调视角。</p><p><b>击球</b>　拖动力度条再点击「击球」，或按住空格蓄力、松开出杆。拖动左下白球的红点可打高低杆和左右塞，双击回中。</p><p><b>摆球</b>　开球或白球落袋后，可在全桌视角拖白球到 D 区内。左上角可换模式和调整辅助线。</p><div class="balls">'+names.slice(1).map((n,i)=>'<span title="'+n+'"><i class="chip" style="--ball:'+colors[i+1]+'"></i>'+(i+1)+'</span>').join('')+'</div><p><b>得分</b>　先红后彩，彩球进袋后复位。最后一颗红球后再打一颗彩球，然后按黄、绿、棕、蓝、粉、黑清台。</p><p><b>犯规</b>　未碰球、先碰错球、误入或白球落袋，送对手 4 至 7 分。末黑得分或犯规后平分则重摆黑球。休闲规则按首碰自动认定所选彩球，省略自由球、无意识救球重打等裁判流程。</p><div class="action"><button class="primary" id="got">回到球桌</button></div>');
 $('content').querySelector('p').insertAdjacentHTML('afterend','<p><b>视角与走位</b>　6 全桌，7 俯视，8 球杆。Z 查看球台、袋口和球杆，拖动旋转，双击还原。A 切换辅助线，T 预测本杆。白色虚线跟踪母球，金色线跟踪首碰球，绿色表示预计入袋，红色提示母球落袋或首碰错误。</p><p><b>手动运杆</b>　在球桌内按住 S，鼠标向下拉再向上推回起点，前推越快力度越大。提前松开 S 取消。按住 F 移动鼠标调击球点，按住 Ctrl 上下移动调力度，+ / − 微调。轻按空格按设定力度击球，长按空格或击球按钮蓄力。</p>');
 $('got').onclick=()=>modal.close();
};
$('close').onclick=()=>modal.close();modal.addEventListener('close',status);
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
$('sound').onclick=()=>{enabled=!enabled;$('sound').innerHTML=icon(enabled?'volume':'mute');unlock();if(enabled)sound('ball',500);toast(enabled?'音效已开启':'音效已关闭',1000)};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('请使用浏览器的全屏功能')}};
$('power').oninput=e=>{powerTo(+e.target.value);pull=backLength(power)};
$('power').onchange=()=>{pull=0;dirty=true};
$('guide').onclick=cycleLine;$('predict').onclick=togglePrediction;
$('hit').onpointerdown=e=>{
 if(!ready()||charge)return;
 unlock();$('hit').setPointerCapture(e.pointerId);
 holdTimer=setTimeout(()=>{if(ready()&&!charge)charge={start:performance.now()-135,initial:power,button:true}},245);
};
$('hit').onpointercancel=()=>{clearTimeout(holdTimer);if(charge?.button){powerTo(charge.initial);charge=null;pull=0}};
$('hit').onpointerup=e=>{
 clearTimeout(holdTimer);
 const box=$('hit').getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom){$('hit').onpointercancel();return}
 if(game.over&&!review)reset(game.mode,true);else if(!charge||charge.button)strike()
};
$('hit').onclick=e=>{if(e.detail===0){if(game.over&&!review)reset(game.mode,true);else strike()}};
$('undo').onclick=()=>{if(undo&&!review&&!rolling&&!hitAnim){restore(undo);undo=previous=null;status();toast('已回到出杆前')}};
$('replay').onclick=playAgain;
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>changeView(+b.dataset.view));
function onSpin(e){
 const r=$('spin').getBoundingClientRect();spin((e.clientX-r.left-r.width/2)/(.39*r.width),(e.clientY-r.top-r.height/2)/(.39*r.height));
}
$('spin').onpointerdown=e=>{if(ready()){$('spin').setPointerCapture(e.pointerId);onSpin(e)}};
$('spin').onpointermove=e=>{if(ready()&&$('spin').hasPointerCapture(e.pointerId))onSpin(e)};
$('spin').ondblclick=()=>{if(ready())spin()};
canvas.onpointerdown=e=>{
 if(review){finish();return}
 if(!ready()||charge)return;unlock();
 const q=game.balls[0],p=project(q.x,q.y,R);
 const x=e.clientX,y=e.clientY;
 canvas.setPointerCapture(e.pointerId);
 placing=view!==2&&game.hand&&hypot(p.x-x,p.y-y)<max(17,p.k*R+6);
 drag={x,y,a:angle,tilt,rel:view===2||e.button===2||e.shiftKey,id:e.pointerId};
 if(!placing&&!drag.rel)aim(e);
};
function aim(e){
 const q=game.balls[0],x=e.clientX,y=e.clientY,pt=world(x,y);
 if(placing){
  let dx=min(0,pt.x-B),dy=pt.y-Y,s=min(1,DR/(hypot(dx,dy)||1));
  if(valid(game,B+dx*s,Y+dy*s,q)){q.x=B+dx*s;q.y=Y+dy*s}
 }else if(drag.rel){
  angle=drag.a+(x-drag.x)*(view===2?.0022:.00045)*(e.shiftKey?.2:1);
  if(view===2)tilt=clamp(drag.tilt+(y-drag.y)*.002,.105,.82);
 }else if(dist(q,pt)>R)angle=atan2(pt.y-q.y,pt.x-q.x);
 dirty=true;
}
canvas.onpointermove=e=>{if(adjustCue(e))return;if(ready()&&drag&&e.pointerId===drag.id)aim(e)};
canvas.onlostpointercapture=()=>{drag=null;placing=false};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{if(!ready())return;e.preventDefault();if(view===2)tilt=clamp(tilt+e.deltaY*.00065,.105,.82);else angle+=Math.sign(e.deltaY)*.0009;dirty=true};
window.addEventListener('keydown',e=>{
 if(e.code==='KeyZ'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){if(modal.open&&$('detail'))modal.close();else inspectPocket();return}
 if(ready()&&!e.repeat&&!charge&&!e.metaKey&&!e.altKey){
  if(['ControlLeft','ControlRight','KeyF'].includes(e.code)&&(!e.ctrlKey||e.key==='Control'))modKey=e.code;
  if(!e.ctrlKey){
   if(e.code==='KeyS'){manual={back:0,speed:0,time:performance.now()};drag=null;unlock();toast('向下拉杆，再向上推杆 · 松开 S 取消',1550)}
   if(e.code==='KeyT')togglePrediction();
   if(e.code==='KeyA')cycleLine();
   if(/^Digit[678]$/.test(e.code))changeView(Number(e.code.at(-1))-6);
   if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(e.code))powerTo(power+(['Equal','NumpadAdd'].includes(e.code)?.1:-.1));
  }
 }
 if(modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
 if(e.repeat)return;
 if(e.code==='KeyV')changeView((view+1)%3);
 if(e.code==='Escape'&&review){finish();return}
 if(!ready())return;
 if(e.code==='Space'&&!charge){unlock();charge={start:performance.now(),initial:power};drag=null}
 if(e.code==='Escape'&&charge){powerTo(charge.initial);pull=0;charge=null}
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){held=(e.code==='ArrowLeft'?-1:1)*(e.shiftKey?.2:1);angle+=held*.001;dirty=true}
 if(e.code==='ArrowUp'||e.code==='ArrowDown')powerTo(power+(e.code==='ArrowUp'?1:-1)*(e.shiftKey?.1:2));
});
window.addEventListener('keyup',e=>{
 if(e.code===modKey)modKey='';
 if(e.code==='KeyS'&&manual)clearManual();
 if(e.code==='ArrowLeft'||e.code==='ArrowRight')held=0;
 if(e.code==='Space'&&charge&&!charge.button){charge=null;strike()}
});
window.onblur=()=>{held=0;drag=null;clearManual();if(charge){powerTo(charge.initial);pull=0;charge=null}};
window.onresize=()=>{resize();dirty=true};
let last=0,elapsed=0,displayBalls=null;
// Normally sample halfway through the display frame. For a sharp impact,
// sample the exact instant of contact instead. Keep all balls at one time,
// without affecting the solver, the forecast or the replay.
function advanceFrame(seconds){
 elapsed+=seconds;
 const steps=Math.floor(elapsed/dt),middle=Math.ceil(steps/2);
 let sample=null,impact=0;
 const sampleBalls=()=>game.balls.map(({x,y,n,live})=>({x,y,n,live}));
 function onContact(type,speed,b){
  if(type==='rail'&&speed>max(450,impact)){
   impact=speed;sample=sampleBalls();
  }
  sound(type,speed,b);
 }
 for(let i=1;i<=steps&&rolling;i++){
  elapsed-=dt;
  if(!step(game,onContact)){elapsed=0;finish();return null}
  if(i===middle&&!sample)sample=sampleBalls();
 }
 // Sinking balls are animated separately from the live set.
 if(sample)for(let i=0;i<sample.length;i++)if(!game.balls[i].live)sample[i].live=false;
 return sample;
}
function tick(t){
 const delta=min(.055,(t-last)/1000);last=t;
 if(!modal.open){
  if(rolling){
   displayBalls=advanceFrame(delta*(review?.5:1));
   if(stroke&&game.hit.age>=.17){stroke=null;updateMode()}
   dirty=true;
  }else if(hitAnim){
   const age=max(0,t-hitAnim.t);
   pull=swingDistance(hitAnim,age);
   if(age>=hitAnim.back+hitAnim.pause+hitAnim.forward)launch();
   dirty=true;
  }else if(cpu()&&!game.over){
   if(t>=aiTime){
    const move=plan(game,level);angle=move.a;powerTo(move.p);hitAnim=swing(t+350);status();
   }
  }else if(ready()){
   if(charge&&t-charge.start>135){powerTo(min(100,4+(t-charge.start-135)*.073));pull=backLength(power)}
   if(held){angle+=held*delta*.036;dirty=true}
  }
 }
 if(dirty){paint();dirty=false;displayBalls=null}
 requestAnimationFrame(tick);
}
resize();reset('ai');changeView(view);requestAnimationFrame(tick);
