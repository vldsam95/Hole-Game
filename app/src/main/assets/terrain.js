'use strict';
function terrain(world,resolution=3072) {
  const {map,tiles,zones}=world;
  const {id,land,water}=map;
  const rand=randomStream(744);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=resolution;
  const ctx=canvas.getContext('2d');
  ctx.scale(resolution/128,resolution/128);
  ctx.translate(64,64);
  function rect(x,z,w,h,c) {
    ctx.fillStyle=c;
    ctx.fillRect(x-w/2,z-h/2,w,h);
  }
  function circle(x,z,r,c,width=0) {
    ctx.beginPath();ctx.arc(x,z,r,0,TAU);
    if(width) {ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke()}
    else {ctx.fillStyle=c;ctx.fill()}
  }
  function lane(x,z,w,h,c) {
    ctx.beginPath();ctx.roundRect(x-w/2,z-h/2,w,h,.86);ctx.fillStyle=c;ctx.fill();
  }
  function blades(x,z) {
    rect(x,z,.16,.05,'#ffffff55');
    rect(x+.12,z-.1,.09,.12,'#10393820');
  }
  function waves() {
    for(let i=0;i<2100;i++) {
      const x=rand()*128-64,z=rand()*128-64;
      rect(x,z,rand()*1.8+.31,rand()*.114+.037,'#e6ffff61');
      if(i%2===0) rect(x+.4,z+.18,.37,.06,'#ffffffba');
    }
  }
  function contour(p,scale=1) {
    const path=new Path2D();
    for(let i=0;i<128;i++) {
      const a=i*TAU/128,k=patchRadius(p,a)*scale;
      path.lineTo(p.x+p.rx*k*Math.cos(a),p.z+p.rz*k*Math.sin(a));
    }
    path.closePath();
    return path;
  }
  function fill(path,tint) {
    ctx.fillStyle=tint;ctx.fill(path);
  }
  function stroke(path,width,tint,dashes=[]) {
    ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle=tint;ctx.setLineDash(dashes);ctx.stroke(path);ctx.setLineDash([]);
  }
  function roadPath(road,offset=0) {
    const path=new Path2D();
    const steps=Math.ceil(road.length*2);
    for(let i=0;i<=steps;i++) {
      const {x,z}=routePose(road,Math.min(.999999,i/steps),offset);
      path.lineTo(x,z);
    }
    if(road.curve.closed) path.closePath();
    return path;
  }
  function groundCover(color) {
    lane(0,0,114,114,color);
    for(let i=0;i<64;i++) {
      const p={x:rand()*104-52,z:rand()*104-52,rx:2+rand()*8,rz:1.4+rand()*6,phase:rand()*TAU};
      fill(contour(p),i%2?'#ffffa41f':'#223b5b0c');
    }
  }
  rect(0,0,128,128,water);
  waves();
  const {patches,routes,bridges,streets}=world;
  if(id==='port') {
    const shore=new Path2D();
    shore.moveTo(-57,-57);
    for(let i=-228;i<=228;i++) shore.lineTo(coastX(i/4),i/4);
    shore.lineTo(-57,57);shore.closePath();
    stroke(shore,6.5,'#86f5ed80');stroke(shore,1.05,'#ffffed');
    fill(shore,'#ffe1a3');
    for(let i=0;i<1040;i++) {
      const z=rand()*112-56;
      rect(26+rand()*(coastX(z)-26),z,.18,.09,i%2?'#d4934859':'#ffeed0');
    }
    rect(25,0,2.8,114,'#ffeecc');
    rect(23.86,0,.34,114,'#ffffff');
    for(let z=-56;z<=56;z+=1.5) rect(25,z,2.8,.045,'#c59165');
    rect(-16.6,0,80.6,114,'#737e93');
    for(const x of streets.x) for(let z=-55;z<56;z+=3) {
      if(streets.z.every(c=>Math.abs(c-z)>5.3)) rect(x,z,.13,1.62,'#ffefb3');
    }
    for(const z of streets.z) for(let x=-55;x<21;x+=3) {
      if(streets.x.every(c=>Math.abs(c-x)>5.3)) rect(x,z,1.62,.13,'#ffefb3');
    }
    for(const x of streets.x) for(const z of streets.z) {
      for(let k=-3;k<=3;k++) for(const s of [-1,1]) {
        rect(x+k*.77,z+s*3.95,.4,1.57,'#fffced');
        if(x<20||s<0) rect(x+s*3.95,z+k*.77,1.57,.4,'#fffced');
      }
    }
    for(const {x,z,w,h,type} of tiles) {
      lane(x,z,w,h,'#535d77');
      lane(x,z-.09,w-.09,h-.12,'#fff5da');
      lane(x,z-.13,w-.41,h-.41,type==='market'?'#eeb797':'#ddd9d3');
      for(let i=1.55;i<w-.5;i+=1.55) rect(x-w/2+i,z,.031,h-.66,'#aaa6a0');
      for(let i=1.55;i<h-.5;i+=1.55) rect(x,z-h/2+i,w-.66,.031,'#aaa6a0');
      if(type==='park'||type==='homes') {
        lane(x,z,w-2,h-2,type==='park'?'#8dd154':'#acdb6e');
        for(let i=0;i<110;i++) blades(x+(rand()-.5)*(w-2),z+(rand()-.5)*(h-2));
        if(type==='park') {
          const path=new Path2D();
          path.moveTo(x-w/2+1,z+h*.22);
          path.bezierCurveTo(x+w*.15,z+h*.33,x+w*.02,z-h*.31,x+w/2-1,z-h*.22);
          stroke(path,1.34,'#ffdf9e');
        }
      } else if(type==='plaza') {
        circle(x-.6,z-1.35,5.7,'#ffc681');circle(x-.6,z-1.35,4.8,'#ffebbd');
      } else if(type!=='market') lane(x,z,w-2,h-2,'#c1bdb9');
    }
  } else if(id==='pirate') {
    for(const island of patches) {
      const edge=contour(island);
      stroke(edge,4.4,'#60eee674');stroke(edge,1.04,'#fffcea');fill(edge,land);
      fill(contour(island,.79),'#cfdf65');fill(contour(island,.68),'#87cd5d');
      for(let i=0;i<90;i++) {
        const a=rand()*TAU,k=patchRadius(island,a)*(.81+.15*rand());
        rect(island.x+island.rx*k*Math.cos(a),island.z+island.rz*k*Math.sin(a),.14,.096,'#cf97458c');
      }
    }
  } else if(id==='ice') {
    groundCover('#dcecf6');
    const lake=new Path2D();
    for(const p of patches) lake.addPath(contour(p));
    stroke(lake,2.6,'#c2d9ec');stroke(lake,1.04,'#54badd');
    fill(lake,'#92e4ff');
    ctx.save();ctx.clip(lake);
    for(let i=0;i<115;i++) {
      const x=rand()*110-55,z=rand()*96-48;
      const crack=new Path2D();
      crack.moveTo(x,z);crack.lineTo(x+2,z-1.4);crack.lineTo(x+2.4,z-1.1);crack.lineTo(x+4.7,z-2.3);
      stroke(crack,.072,'#e0fbff96');
    }
    ctx.restore();
  } else {
    groundCover(land);
    if(id==='farm'||id==='bloom'||id==='fort') {
      for(let i=0;i<5400;i++) blades(rand()*112-56,rand()*112-56);
    }
    if(id==='farm') {
      for(const p of patches) fill(contour(p),'#77ba48');
      for(const {x,z,w,h,angle,spacing,crop} of tiles) {
        ctx.save();ctx.translate(x,z);ctx.rotate(angle);
        lane(0,0,w+.75,h+.75,'#bccf5a');
        const orchard=crop==='tree';
        lane(0,0,w,h,orchard?'#739f39':crop==='flower'?'#a77249':'#8e5031');
        for(let row=(spacing-h)/2;row<h/2;row+=spacing) {
          rect(0,row,w-.34,1.41,orchard?'#8dbc48':'#b46c37');
          rect(0,row,w-.73,.54,orchard?'#97c152':'#d6904f');
        }
        ctx.restore();
      }
    }
    if(id==='bloom') {
      for(const p of patches) fill(contour(p),'#82bb59');
      for(let i=0;i<1540;i++) circle(rand()*110-55,rand()*112-56,.096,'#ffe2f2a0');
    }
    if(id==='fort') {
      const court=new Path2D();
      for(const [x,z] of tiles[0].outline) court.lineTo(x,z);
      court.closePath();fill(court,'#d0c9b4');
      ctx.save();ctx.clip(court);
      for(let i=-44;i<46;i+=2) {
        rect(i,0,.041,96,'#6955754e');rect(0,i,96,.041,'#6955754e');
      }
      circle(-13,-12,11,'#c57452');circle(-13,-12,10.35,'#ffe694',.39);
      ctx.restore();
    }
    if(id==='mesa') {
      for(const p of patches) {
        fill(contour(p,1.39),'#e2924b');fill(contour(p),'#cf6e3b');
      }
      for(let i=0;i<3100;i++) rect(rand()*110-55,rand()*112-56,rand()*.6,.096,'#ffddab7d');
    }
    if(id==='candy') {
      for(const p of patches) fill(contour(p),'#f897bf');
      for(let i=0;i<2200;i++) rect(rand()*112-56,rand()*112-56,.28,.107,['#ff5596','#fffee6','#28e4dd'][i%3]);
    }
  }

  const paths=routes.map(road=>({...road,path:roadPath(road)}));
  for(const {type,path,width} of paths) {
    if(type==='walk') stroke(path,width,'#ffe4b4');
    if(type==='dirt'||type==='dust') {
      stroke(path,width+.36,type==='dust'?'#cd8b54':'#be9947');
      stroke(path,width,type==='dust'?'#e6a666':'#e6b86b');
    }
    if(type==='icing') {
      stroke(path,width+.65,'#ed80ae');
      stroke(path,width,'#ffebbf');
      stroke(path,.4,'#ff8eab',[.65,1.3]);
    }
    if(type==='link') {
      stroke(path,width,'#302a5d');stroke(path,.18,'#ff69fa');
    }
    if(type==='tracks') stroke(path,.23,'#f8ffffb0',[.26,.67]);
  }
  for(const road of paths) {
    const {type,path,width}=road;
    if(type==='rail') {
      stroke(path,width+3.8,'#e0a264');stroke(path,width,'#a66e49');
      ctx.save();ctx.lineCap='butt';ctx.setLineDash([.36,.48]);
      ctx.strokeStyle='#703c34';ctx.lineWidth=3.4;ctx.stroke(path);ctx.restore();
      for(const side of [-1,1]) {
        const rail=roadPath(road,side);
        stroke(rail,.23,'#4d4055');stroke(rail,.069,'#eee2dc');
      }
    }
    if(type==='river') {
      stroke(path,width+2.9,'#eadaaf');stroke(path,width+1.9,'#76eaea');stroke(path,width,water);
      for(let i=0;i<580;i++) {
        const {x,z}=routePose(road,rand(),rand()*8-4);
        rect(x,z,rand()*.68+.12,.08,'#fffcff99');
      }
    }
    if(type==='circuit') {
      stroke(path,width+.63,'#41efff');stroke(path,width,'#272348');
      stroke(path,.2,'#fa70ff',[.98,1.21]);
    }
  }
  for(const {x,z,angle} of bridges) {
    ctx.save();ctx.translate(x,z);ctx.rotate(-angle);
    rect(0,0,5.7,17,'#87373e');
    for(let j=-12;j<=12;j++) rect(0,j*.66,5.55,.61,'#d76450');
    for(const s of [-1,1]) rect(s*2.68,0,.2,17,'#ffc064');
    ctx.restore();
  }

  ctx.save();
  ctx.translate(world.sx,world.sz);
  const site={x:0,z:0,rx:6.6,rz:5.6,phase:1.3};
  if(id==='port') {
    rect(-6,0,16,3.6,'#80423c');rect(0,0,10,8,'#80423c');
    for(let i=-27;i<10;i++) {
      const h=i< -10?3.42:7.8;
      rect(i*.5+.25,0,.46,h,i%3?'#ecab65':'#ffd08d');
      for(const s of [-1,1]) circle(i*.5+.25,s*(h/2-.19),.064,'#753841');
    }
    for(let i=-4;i<5;i++) rect(i,3.68,.98,.48,i%2?'#ff5049':'#fff5d3');
  } else if(id==='bloom') {
    fill(contour(site,1.14),'#f6e3ac');
    fill(contour(site),'#79f2dc');fill(contour(site,.92),'#2bb8bb');
    for(const s of [-1,1]) {
      circle(4.65*s,-1.5,1.42,'#fce1af');circle(4.65*s,-1.5,1.21,'#94cc54');
      circle(3*s,2.75,.68,'#f1e3ce');
    }
    for(let i=0;i<9;i++) circle(.42*Math.cos(i),i-3,.64,'#f1e3ce');
    for(let i=0;i<16;i++) {
      const x=(i%2?1:-1)*(1.6+rand()*1.5),z=rand()*5-2;
      circle(x,z,.54,'#beffed77',.05);circle(x,z,.38,'#76c947');
      if(i%3===0) circle(x+.12,z,.19,'#ffabcf');
    }
  } else if(id==='ice') {
    fill(contour(site),'#f1fbff');
    for(let i=0;i<12;i++) {
      ctx.rotate(TAU/12);
      const crack=new Path2D('M0 5 L.6 6.6 L.2 7 L1 9 M.2 7 L-1 7.6');
      stroke(crack,.23,'#54b6df');stroke(crack,.095,'#ffffff');
    }
    for(let i=0;i<16;i++) circle(-2.8+i*.37,3.54+.24*(i%2),.11,'#80b9df');
  } else if(id==='mesa') {
    for(const [i,color] of ['#dc8750','#aa5341','#f29846','#824449'].entries())
      fill(contour(site,1.12-i*.18),color);
    for(let i=0;i<90;i++) rect(rand()*8-4,rand()*5-2.5,.19,.12,i%2?'#ffdf51':'#ffab73');
  } else if(id==='neon') {
    circle(0,0,6,'#191835');
    circle(0,0,5.8,'#6dfaff',.15);circle(0,0,3.9,'#fe58ce',.28);
    rect(0,0,4,.6,'#fff');
    for(const s of [-1,1]) rect(s*1.8,0,.65,4.6,'#fff');
    for(let i=0;i<32;i++) {ctx.rotate(TAU/32);rect(0,5.3,.23,.47,i%4?'#8064ee':'#fff')}
  } else if(id==='farm') {
    fill(contour(site),'#acc947');
    for(let j=-3;j<=3;j++) for(let i=-4;i<=4;i++) {
      const x=(i+.5*(j&1))*1.23,z=j*1.06;
      if(Math.hypot(x,z)>4.9) continue;
      ctx.beginPath();
      for(let k=0;k<6;k++) ctx.lineTo(x+.66*Math.sin(k*TAU/6),z+.66*Math.cos(k*TAU/6));
      ctx.fillStyle=rand()<.4?'#ffd358':'#ffc039';ctx.fill();
    }
  } else if(id==='candy') {
    circle(0,0,6,'#9b4937');circle(0,0,5.55,'#fff6dc');
    for(let i=0;i<10;i++) {
      ctx.rotate(TAU/10);
      fill(new Path2D('M0 0 Q4 0 5.42 0 A5.42 5.42 0 0 1 5.155 1.675 Q4 0 0 0'),'#ff4269');
    }
  } else if(id==='pirate') {
    fill(contour(site),'#ffe89e');
    stroke(new Path2D('M0 0 C-4 5 8 5 1 14'),.27,'#924229',[.62,.63]);
    stroke(new Path2D('M-2 -2 L2 2 M-2 2 L2 -2'),.66,'#ef4141');
  } else {
    circle(0,0,6,'#704163');circle(0,0,5.6,'#ffe282',.2);
    for(let i=0;i<24;i++) {ctx.rotate(TAU/24);rect(0,5,.6,.6,i%2?'#ce5064':'#ffc155')}
    fill(new Path2D('M-3 -2 L-1.4 0 L0 -3 L1.4 0 L3 -2 L2.2 2 L-2.2 2Z'),'#ffc64d');
    rect(0,2.5,4.6,.32,'#fff49a');
  }
  ctx.restore();

  for(const {x,z,r,angle} of zones) {
    if(id==='farm'||id==='bloom') continue;
    const tint=id==='neon'?'#43fdec':id==='candy'?'#ff53b4':'#fc6038';
    circle(x,z,r,tint+'7a');circle(x,z,r,tint,.24);circle(x,z,r*.79,'#fff4e3',.12);
    if(id==='neon') {
      ctx.save();ctx.translate(x,z);ctx.rotate(-angle);
      for(const i of [-1,0,1]) for(const s of [-1,1]) {
        ctx.save();ctx.translate(s*.75,i*1.45);ctx.rotate(-s*.61);rect(0,0,2,.48,'#ffffff');ctx.restore();
      }
      ctx.restore();
    }
  }
  ctx.lineWidth=.24;ctx.strokeStyle='#fff7c9';ctx.setLineDash([1.46,.55]);ctx.strokeRect(-56,-56,112,112);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
