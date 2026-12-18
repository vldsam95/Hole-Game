'use strict';
const prefs={map:0,mode:0,skin:0,sound:true,best:0,name:'שחקן'};
try {Object.assign(prefs,JSON.parse(localStorage.getItem('gulp-1')))} catch {}
const save=()=>{try {localStorage.setItem('gulp-1',JSON.stringify(prefs))} catch {}};
let view;
try {view=new View($('scene'))} catch(error) {$('error').hidden=false;throw error}
let state='home', game=null, stick=null, aim=null, sparks=[], notice='',noticeUntil=0,nextBoard=0,round=0;
const keys=new Set();
function resize() {
  stick=aim=null;
  view.resize();
  const dpr=Math.min(2,devicePixelRatio);
  $('effects').width=innerWidth*dpr;$('effects').height=innerHeight*dpr;
  fx.setTransform(dpr,0,0,dpr,0,0);
  if(game && (state==='pause'||state==='end')) view.play(game,0);
}
resize();
window.addEventListener('resize',resize);
$('name').value=prefs.name;
$('name').onchange=()=>{prefs.name=$('name').value.trim()||'שחקן';$('name').value=prefs.name;save()};
$('name').onfocus=()=>$('name').select();
function labels() {
  $('best').textContent=prefs.best.toLocaleString('en');
  $('mapName').textContent=maps[prefs.map].name;
  $('modeName').textContent=modes[prefs.mode][0];
  icon($('modeIcon'),modeIcons[prefs.mode]);icon($('audio').firstElementChild,prefs.sound?'sound':'off');
  $('audio').setAttribute('aria-pressed',String(prefs.sound));
  $('audio').title=prefs.sound?'השתקת צלילים':'הפעלת צלילים';
}
function home() {
  state='home';game=null;stick=aim=null;keys.clear();sparks=[];
  $('home').hidden=false;$('hud').hidden=$('veil').hidden=true;
  view.load(makeWorld(maps[prefs.map]),true);
  labels();
}
function say(text,duration=1.65) {notice=text;noticeUntil=game.time+duration}
function onEvent(event,p,value,object) {
  if(p!==game.hero) return;
  switch(event) {
    case 'eat': {
      const special=object.kind==='star', color=special?'#fff052':'#ffffff';
      const last=sparks.find(s=>s.text && s.age<.135);
      if(last) {
        last.value+=value;
        last.text='+'+last.value;
        if(special) last.color=color;
      } else {
        const side=p.food%2?-1:1;
        sparks.push({text:'+'+value,value,x:object.x,z:object.z,dx:side*(38+Math.random()*34),dy:-115,age:0,life:.75,color});
      }
      for(let i=0;i<7;i++) {
        const a=i*TAU/7;
        sparks.push({x:object.x,z:object.z,dx:Math.sin(a)*47,dy:Math.cos(a)*49-19,age:0,life:.38,color:i%2?skins[p.skin][1]:color});
      }
      if(special) melody([660,880,1320]);
      else if(!game.lastSound||game.time-game.lastSound>.047) {
        tone(175+Math.min(16,p.combo)*24,658+Math.min(p.combo,16)*48,.135,.058);
        tone(121,44,.19,.072);
        game.lastSound=game.time;
      }
      break;
    }
    case 'fever':say('טירוף! ניקוד כפול');melody([465,588,699,930]);break;
    case 'lost':tone(360,55,.62,.088,'triangle');break;
    case 'kill': {
      say('בלעת את '+object.name+' · בונוס של '+value+' נק׳',2);
      for(let i=0;i<18;i++) {
        const angle=i*TAU/18;
        const radius=i%2?82:120;
        sparks.push({x:object.x,z:object.z,dx:Math.cos(angle)*radius,dy:Math.sin(angle)*radius-28,
          age:0,life:.62,color:i%2?'#fff49b':'#ffbe23'});
      }
      melody([292,391,585,783]);
      break;
    }
    case 'end':finish();break;
  }
}
function start() {
  wakeAudio();melody([370,492,740]);
  $('name').onchange();
  const world=makeWorld(maps[prefs.map],++round);
  game=new Arena(world,prefs.mode,prefs.skin,prefs.name,onEvent);
  view.load(world);
  $('home').hidden=$('veil').hidden=true;$('hud').hidden=false;
  sparks=[];nextBoard=0;keys.clear();stick=aim=null;
  state='play';
  say(maps[prefs.map].name,1.44);
  previous=performance.now();
}
function sheet(title,style='') {
  $('sheet').className=style;$('title').textContent=title;
  $('inside').replaceChildren();$('bottomButtons').replaceChildren();$('veil').hidden=false;
  $('close').hidden=state==='end';$('sheet').scrollTop=0;
}
function option(text,handler,primary=false) {
  const button=document.createElement('button');button.className='choice'+(primary?' primary':'');
  button.textContent=text;button.onclick=handler;$('bottomButtons').append(button);
}
function closeSheet() {
  if(state==='pause') {state='play';previous=performance.now()}
  if(state!=='end') $('veil').hidden=true;
}
function pause() {
  if(state!=='play') return;
  keys.clear();stick=aim=null;state='pause';
  sheet('הפסקה');
  $('inside').innerHTML='<b>'+maps[prefs.map].name+' · '+modes[prefs.mode][0]+'</b><p>'+maps[prefs.map].hint+'</p><p>'+modes[prefs.mode][1]+'</p>';
  option('להמשיך',closeSheet,true);option('לתפריט',home);
}
function finish() {
  state='end';keys.clear();stick=aim=null;
  const p=game.hero, place=game.ranking().indexOf(p)+1, win=place===1 && !p.dead;
  const record=game.mode===0 && p.score>prefs.best;
  if(record) {prefs.best=p.score;save()}
  sheet(game.mode===2?'המפה נקייה!':win?'ניצחת!':'מקום '+place);
  $('inside').innerHTML='<div class="result">'+p.score+' נק׳</div>'+
    (record?'<b>שיא אישי חדש!</b>':'')+'<p>'+p.food+' חפצים · '+p.kills+' יריבים · רצף של '+p.bestCombo+'</p>'+
    '<p>'+maps[prefs.map].name+' · '+Math.floor(game.time/60)+':'+String(Math.floor(game.time%60)).padStart(2,'0')+'</p>';
  option('עוד סיבוב',start,true);option('לתפריט',home);
  melody(win?[523,659,784,1046,1318]:[392,330,293]);
}
$('mapButton').onclick=()=>{
  sheet('בחירת מפה','atlas');
  let selection=prefs.map;
  const grid=document.createElement('div');grid.className='grid';
  const info=document.createElement('p');info.textContent=maps[prefs.map].hint;
  for(const m of maps) {
    const button=document.createElement('button');
    button.className='mapCard'+(m.index===selection?' selected':'');
    button.style.backgroundColor=m.land;
    button.style.backgroundImage='url(previews/'+m.id+'.jpg)';
    button.innerHTML='<span>'+m.name+'</span>';
    button.onclick=()=>{
      grid.querySelector('.selected').classList.remove('selected');
      button.classList.add('selected');selection=m.index;
      info.textContent=m.hint;tone(378,640,.12);
    };
    grid.append(button);
  }
  $('inside').append(grid,info);
  option('בחירה',()=>{prefs.map=selection;save();home()},true);
};
$('modeButton').onclick=()=>{
  sheet('מצב משחק');
  modes.forEach(([name,hint],i)=>{
    const button=document.createElement('button');button.className='modeCard'+(i===prefs.mode?' selected':'');
    button.innerHTML='<i></i><span><strong>'+name+'</strong>'+hint+'</span>';
    icon(button.firstChild,modeIcons[i]);
    button.onclick=()=>{prefs.mode=i;save();labels();closeSheet()};
    $('inside').append(button);
  });
};
$('help').onclick=()=>{
  sheet('איך משחקים?');
  $('inside').innerHTML='<div class="guide"><p><b>תנועה</b> געו במסך וגררו לכיוון הרצוי. גרירה קצרה מאפשרת לנוע לאט. הרימו את האצבע כדי לעצור.</p><p><b>בליעה</b> התחילו בחפצים קטנים. הפתח חייב להיות רחב מהחפץ כולו. אם הוא כמעט באותו גודל, התמקמו בדיוק מתחתיו והמתינו שייפול. הטבעת הצהובה מראה את ההתקדמות.</p><p><b>טירוף</b> כוכבים ורצף בליעות ממלאים את המד ומעניקים חמש שניות של ניקוד כפול.</p><p><b>יריבים</b> חץ למטה מסמן טרף. סימן קריאה מסמן סכנה. צריך להיות גדולים ב־15% כדי לבלוע יריב. טבעת לבנה חיצונית מגינה אחרי חזרה לזירה.</p><p>להשהיה לחצו על כפתור ההשהיה או על כפתור החזרה במכשיר. השיא האישי נשמר במרוץ הנקודות.</p></div>';
  option('הבנתי',closeSheet,true);
};
function cycle(dir) {prefs.skin=(prefs.skin+dir+skins.length)%skins.length;save();tone(342,660,.13)}
$('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1);
$('play').onclick=start;$('pause').onclick=pause;$('close').onclick=closeSheet;
$('veil').onclick=e=>{if(e.target===$('veil')) closeSheet()};
$('audio').onclick=()=>{prefs.sound=!prefs.sound;save();labels();wakeAudio();tone(476,844,.15)};
document.addEventListener('pointerdown',wakeAudio,{passive:true});
const moveKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowUp','ArrowRight','ArrowDown']);
window.addEventListener('keydown',e=>{
  if(e.target===$('name')) {if(e.key==='Enter'||e.key==='Escape') e.target.blur();return}
  if(e.code==='Escape') {
    if(!e.repeat) state==='play'?pause():closeSheet();
    return;
  }
  if(state==='home'&&$('veil').hidden && e.code==='Enter' && e.target===document.body) start();
  if(state!=='play') return;
  if(moveKeys.has(e.code)) {
    e.preventDefault();
    keys.add(e.code);
    aim=null;
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.gulpBack=()=>{
  if(state==='play') pause();
  else if(state==='end') home();
  else if(!$('veil').hidden) closeSheet();
  else return false;
  return true;
};
window.gulpPause=()=>{
  pause();
  if(soundContext?.state==='running') soundContext.suspend();
};
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()});
const surface=$('scene');
function followCursor(e) {
  if(e.pointerType!=='mouse' || state!=='play' || keys.size || stick) return;
  aim={x:e.clientX,y:e.clientY};
}
surface.addEventListener('pointerdown',e=>{
  if(state!=='play' || stick) return;
  if(e.pointerType==='mouse') {followCursor(e);return}
  aim=null;
  surface.setPointerCapture(e.pointerId);
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
});
surface.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse') aim=null});
surface.addEventListener('pointermove',e=>{
  followCursor(e);
  if(stick?.id===e.pointerId) {
    const dx=e.clientX-stick.x,dy=e.clientY-stick.y,k=46/Math.max(46,Math.hypot(dx,dy));
    stick.dx=dx*k;stick.dy=dy*k;
  }
});
function release(e) {
  if(e.pointerId===stick?.id) stick=null;
}
for(const event of ['pointerup','pointercancel','lostpointercapture']) surface.addEventListener(event,release);
function input() {
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  let x=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft');
  let z=held('KeyS','ArrowDown')-held('KeyW','ArrowUp');
  if(stick) {x=stick.dx/32;z=stick.dy/32}
  if(aim && !keys.size) {
    const pos=view.project(game.hero.x,0,game.hero.z);
    const reach=clamp(Math.min(innerHeight,innerWidth)*.16,45,155);
    x=(aim.x-pos.x)/reach;
    z=(aim.y-pos.y)/(reach*Math.sin(view.pitch));
    if(Math.hypot(x,z)<.115) x=z=0;
  }
  const length=Math.max(1,Math.hypot(x,z));
  return {x:x/length,z:z/length};
}
let previous=performance.now();
let slowFrames=0;
function frame(now) {
  const dt=clamp((now-previous)/1000,0,.12);
  previous=now;
  if((state==='play'||state==='home') && !view.economy) {
    slowFrames=dt>.037?slowFrames+1:Math.max(0,slowFrames-2);
    if(slowFrames>=20) {
      view.economy=true;
      view.resize();
      view.sun.castShadow=false;
      view.renderer.shadowMap.enabled=false;
    }
  }
  if(state==='home') {
    fx.clearRect(0,0,innerWidth,innerHeight);
    view.show(now*.001,prefs.skin);
  } else if(state==='play') {
    const movement=input();
    const steps=Math.ceil(dt*60);
    for(let i=0;i<steps;i++) game.step(dt/steps,movement);
    view.play(game,dt);
    fx.clearRect(0,0,innerWidth,innerHeight);
    drawHUD(game,dt);
  }
  requestAnimationFrame(frame);
}
home();requestAnimationFrame(frame);
