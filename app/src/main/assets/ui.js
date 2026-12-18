'use strict';
const $=id=>document.getElementById(id);
function icon(node,type) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
  node.replaceChildren(canvas);
  const ctx=canvas.getContext('2d');
  ctx.scale(1.6,1.6);
  ctx.lineCap='round';ctx.lineJoin='round';
  const ink='#15153a',gold='#ffc329';
  function shape(path,fill,stroke=ink,width=5) {
    const p=new Path2D(path);
    if(fill) {ctx.fillStyle=fill;ctx.fill(p)}
    if(stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
  }
  if(type==='sound'||type==='off') {
    shape('M9 35 H26 L49 14 V86 L26 65 H9Z',ink);
    if(type==='sound') shape('M63 33 Q79 50 63 67 M77 18 Q105 50 77 82',null,ink,9);
    else shape('M66 34 L90 66 M66 66 L90 34',null,'#e33b5b',9);
  }
  if(type==='pencil') {shape('M11 88 L17 64 L72 9 L91 28 L36 82 Z M60 21 L79 40', '#fff', '#fff',4);shape('M56 25 L75 44 M16 63 L37 83',null,ink,6)}
  if(type==='play') shape('M21 13 Q21 4 30 10 L89 45 Q98 50 89 55 L30 90 Q21 96 21 87Z',ink);
  if(type==='pause') shape('M20 14 H39 V86 H20 Z M61 14 H80 V86 H61Z',ink);
  if(type==='left'||type==='right') {
    if(type==='right') {ctx.translate(100,0);ctx.scale(-1,1)}
    shape('M64 17 L30 50 L64 83',null,ink,19);
  }
  if(type==='cup') {
    shape('M25 23 H7 Q6 57 36 55 M75 23 H93 Q94 57 64 55',null,ink,12);
    shape('M25 23 H7 Q6 57 36 55 M75 23 H93 Q94 57 64 55',null,gold,5);
    shape('M45 55 H55 L58 76 H42Z M28 77 H72 L78 90 H22Z','#fa8f1b');
    shape('M20 12 H80 Q80 64 50 66 Q20 64 20 12Z',gold);
    shape('M29 22 Q29 40 37 47',null,'#fff7ac',6);
    shape('M50 21 L55 32 L68 33 L58 42 L61 54 L50 47 L39 54 L42 42 L32 33 L45 32Z','#fff5b3',null);
  }
  if(type==='map') {
    shape('M10 32 L35 21 L62 34 L89 21 L96 80 L65 91 L35 80 L4 91Z','#7bdd6c');
    shape('M35 22 L35 79 L65 90 L62 34Z','#34bdc4');
    shape('M10 57 L34 44 L63 68 L90 56',null,'#fff5ae',9);
    shape('M35 22 V79 M62 34 L65 89',null,'#195068',3);
    shape('M59 62 Q22 31 40 12 C54 -2 82 5 82 27 Q82 41 59 62Z','#ff4c52');
    shape('M68 25 A9 9 0 1 1 50 25 A9 9 0 1 1 68 25Z','white',ink,4);
  }
  if(type==='shield') {
    shape('M50 6 L89 18 Q88 76 50 94 Q12 76 11 18Z','#ff6072');
    shape('M50 22 V76 M29 48 H71',null,'#fff',10);
  }
  if(type==='sun') {
    for(let i=0;i<8;i++) {
      shape('M50 4 V16',null,gold,8);ctx.translate(50,50);ctx.rotate(TAU/8);ctx.translate(-50,-50);
    }
    shape('M77 50 A27 27 0 1 1 23 50 A27 27 0 1 1 77 50Z',gold,'#ff9e1a',5);
  }
}
for(const node of document.querySelectorAll('[data-icon]')) icon(node,node.dataset.icon);
function logo() {
  const ctx=$('wordmark').getContext('2d');
  ctx.clearRect(0,0,1200,480);
  ctx.save();ctx.translate(600,226);ctx.transform(1,0,-.07,1,0,0);
  ctx.font='350px Pop, sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
  const text='GULP!';
  const w=ctx.measureText(text).width;
  ctx.scale(942/w,1.08);
  function layer(y,fill,stroke,thickness) {
    ctx.strokeStyle=stroke;ctx.lineWidth=thickness;ctx.fillStyle=fill;
    ctx.strokeText(text,0,y);ctx.fillText(text,0,y);
  }
  const ink='#17133b';
  ctx.shadowColor='#13113473';ctx.shadowBlur=13;ctx.shadowOffsetY=16;
  layer(151,ink,'#ffffff',69);
  ctx.shadowColor='transparent';
  layer(110,ink,'#ffffff',69);
  layer(151,ink,ink,51);
  layer(112,ink,ink,51);
  layer(143,'#6053ce',ink,33);
  layer(129,'#998cff',ink,11);
  layer(118,'#6f6ed5','#6f6ed5',8);
  const gradient=ctx.createLinearGradient(0,-124,0,115);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(.53,'#fffeef');
  gradient.addColorStop(.54,'#e3f6ff');gradient.addColorStop(1,'#a5daff');
  layer(101,gradient,ink,20);
  const mark=ctx.measureText('!').width;
  const warm=ctx.createLinearGradient(0,-128,0,105);
  warm.addColorStop(0,'#fff887');warm.addColorStop(.55,'#ffe232');warm.addColorStop(.56,'#ffc822');warm.addColorStop(1,'#ff8211');
  ctx.fillStyle=warm;ctx.fillText('!',(w-mark)*.5,101);
  ctx.restore();
  for(const [x,y,r] of [[89,129,56],[1095,301,51],[1154,212,24],[163,55,24]]) {
    ctx.beginPath();
    for(let i=0;i<8;i++) {
      const a=i*TAU/8, d=i%2?r*.38:r;
      ctx.lineTo(x+d*Math.sin(a),y+d*1.1*Math.cos(a));
    }
    ctx.closePath();ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.lineWidth=r*.25;ctx.stroke();ctx.fillStyle='#ffe338';ctx.fill();
  }
}
document.fonts.load('350px Pop').then(logo);
const modeIcons=['cup','shield','sun'];
const fx=$('effects').getContext('2d');
let soundContext;
function wakeAudio() {
  if(!prefs.sound) return;
  if(!soundContext && window.AudioContext) soundContext=new AudioContext();
  if(soundContext?.state==='suspended') soundContext.resume();
}
function tone(start,end,seconds,volume=.046,wave='sine',delay=0) {
  if(!prefs.sound||!soundContext) return;
  const osc=soundContext.createOscillator(),gain=soundContext.createGain();
  const now=soundContext.currentTime+delay;
  osc.type=wave;osc.frequency.setValueAtTime(start,now);osc.frequency.exponentialRampToValueAtTime(end,now+seconds);
  gain.gain.setValueAtTime(.0001,now);
  gain.gain.exponentialRampToValueAtTime(volume,now+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
  osc.connect(gain).connect(soundContext.destination);osc.start(now);osc.stop(now+seconds+.02);
}
function melody(notes) {notes.forEach((n,i)=>tone(n,n*1.02,.29,.051,'triangle',i*.089))}
function caption(str,x,y,size,color='white') {
  fx.direction='ltr';fx.font='900 '+size+'px Rubik, Arial';
  fx.textAlign='center';fx.textBaseline='middle';fx.lineJoin='round';
  fx.lineWidth=Math.max(3,size*.25);fx.strokeStyle='#151333';
  fx.strokeText(str,x,y);fx.fillStyle=color;fx.fillText(str,x,y);
}
function dot(x,y,r,fill,stroke='#fff',line=1.8) {
  fx.beginPath();fx.arc(x,y,r,0,TAU);
  if(fill) {fx.fillStyle=fill;fx.fill()}
  if(stroke) {fx.lineWidth=line;fx.strokeStyle=stroke;fx.stroke()}
}
function marker(target,color,edge,label) {
  const w=innerWidth,h=innerHeight;
  const pos=view.project(target.x,0,target.z);
  const dx=pos.x-w/2,dy=pos.y-h/2;
  const ratio=Math.min((w*.5-30)/Math.abs(dx),(h*.5-35)/Math.abs(dy));
  if(ratio>=1) return;
  const x=w/2+dx*ratio,y=h/2+dy*ratio;
  fx.save();fx.translate(x,y);fx.rotate(Math.atan2(dy,dx));
  fx.beginPath();fx.moveTo(11,0);fx.lineTo(-9,10);fx.lineTo(-5,0);fx.lineTo(-9,-10);fx.closePath();
  fx.strokeStyle=edge;fx.lineWidth=4;fx.stroke();fx.fillStyle=color;fx.fill();fx.restore();
  if(label) caption(label,x,y+18,12,color);
}
function radar(g) {
  const r=clamp(Math.min(innerWidth,innerHeight)*.091,42,112), x=r+18,y=innerHeight-r-20;
  if(stick || innerWidth<570 || innerHeight<440) return;
  fx.save();fx.translate(x,y);
  fx.beginPath();fx.roundRect(-r,-r,r*2,r*2,14);fx.fillStyle='#171535bc';fx.fill();
  fx.lineWidth=2;fx.strokeStyle='#ffffffbd';fx.stroke();fx.clip();
  const scale=r/56;
  for(const o of g.world.objects) {
    if(o.owner || o.eaten) continue;
    fx.fillStyle=o.kind==='star'?'#fff035':o.r>2?'#c8c4ff80':'#ffffff65';
    const size=o.kind==='star'?3:o.r*1.5;
    fx.fillRect(o.x*scale-size/2,o.z*scale-size/2,size,size);
  }
  if(g.mode===1) dot(0,0,g.limit*scale,null,'#f091ff',2);
  for(const p of g.actors) if(!p.dead) dot(p.x*scale,p.z*scale,p===g.hero?5:3.3,skins[p.skin][1],p===g.hero?'white':'#191732',1.4);
  fx.restore();
}
function drawWeather(g) {
  const {map,zones}=g.world,t=g.time;
  const id=map.id;
  if(id==='bloom'||id==='ice') {
    const wind=id==='bloom'?Math.sin(t*1.27)*58:0;
    const count=Math.min(94,Math.ceil(innerWidth*innerHeight/13300));
    fx.fillStyle=id==='bloom'?'#fff1f1bb':'#ffffffb3';
    for(let i=0;i<count;i++) {
      const x=(i*127.17+Math.sin(i*23+t)*21+wind+innerWidth)%innerWidth;
      const y=(i*141+t*(24+i%17))%innerHeight;
      fx.beginPath();fx.ellipse(x,y,id==='bloom'?4:2,2,t+i,0,TAU);fx.fill();
    }
  }
  if(!['mesa','farm','candy'].includes(id)) return;
  for(const zone of zones) {
    if(distance(g.hero,zone)>view.range*1.7) continue;
    const jets=id==='mesa';
    const hot=jets&&t%4<.82;
    const tint=jets?'#fff099':'#fffbf4';
    if(jets && !hot && t%4<3.05) continue;
    for(let i=0;i<14;i++) {
      const a=i*2.41+t*(jets?2.1:1.27);
      const phase=(t*(jets?1.24:.68)+i*.447)%1;
      const r=zone.r*(jets&&!hot?.94:.28+phase*.7);
      const height=hot?phase*5:id==='candy'?phase*1.5:.36;
      const p=view.project(zone.x+r*Math.cos(a),height,zone.z+r*Math.sin(a));
      fx.globalAlpha=hot?1-phase*.7:.62;
      dot(p.x,p.y,hot?5:2.5,tint,null);
    }
    fx.globalAlpha=1;
  }
}
function drawHUD(g,dt) {
  const p=g.hero,w=innerWidth,h=innerHeight,t=g.time;
  drawWeather(g);
  const top=g.ranking();
  const size=clamp(Math.min(w,h)*.023,13,25);
  for(const q of g.actors) {
    if(q.dead) continue;
    const color=skins[q.skin][1];
    const pos=view.project(q.x,.15,q.z-q.r*1.32);
    if(q!==p) {
      if(distance(p,q)<view.range*1.24) marker(q,color,'#141230');
      const icon=q.r>p.r*1.15?' !':p.r>q.r*1.15?' ↓':'';
      caption((q===top[0]?'★ ':'')+q.name+icon,pos.x,pos.y-size*.6,size,color);
    } else if(p.combo>=3) caption('×'+p.combo,pos.x,pos.y-size*.75,size*1.24,'#ffeb59');
  }
  if(p.liningUp && !p.dead) {
    const pos=view.project(p.x,0,p.z);
    const radius=view.project(p.x+p.r,0,p.z).x-pos.x;
    fx.beginPath();
    fx.ellipse(pos.x,pos.y,radius*1.18,radius*1.18*Math.sin(view.pitch),0,-Math.PI/2,TAU*p.liningUp-Math.PI/2);
    fx.lineWidth=4;fx.strokeStyle='#ffce29';fx.stroke();
  }
  if(g.mode===2 && w<570 && !g.last && g.remaining<55) {
    let near=null;
    for(const o of g.world.objects) {
      if(o.eaten||o.owner||o.r>=p.r) continue;
      if(!near||distance(o,p)<distance(near,p)) near=o;
    }
    if(near) marker(near,'#fff55f','#201643');
  }
  if(g.last) for(const o of g.last) {
    const pos=view.project(o.x,0,o.z);
    dot(pos.x,pos.y,20+Math.sin(t*5)*4,null,'#fff25a',3);
    marker(o,'#ffff66','#1b1538');
  }
  for(const particle of sparks) {
    particle.age+=dt;
    const f=particle.age/particle.life;
    if(f>=1) continue;
    const pos=view.project(particle.x,0,particle.z);
    fx.globalAlpha=Math.min(1,(1-f)*2);
    const x=pos.x+particle.dx*f,y=pos.y+particle.dy*f+f*f*29;
    if(particle.text) caption(particle.text,x,y,size*1.16,particle.color);
    else dot(x,y,(1-f)*5,particle.color,null);
  }
  sparks=sparks.filter(s=>s.age<s.life);
  fx.globalAlpha=1;
  radar(g);
  if(stick) {
    dot(stick.x,stick.y,47,'#1b174b59','#ffffffaa',3);
    dot(stick.x+stick.dx,stick.y+stick.dy,21,'#ffffffa0');
  }
  const sec=g.mode===0?Math.ceil(timeLimit-t):Math.floor(t);
  $('clock').textContent=g.mode===1?g.actors.filter(q=>!q.dead).length+' שרדו':Math.floor(sec/60)+':'+String(Math.max(0,sec%60)).padStart(2,'0');
  $('total').textContent=g.mode===2?g.remaining+' נותרו':p.score+' נק׳';
  $('charge').style.width=(p.fever>0?p.fever*20:p.charge)+'%';
  $('size').textContent='×'+(p.r/baseRadius).toFixed(1);
  $('combo').textContent=p.fever>0?'טירוף!':'טירוף';
  let msg=t<noticeUntil?notice:'';
  if(p.exposure>0) msg='חזור למעגל! '+Math.ceil(3.5-p.exposure);
  if(p.dead && Number.isFinite(p.dead)) msg='חוזרים בעוד '+Math.ceil(p.dead);
  $('message').textContent=msg;
  $('scores').hidden=g.mode===2;
  if(g.mode!==2 && t>=nextBoard) {
    nextBoard=t+.25;
    const board=$('scores'); board.replaceChildren();
    const visible=top.slice(0,3);
    if(!visible.includes(p)) visible.push(p);
    for(const q of visible) {
      const row=document.createElement('div');row.className='row';row.style.color=skins[q.skin][1];
      const name=document.createElement('span');name.textContent=q.name;
      const points=document.createElement('strong');points.textContent=g.mode===1?(q.dead?'×':'×'+(q.r/baseRadius).toFixed(1)):q.score;
      row.append(String(top.indexOf(q)+1),name,points);board.append(row);
    }
  }
}
