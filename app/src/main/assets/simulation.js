'use strict';
const names = ['Ziggy','Mochi','Pixel','Koko','Nova','Jinx','Mango','Zuki','Cosmo','Rocky'];
const timeLimit = 150;
const baseRadius = .54;
const growth = mass => Math.min(10.8, Math.sqrt(baseRadius*baseRadius+mass*.016));
function makePlayer(i,position,skin,name) {
  return {...position, i,skin,name,vx:0,vz:0,r:baseRadius,mass:0,score:0,dead:0,shield:2.4,
    combo:0,streak:0,bestCombo:0,kills:0,food:0,fever:0,charge:0,boost:0,liningUp:0,
    aiTime:0,aimX:0,aimZ:0,exposure:0};
}
class Arena {
  constructor(world,mode,skin,name,notify=()=>{}) {
    Object.assign(this,{world,mode,notify,time:0,limit:80,ended:false});
    this.actors=[makePlayer(0,world.spawns[0],skin,name)];
    this.hero=this.actors[0];
    this.remaining=world.objects.length;
    this.cells=Array.from({length:30*30},()=>[]);
    this.nextContact=0;
    if(mode!==2) for(const o of world.objects) {
      o.origin={x:o.x,z:o.z,drive:o.drive};
    }
    this.lanes=new Map();
    if(world.map.id==='port') for(const car of world.objects) {
      if(!car.drive||car.drive.walk) continue;
      const {axis}=car.drive;
      const lane=axis+car[axis==='x'?'z':'x'];
      if(!this.lanes.has(lane)) this.lanes.set(lane,[]);
      this.lanes.get(lane).push(car);
    }
    const count=[7,10,0][mode];
    for(let i=1;i<=count;i++) {
      const pos=world.spawns[1+Math.floor((i-1)*10/count)];
      this.actors.push(makePlayer(i,pos,(skin+i)%skins.length,names[i-1]));
    }
  }
  ranking() {
    return this.actors.slice().sort((a,b)=>this.mode===1?
      (Number(a.dead>0)-Number(b.dead>0) || (b.outAt||0)-(a.outAt||0) || b.mass-a.mass): b.score-a.score);
  }
  // A temporary score bonus never increases the physical opening.
  scoreDrop(p,o) {
    o.eaten=true;
    if(this.mode!==2) o.returnAt=this.time+15+Math.random()*10+Math.min(16,o.r*3);
    this.remaining--;
    p.food++;
    p.combo=p.streak>0?p.combo+1:1;
    p.bestCombo=Math.max(p.bestCombo,p.combo);
    p.streak=1.65;
    const star=o.kind==='star';
    const value=star?11:Math.max(2,Math.round(2+o.r*o.r*2.7))*(o.kind==='chest'?3:1);
    const points=Math.round(value*(1+Math.min(10,p.combo-1)*.075)*(p.fever>0?2:1));
    p.score+=points;
    const gain=this.mode===2?1.45:1.27/(1+p.mass/2100);
    p.mass+=value*gain*1.05;
    this.notify('eat',p,points,o);
    if(p.fever<=0) {
      p.charge+=star?30:(p.combo>=5?8:5);
      if(p.charge>=100) {p.charge=0;p.fever=5;this.notify('fever',p)}
    }
  }
  eliminate(p,predator) {
    if(p.dead) return;
    p.dead=this.mode===1?Infinity:2.4;
    p.outAt=this.time;
    p.fever=p.streak=p.combo=p.boost=0;
    if(predator) {
      predator.kills++;
      const prize=75+Math.round(p.mass*.20);
      predator.score+=prize;
      predator.mass+=Math.min(150,50+p.mass*.12);
      this.notify('kill',predator,prize,p);
    }
    this.notify('lost',p,0,predator);
  }
  respawn(p) {
    const positions=this.world.spawns;
    const safe=pos=>Math.min(...this.actors.filter(q=>q!==p&&!q.dead).map(q=>distance(pos,q)-q.r));
    const pos=positions.slice().sort((a,b)=>safe(b)-safe(a))[0];
    Object.assign(p,{...pos,mass:Math.max(p.mass*.68,Math.min(245,this.time*2.4)),dead:0,shield:3.2,
      vx:0,vz:0,aiTime:0});
    p.r=growth(p.mass);
  }
  steer(p) {
    let best=-Infinity,target=null,threat=null,danger=0;
    const cap=p.r;
    for(const q of this.actors) {
      if(q===p||q.dead||q.shield) continue;
      const d=distance(q,p);
      if(q.r>p.r*1.15 && q.r+9-d>danger) {threat=q;danger=q.r+9-d}
      if(p.r>q.r*1.16 && d<12+p.r*1.6 && p.i%4!==2) {best=10;target=q}
    }
    if(!threat && !target) for(const o of this.world.objects) {
      if(o.eaten||o.owner||o.r>=cap) continue;
      const dx=o.x-p.x, dz=o.z-p.z, d2=dx*dx+dz*dz;
      if(d2>900 && best>0) continue;
      if(this.mode===1 && Math.hypot(o.x,o.z)>this.limit-1) continue;
      const ease=clamp((cap-o.r)/cap*3,.23,1);
      const priority=(o.kind==='star'?2.6:1+o.r*.62)*ease/(.52+Math.sqrt(d2));
      if(priority>best) {best=priority;target=o}
    }
    const nearEdge=this.mode===1 && Math.hypot(p.x,p.z)>this.limit-3;
    let dx=target?target.x-p.x:-p.x, dz=target?target.z-p.z:-p.z;
    if(nearEdge) { dx=-p.x;dz=-p.z }
    else if(threat) {dx=p.x-threat.x;dz=p.z-threat.z}
    const len=Math.max(.92,Math.hypot(dx,dz));
    p.aimX=dx/len;p.aimZ=dz/len;
    p.aiTime=len<2?.068:.19+Math.random()*.1;
  }
  move(p,dt,input) {
    if(p.dead) {
      p.dead-=dt;
      if(p.dead<=0) this.respawn(p);
      return;
    }
    for(const key of ['fever','shield','streak','boost']) p[key]=Math.max(0,p[key]-dt);
    if(!p.streak) p.combo=0;
    if(p.i && (p.aiTime-=dt)<=0) this.steer(p);
    const map=this.world.map.id, d=Math.hypot(p.x,p.z);
    const ice=map==='ice' && this.world.patches.some(area=>onPatch(area,p));
    if(this.mode===1) {
      if(d>this.limit) {
        p.exposure+=dt;
        p.mass=Math.max(0,p.mass-dt*(22+p.mass*.33));
        if(p.exposure>=3.5) {this.eliminate(p);return}
      } else p.exposure=Math.max(0,p.exposure-dt*1.6);
    }
    p.r+=(growth(p.mass)-p.r)*(1-Math.exp(-7*dt));
    const stride=clamp((p.r-baseRadius)*.34,0,1);
    const speed=(p.i?3.22+(p.i%4)*.42+stride*2.7:5.1+stride*5.7)*(ice?1.32:1)*(p.boost?1.52:1);
    const blend=1-Math.exp(-dt*(ice?3.2:16));
    p.vx+=((p.i?p.aimX:input.x)*speed-p.vx)*blend;
    p.vz+=((p.i?p.aimZ:input.z)*speed-p.vz)*blend;
    if(map==='port' && p.x>coastX(p.z)) p.vz+=dt*28;
    if(map==='pirate' && !this.world.patches.some(area=>onPatch(area,p))) {
      p.vx+=dt*35*Math.cos(this.time*.72);
      p.vz+=dt*28*Math.sin(this.time*.72);
    }
    for(const zone of this.world.zones) {
      const dist=distance(zone,p);
      if(dist>zone.r) continue;
      if(map==='neon') p.boost=.66;
      if(map==='candy'||(map==='mesa' && this.time%4<.82)) {
        const push=dt*(map==='candy'?155:195)/(dist||1);
        p.vx+=(p.x-zone.x)*push;p.vz+=(p.z-zone.z)*push;
      }
    }
    const bound=extent;
    p.x=clamp(p.x+p.vx*dt,-bound,bound);
    p.z=clamp(p.z+p.vz*dt,-bound,bound);
  }
  duel(a,b,dt) {
    if(a.dead||b.dead||a.shield||b.shield) return;
    const d=distance(a,b)||.001;
    if(d>a.r+b.r+4) return;
    const big=a.r>b.r?a:b, small=big===a?b:a;
    const dx=(small.x-big.x)/d,dz=(small.z-big.z)/d;
    if(big.r>small.r*1.15) {
      if(d+small.r<big.r) {this.eliminate(small,big);return}
      const force=32*dt*Math.max(0,1-d/(big.r+small.r+2));
      small.vx-=dx*force;small.vz-=dz*force;
    } else if(d<(a.r+b.r)*.91) {
      const kick=((a.r+b.r)*.91-d)*dt*36;
      a.vx+=(a.x-b.x)/d*kick; a.vz+=(a.z-b.z)/d*kick;
      b.vx-=(a.x-b.x)/d*kick; b.vz-=(a.z-b.z)/d*kick;
    }
  }
  // The rim still supports part of a near-sized object. Leaving early sets it upright.
  balance(o,p,d,dt) {
    const ratio=o.r/p.r;
    const margin=p.r-o.r;
    const overlap=clamp(1-(d-margin)/o.r,0,1);
    const tightness=clamp((ratio-.57)/.43,0,1);
    if(o.support!==p) {o.support=p;o.rest=0}
    o.axis=Math.atan2(p.z-o.z,p.x-o.x);
    if(d>margin) {
      o.rest=Math.max(0,o.rest-dt*2);
      o.tilt+=(overlap*.15-o.tilt)*(1-Math.exp(-dt*12));
      if(!o.fixed && !o.drive && !o.trip) {
        const slide=overlap*dt*27/Math.max(d,.01);
        o.vx+=(p.x-o.x)*slide;
        o.vz+=(p.z-o.z)*slide;
      }
      return;
    }
    const settle=tightness*tightness*.42;
    o.rest+=dt;
    if(o.rest<settle) {
      const progress=o.rest/settle;
      p.liningUp=Math.max(p.liningUp,progress);
      o.tilt=Math.sin(progress*Math.PI)*.095;
      return;
    }
    o.owner=p;
    o.support=null;
    o.drive=null;
    o.tilt=0;
    o.vy=Math.min(o.vy,0);
    o.angularVelocity=(Math.random()*.7+.7)*(1-ratio*.5);
    o.dropRadius=p.r;
  }
  descend(o,dt) {
    const p=o.owner;
    const opening=Math.max(o.dropRadius,p.r);
    const free=opening-o.r;
    // Preserve momentum until the moving rim catches the falling body.
    o.x+=o.vx*dt;o.z+=o.vz*dt;
    const dx=o.x-p.x,dz=o.z-p.z;
    const separation=Math.hypot(dx,dz);
    const limit=free*.86;
    if(!p.dead && separation>limit) {
      const k=limit/separation;
      o.x=p.x+dx*k;o.z=p.z+dz*k;
      o.vx=p.vx*.48;o.vz=p.vz*.48;
    }
    const clearance=Math.max(0,free-Math.min(separation,limit));
    const maxTilt=Math.asin(Math.min(.98,clearance/o.height));
    o.angularVelocity+=dt*2.7;
    o.tilt=Math.min(maxTilt,o.tilt+o.angularVelocity*dt);
    o.vy-=dt*(15+Math.min(17,o.height*2.6));
    o.y+=o.vy*dt;
    const top=o.height*Math.cos(o.tilt)+o.r*Math.sin(o.tilt);
    if(o.y+top<=0) this.scoreDrop(p,o);
  }
  traffic() {
    const green=Math.floor(this.time/5)%2===0?'x':'z';
    for(const lane of this.lanes.values()) {
      for(const car of lane) {
        if(!car.drive||car.owner) continue;
        const {axis,speed}=car.drive,dir=Math.sign(speed);
        let gap=Infinity;
        if(axis!==green) for(const crossing of this.world.streets[axis]) {
          const approach=(crossing-car[axis])*dir-car.r;
          if(approach>=3.2) gap=Math.min(gap,approach-3.2);
        }
        for(const other of lane) {
          if(!other.drive||other.owner) continue;
          const ahead=(other[axis]-car[axis])*dir;
          if(ahead>0) gap=Math.min(gap,ahead-car.r-other.r-.36);
        }
        car.cruise=clamp(gap/1.3,0,1);
      }
    }
  }
  updateObject(o,dt,players) {
    if(o.eaten) {
      if(this.mode===2||this.time<o.returnAt) return;
      if(players.some(p=>distance(o.origin,p)<p.r+o.r+2)) {
        o.returnAt+=2;
        return;
      }
      Object.assign(o,o.origin,{owner:null,eaten:false,support:null,rest:0,y:0,vx:0,vz:0,vy:0,tilt:0,spin:0,arrival:this.time});
      this.remaining++;
    }
    if(o.owner) {this.descend(o,dt);return}
    if(o.trip) {
      const trip=o.trip;
      const rolling=o.support ? (o.rest>0 ? 0 : .21) : 1;
      trip.t+=trip.speed*dt*rolling/trip.road.length;
      const pose=routePose(trip.road,trip.t,trip.offset);
      o.x=pose.x;o.z=pose.z;
      o.angle=pose.angle+(trip.speed<0?Math.PI:0);
    }
    if(o.drive) {
      const {axis,speed,end,start=-54}=o.drive;
      const rolling=o.support ? (o.rest>0 ? 0 : .21) : 1;
      o[axis]+=speed*dt*rolling*(o.cruise??1);
      if(o.drive.walk && (o[axis]>end||o[axis]<start)) {
        o[axis]=clamp(o[axis],start,end);
        o.drive.speed=-speed;
        o.angle+=Math.PI;
      } else if(o[axis]>end) o[axis]=start;
      else if(o[axis]<start) o[axis]=end;
    }
    let closest=null,dist=Infinity;
    for(const p of players) {
      if(p.r<=o.r || Math.abs(p.x-o.x)>=p.r || Math.abs(p.z-o.z)>=p.r) continue;
      const d=distance(p,o);
      if(d<p.r && d<dist) {dist=d;closest=p}
    }
    if(closest && o.y<=.03) {
      this.balance(o,closest,dist,dt);
      if(o.owner) return;
    } else if(o.support || o.tilt) {
      o.support=null;
      o.rest=0;
      o.tilt*=Math.exp(-dt*14);
      if(o.tilt<.0001) o.tilt=0;
    }
    if(o.fixed||o.drive||o.trip) return;
    const id=this.world.map.id;
    if(id==='bloom'&&o.r<.8) o.vx+=dt*4.5*Math.cos(this.time*1.27+o.z*.11);
    if(id==='farm'||id==='candy'||(id==='mesa' && this.time%4<.82)) {
      for(const zone of this.world.zones) {
        const dx=o.x-zone.x,dz=o.z-zone.z;
        if(dx*dx+dz*dz>zone.r*zone.r) continue;
        if(id==='farm') {o.vx+=dt*(-dz*2-dx*.45);o.vz+=dt*(dx*2-dz*.45)}
        else if(o.y===0) {o.vy=5+Math.random()*5;o.vx+=dx;o.vz+=dz}
      }
    }
    if(o.y>0 || o.vy>0) {
      o.vy-=dt*19;
      o.y+=dt*o.vy;
      if(o.y<=0) {o.y=0;o.vy=o.vy< -3?-o.vy*.28:0}
    }
    const drag=Math.exp(-dt*(id==='ice'?1.65:4.6));
    o.vx*=drag; o.vz*=drag;
    o.x=clamp(o.x+o.vx*dt,-55,55);o.z=clamp(o.z+o.vz*dt,-55,55);
  }
  // Resolve pairs in nearby four-unit cells. Driven traffic has right of way.
  contacts() {
    for(const cell of this.cells) cell.length=0;
    for(const a of this.world.objects) {
      if(a.fixed||a.trip||a.owner||a.eaten||a.y>.6||a.r>2.4) continue;
      const index=Math.floor((a.x+56)/4)+1+30*(1+Math.floor((a.z+56)/4));
      for(let row=-30;row<=30;row+=30) {
        for(let k=index+row-1;k<=index+row+1;k++) {
          for(const b of this.cells[k]) {
            if(a.drive && b.drive || Math.abs(a.y-b.y)>.45) continue;
            const reach=(a.r+b.r)*.65;
            const dx=b.x-a.x,dz=b.z-a.z;
            const gap2=dx*dx+dz*dz;
            if(gap2>=reach*reach || gap2<.00001) continue;
            const gap=Math.sqrt(gap2),nx=dx/gap,nz=dz/gap;
            const av=a.drive,bv=b.drive;
            const vx=a.vx-b.vx+(av?.axis==='x'?av.speed:0)-(bv?.axis==='x'?bv.speed:0);
            const vz=a.vz-b.vz+(av?.axis==='z'?av.speed:0)-(bv?.axis==='z'?bv.speed:0);
            const speed=vx*nx+vz*nz;
            if(speed<.06) continue;
            const invA=av?0:1/(a.r*a.r),invB=bv?0:1/(b.r*b.r);
            const impulse=(1.37*speed+Math.min(.5,reach-gap))/(invA+invB);
            a.vx-=nx*impulse*invA; a.vz-=nz*impulse*invA;
            b.vx+=nx*impulse*invB; b.vz+=nz*impulse*invB;
            if(speed>2.9) {
              const light=invA>invB?a:b;
              light.vy=Math.max(light.vy,Math.min(3.3,speed*.46));
              light.spin+=clamp((vx*nz-vz*nx)*.13,-.5,.5);
            }
          }
        }
      }
      this.cells[index].push(a);
    }
  }
  step(dt,input) {
    if(this.ended) return;
    this.time+=dt;
    if(this.mode===1) this.limit=Math.max(0,71-this.time*.62);
    for(const p of this.actors) this.move(p,dt,input);
    for(let i=0;i<this.actors.length;i++) for(let j=i+1;j<this.actors.length;j++) this.duel(this.actors[i],this.actors[j],dt);
    const active=this.actors.filter(p=>!p.dead);
    for(const p of active) p.liningUp=0;
    if(this.lanes.size) this.traffic();
    for(const o of this.world.objects) this.updateObject(o,dt,active);
    if(this.time>=this.nextContact) {
      this.contacts();this.nextContact=this.time+1/30;
    }
    if(this.mode===2 && this.remaining<=10) {
      this.last=this.world.objects.filter(o=>!o.owner&&!o.eaten);
    }
    this.ended=(this.mode===0 && this.time>=timeLimit) || (this.mode===1 && (this.hero.dead>0 || active.length<=1)) || (this.mode===2 && this.remaining===0);
    if(this.ended) this.notify('end',this.hero);
  }
}
