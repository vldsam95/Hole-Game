'use strict';
const extent=56;
const TAU = 2 * Math.PI;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const maps = [
  ['port', 'עיר החוף', 'מוניות נוסעות בשדרות. במים הזרם סוחף דרומה.', '#60cfb4', '#38cce1'],
  ['bloom', 'גני הסאקורה', 'רוח בין עצי הדובדבן מסיעה חפצים קטנים מצד לצד.', '#9edb83', '#52c8d7'],
  ['ice', 'מפרץ הקרח', 'באגם הקפוא מחליקים מהר. שנו כיוון מוקדם כדי לבלום.', '#f0faff', '#64caff'],
  ['mesa', 'קניון השמש', 'גייזרים מתפרצים ומעיפים חפצים באוויר. התרחקו מהטבעות.', '#f5ba70', '#43c7bd'],
  ['neon', 'מסלול ניאון', 'פסים זוהרים בכביש הטבעתי מעניקים תאוצה.', '#554997', '#27214b'],
  ['farm', 'עמק הטחנות', 'רוח הטחנות מסחררת את היבול סביבן.', '#a9d958', '#61ceda'],
  ['candy', 'אי הסוכר', 'משטחי הג׳לי מקפיצים אתכם ואת הממתקים החוצה.', '#ffc7df', '#9c88eb'],
  ['pirate', 'איי האוצר', 'בין האיים יש זרמי ים מתחלפים ותיבות ששוות פי שלושה.', '#ffdf93', '#26ced2'],
  ['fort', 'מצודת הכתר', 'התחילו במחנות שמחוץ לחומה. בלב המצודה מחכים אוצר וארמון ענק.', '#91c970', '#4eb6dc']
].map(([id, name, hint, land, water], index) => ({id, name, hint, land, water, index}));
const modes = [
  ['מרוץ נקודות', 'שתי דקות וחצי מול שבעה יריבים. מי שצובר הכי הרבה נקודות מנצח. אחרי בליעה חוזרים לזירה.'],
  ['הישרדות', 'עשרה יריבים והזדמנות אחת לכל שחקן. השדה הסגול מצטמצם ושוחק את הגודל שלכם. האחרון שנשאר מנצח.'],
  ['ניקוי חופשי', 'כל המפה שלכם, בלי יריבים ובלי מגבלת זמן. בלעו את כל החפצים, עד האחרון שבהם.']
];
const skins = [
  ['תכלת', '#24faff', '#1473ff', '#842cf9'], ['דובדבן', '#ff5579', '#de1640', '#ff6031'],
  ['לימון', '#e0ff46', '#61d529', '#00d987'], ['לבנדר', '#d992ff', '#8137fe', '#fa49cd'],
  ['שמש', '#fff559', '#ff880e', '#ff3218'], ['מסטיק', '#ff81e9', '#fa2d99', '#9355ff'],
  ['קרחון', '#ffffff', '#77bfff', '#4e82ff'], ['מנטה', '#4affc3', '#00aba4', '#1f71ff'],
  ['לבה', '#ffb733', '#ee441e', '#c91c44'], ['אוכמניות', '#808aff', '#472cea', '#199afa'],
  ['יער', '#94ff68', '#24af6c', '#66d3c3']
];
// Measure the widest horizontal cross section, including awnings, wheels and foliage.
function dimensions(geometry) {
  const vertices=geometry.attributes.position;
  let radius2=0;
  for(let i=0;i<vertices.count;i++) {
    const x=vertices.getX(i),z=vertices.getZ(i);
    radius2=Math.max(radius2,x*x+z*z);
  }
  return {radius:Math.sqrt(radius2),height:geometry.boundingBox.max.y};
}
const anchored=new Set(('light tree pine palm cherry cactus candyTree sign hydrant bollard banner stall '+
  'pagoda wall fountain wheel windmill torii mesaRock iceberg reactor donut').split(' '));
// Routes are shared by the terrain painter and moving vehicles.
function routePose(route,progress,offset=0) {
  const t=progress-Math.floor(progress);
  const point=route.curve.getPointAt(t);
  const tangent=route.curve.getTangentAt(t);
  return {x:point.x+offset*tangent.z,z:point.z-offset*tangent.x,
    angle:Math.atan2(tangent.x,tangent.z)};
}
function coastX(z) {
  return 38+3.7*Math.sin(z*.094+.51)+1.7*Math.cos(z*.21)-.67*Math.sin(z*.37);
}
function patchRadius(patch,a) {
  const phase=patch.phase;
  return 1+.124*Math.cos(a*3+phase)+.083*Math.sin(a*5-phase)+.045*Math.cos(a*8+phase);
}
function onPatch(area,p) {
  const x=(p.x-area.x)/area.rx,z=(p.z-area.z)/area.rz;
  if(Math.abs(x)>1.26||Math.abs(z)>1.26) return false;
  return Math.hypot(x,z)<patchRadius(area,Math.atan2(z,x));
}
const themes={
  port:['can','paper','can','cone'],
  bloom:['flower','pebble','apple'],ice:['pebble','can','penguin'],
  mesa:['pebble','can','coin'],neon:['can','coin','paper'],farm:['apple','flower','pumpkin'],
  candy:['candy','apple','mushroom'],pirate:['coin','shell','pebble'],fort:['coin','apple','pebble']
};
function makeWorld(map,seed=0) {
  const id=map.id;
  const rand=randomStream(7929+map.index*977+seed);
  const range=(lo,hi)=>lo+(hi-lo)*rand();
  const pick=list=>list[Math.floor(rand()*list.length)];
  const bits=themes[id];
  const objects=[],tiles=[],zones=[],routes=[],patches=[],bridges=[];
  const streets={x:[-42,-17,0,20],z:[-43,-26,0,18,41]};
  const models=new Map();
  function model(kind,variant) {
    const key=kind+'-'+variant;
    if(!models.has(key)) {
      const geometry=buildArt(kind,variant,id);
      models.set(key,{geometry,...dimensions(geometry)});
    }
    return models.get(key);
  }
  function add(kind,x,z,scale=1,angle=0,variant=Math.floor(rand()*4)) {
    const shape=model(kind,variant);
    const r=shape.radius*scale,height=shape.height*scale;
    const obj={kind,x,z,scale,r,height,angle,variant,fixed:anchored.has(kind)||r>1.96,
      vx:0,vz:0,y:0,vy:0,spin:0,phase:rand()*TAU,tilt:0,eaten:false};
    objects.push(obj);
    return obj;
  }
  function zone(x,z,r,angle=0) {zones.push({x,z,r,angle})}
  function patch(x,z,rx,rz) {
    const area={x,z,rx,rz,phase:rand()*TAU};
    patches.push(area);
    return area;
  }
  const drivingPaths=[];
  function route(type,width,coords,closed=false) {
    const curve=new T.CatmullRomCurve3(coords.map(([x,z])=>new T.Vector3(x,0,z)),closed);
    const road={type,width,curve,length:curve.getLength()};
    if(type==='rail'||type==='circuit'||(type==='dirt'&&routes.length===0)) {
      const clearance=type==='circuit'?2.96:1.46;
      drivingPaths.push({clearance,samples:curve.getSpacedPoints(Math.ceil(road.length))});
    }
    routes.push(road);
    return road;
  }
  function travel(kind,road,t,speed,offset=0,scale=1) {
    const {x,z,angle}=routePose(road,t,offset);
    const moving=add(kind,x,z,scale,angle+(speed<0?Math.PI:0));
    moving.trip={road,t,speed,offset};
  }
  function traffic(kind,axis,lane,position,speed,start=-54,end=54,scale=1,walk=false) {
    const angle=axis==='x'?Math.sign(speed)*Math.PI/2:speed<0?Math.PI:0;
    const moving=add(kind,axis==='x'?position:lane,axis==='x'?lane:position,scale,angle);
    moving.drive={axis,speed,start,end,walk};
  }
  // Loose groups have several local centres. Reserve space around larger props.
  function clear(x,z,r) {
    if(Math.abs(x)>=55||Math.abs(z)>=55) return false;
    if(r>.52) for(const {clearance,samples} of drivingPaths) {
      const margin=clearance+r;
      if(samples.some(p=>Math.abs(p.x-x)<margin&&(p.x-x)**2+(p.z-z)**2<margin*margin)) return false;
    }
    for(const o of objects) {
      const d=(o.r+r)*.89;
      if(Math.abs(o.x-x)<d && (o.x-x)**2+(o.z-z)**2<d*d) return false;
    }
    return true;
  }
  function group(x,z,w,h,count,pool,min=.72,max=1.15) {
    const cx=range(-.46,.46),cz=range(-.46,.46);
    for(let i=0;i<count;i++) {
      const kind=pick(pool),scale=range(min,max),variant=Math.floor(rand()*4);
      const radius=model(kind,variant).radius*scale;
      for(let k=0;k<9;k++) {
        const a=rand()*TAU,focus=k===0 && i%3!==0;
        const d=Math.sqrt(rand())*(focus ? .54 : 1);
        const px=x+w*(d*Math.cos(a)+(focus?cx:0));
        const pz=z+h*(d*Math.sin(a)+(focus?cz:0));
        if(clear(px,pz,radius)) {add(kind,px,pz,scale,rand()*TAU,variant);break}
      }
    }
  }
  function verge(road,side,count,pool,min=.72,max=1.11) {
    for(let i=0;i<count;i++) {
      const sign=side||pick([-1,1]);
      const {x,z,angle}=routePose(road,rand(),sign*(road.width*.5+range(.4,3.6)));
      const kind=pick(pool),scale=range(min,max);
      if(clear(x,z,model(kind,0).radius*scale)) add(kind,x,z,scale,angle+range(-.67,.67));
    }
  }
  if(id==='port') {
    const edgesX=[-60,...streets.x], edgesZ=[-60,...streets.z,60];
    const districts=[
      ['homes','shops','park','towers','market','homes'],
      ['park','towers','hotel','plaza','towers','shops'],
      ['homes','park','shops','market','hotel','park'],
      ['market','towers','shops','park','homes','plaza']
    ];
    for(let i=0;i<districts.length;i++) for(let j=0;j<districts[i].length;j++) {
      const x=(edgesX[i]+edgesX[i+1])/2,z=(edgesZ[j]+edgesZ[j+1])/2;
      const w=edgesX[i+1]-edgesX[i]-7.1,h=edgesZ[j+1]-edgesZ[j]-7.1;
      const type=districts[i][j];
      tiles.push({x,z,w,h,type});
      if(type==='park') {
        group(x-w*.19,z-h*.14,w*.34,h*.37,11,['tree','bush','palm'],.71,1.23);
        group(x+w*.24,z+h*.22,w*.2,h*.28,5,['bench','person','bush']);
        add('star',x+1.2,z-1.8,1.35);
      } else if(type==='hotel'||type==='plaza') {
        add(type==='hotel'?'hotel':'fountain',x-.6,z-1.35,type==='hotel'?1:1.49);
        group(x,z+h*.25,w*.44,h*.16,9,['palm','bench','scooter','person']);
      } else if(type==='market') {
        for(let n=0;n<3;n++) add('stall',x-w*.26,z+(n-1)*h*.23,.9,Math.PI/2);
        add('shop',x+w*.19,z-h*.13,.94,-Math.PI/2);
        group(x,z,w*.48,h*.47,19,['person','crate','parasol','scooter','bin']);
      } else {
        const cols=Math.max(1,Math.floor((w-1)/5.4)), rows=Math.max(1,Math.floor((h-1)/5.4));
        for(let ix=0;ix<cols;ix++) for(let iz=0;iz<rows;iz++) {
          const px=x+(ix-(cols-1)/2)*(w-1.7)/cols,pz=z+(iz-(rows-1)/2)*(h-1.8)/rows;
          const kind=type==='towers'?pick(['tower','block']):type==='homes'?'house':iz===rows-1?'shop':'block';
          if(ix+iz>0 && rand()<.24) group(px,pz,2.3,2.3,6,['tree','bush','bench']);
          else add(kind,px,pz,range(.74,.9),iz===0&&rows>1?Math.PI:0);
        }
      }
      for(const side of [-1,1]) {
        const edge=z+side*(h/2-.45);
        group(x,edge,w*.48,.49,Math.floor(range(3,7)),['mail','sign','person','bin','cone','bollard','hydrant']);
        group(x+range(-.2,.2)*w,edge,w*.35,.56,Math.floor(range(5,12)),['paper','can']);
        group(x+side*(w/2-.62),z,.42,h*.44,4,['light','palm','bench','bush'],.69,.91);
        traffic('person','x',edge-side*.39,x+range(-2,2),side*range(.6,1.18),x-w*.39,x+w*.39,.9,true);
      }
    }
    for(const dir of [-1,1]) for(const axis of ['x','z']) {
      const end=axis==='x'?22:54;
      for(const street of streets[axis==='x'?'z':'x']) {
        const speed=dir*range(3.4,5.12),count=axis==='x'?5:6;
        for(let n=0;n<count;n++) {
          const car=pick(['car','taxi','van','car','bus','taxi']);
          traffic(car,axis,street+dir*1.66,-54+(n+range(.15,.74))*(end+54)/count,speed,-54,end);
        }
      }
    }
    add('wheel',31,-21,1.1,Math.PI/2);
    for(const z of [-47,-33,-8,7,13,31,44]) {
      const coast=coastX(z);
      group(30,z,3.2,5,Math.floor(range(3,8)),['palm','parasol','bench','person']);
      group(coast-1.9,z,2.5,5.6,17,['shell','can','paper']);
      group(27,z,.83,6.6,11,['cone','bin','person','scooter']);
      group(coast+6,z,5.1,5.5,6,['boat','barrel','barrel','star']);
    }
    for(let i=0;i<6;i++) traffic('person','z',i%2?3.88:4.6,i*1.84-4.5,i%2 ? .84 : -.97,-5.6,5.6,.86,true);
    add('scooter',14.5,-3,.96,.72);

  } else if(id==='bloom') {
    const river=route('river',9.6,[[-59,-16],[-38,-11],[-23,3],[0,0],[19,7],[33,18],[59,12]]);
    const walks=[
      route('walk',3.1,[[-56,-25],[-38,-23],[-24,-13],[0,-10],[21,-18],[41,-3],[57,-5]]),
      route('walk',2.7,[[-53,16],[-32,12],[-12,22],[0,10],[18,18],[31,30],[58,27]]),
      route('walk',2.4,[[-41,56],[-35,27],[-43,12],[-38,-23],[-30,-46],[-8,-43],[8,-25],[32,-35],[51,-54]]),
      route('walk',3.6,[[2,-54],[7,-35],[0,-10],[0,10],[9,31],[31,30],[39,54]]),
      route('walk',2.6,[[41,-3],[34,8],[31,30],[19,43],[-10,46],[-35,27]])
    ];
    for(const [x,z,angle] of [[-40,-11,-.31],[0,0,0],[32.5,18,-.14]]) {
      bridges.push({x,z,angle});
      add('torii',x-Math.sin(angle)*6,z-Math.cos(angle)*6,1.16,angle);
      for(const side of [-1,1]) for(let i=-3;i<=3;i++) {
        const dx=side*2.32,dz=i*1.95;
        add('lantern',x+dx*Math.cos(angle)+dz*Math.sin(angle),z+dz*Math.cos(angle)-dx*Math.sin(angle));
      }
    }
    for(const [x,z,kind,s] of [[-16,-34,'pagoda',1.9],[33,-25,'house',1.31],[-27,34,'house',1.4],
      [45,37,'pagoda',1.3],[-48,-39,'house',1.1],[17,37,'stall',1.31],[-13,31,'stall',1.14]]) {
      add(kind,x,z,s,range(-.69,.62)+(z>0?Math.PI:0));
      group(x,z,10,8,15,['lantern','rock','bush','bench']);
      group(x,z,12,10,32,bits);
    }
    for(const [x,z,w,h] of [[-42,30,9,18],[-24,-19,14,7],[42,-38,15,14],[18,-5,12,7],[5,43,12,10],[45,4,8,6]]) {
      patch(x,z,w,h);
      group(x,z,w,h,27,['cherry','cherry','bush','rock'],.64,1.38);
      group(x,z,w,h,32,bits);
    }
    verge(river,0,98,['cherry','lantern','rock']);
    for(const walk of walks) verge(walk,0,63,['flower','apple','lantern','mushroom']);
  } else if(id==='mesa') {
    const train=route('rail',4.4,[[-12,-55],[-10,-36],[0,-11],[0,5],[9,23],[6,37],[-3,55]]);
    for(const phase of [.22,.54,.95]) {
      travel('engine',train,phase,5.8);
      for(let i=1;i<=3;i++) travel('tram',train,phase-i*6.96/train.length,5.8);
    }
    for(const coords of [
      [[-56,-30],[-29,-17],[-10,-25],[13,-23],[31,-9],[58,-16]],
      [[-55,27],[-37,15],[-18,19],[0,6],[22,4],[39,24],[52,55]],
      [[-35,-51],[-29,-17],[-19,2],[-18,19],[-28,41],[4,36],[39,24]]
    ]) {
      const road=route('dust',range(3,5),coords);
      verge(road,0,55,['cactus','barrel','rock','crate']);
      verge(road,0,73,bits);
    }
    for(const [x,z,s] of [[-46,-41,1.35],[-32,-45,.9],[-43,-24,.84],[22,-43,1.22],[33,-37,.92],
      [47,-33,1.15],[37,6,.92],[48,4,1.4],[-35,32,1.1],[-44,40,1.35],[22,46,1.17]]) {
      patch(x,z,9*s,7*s);
      add('mesaRock',x,z,s,rand()*TAU);
      group(x,z,11,9,14,['cactus','pebble','rock']);
    }
    for(const [x,z,r] of [[-37,-5,5.2],[17,-11,4],[30,18,3.36],[-13,37,6.3],[44,-48,4]]) {
      zone(x,z,r);group(x,z,r+2,r+2,24,['rock','pebble','coin']);
    }
    for(const [x,z,kind] of [[-11,2,'saloon'],[-13,-7,'shack'],[-14,12,'shack'],[9,-4,'saloon'],
      [15,13,'shack'],[-28,24,'tent'],[18,32,'tent'],[24,-26,'shack'],[-23,-31,'tent']]) {
      add(kind,x,z,range(1,1.44),x>0?-1.48:1.46);
      group(x,z,7,7,16,['person','barrel','crate','cart']);
      group(x,z,9,9,21,bits);
    }
    verge(train,0,89,['barrel','rock','can','crate']);
  } else if(id==='farm') {
    const track=route('dirt',4.2,[[-54,-4],[-33,-8],[-9,-3],[7,0],[25,-12],[41,-11],[54,-17]]);
    travel('tractor',track,.19,1.94);
    travel('cart',track,.71,-1.64);
    for(const coords of [
      [[-43,-56],[-35,-30],[-33,-8],[-25,13],[-32,31],[-26,56]],
      [[-55,31],[-32,31],[-13,25],[7,32],[34,28],[55,34]],
      [[0,-56],[5,-31],[-1,-12],[7,0],[7,32],[16,55]],
      [[-35,-30],[-14,-32],[5,-31],[31,-35],[41,-11],[32,7],[34,28]]
    ]) {
      const road=route('dirt',range(2.3,3.4),coords);
      verge(road,0,60,['apple','flower','crate','rock']);
    }
    // Rows follow each field's own slope.
    for(const [x,z,w,h,angle] of [[-19,-19,22,14,.18],[-44,13,13,20,-.26],[18,-23,17,10,-.42],
      [21,14,15,19,.22],[-6,44,25,13,.24],[42,45,19,12,-.1],[-21,-46,21,12,-.12],[44,-34,11,22,-.2]]) {
      const orchard=x===-44||x===18;
      const crop=orchard?'tree':w>19?'pumpkin':'flower';
      const spacing=orchard?3.4:2;
      tiles.push({x,z,w,h,angle,spacing,crop});
      for(let j=(spacing-h)/2;j<h/2;j+=spacing) for(let i=(spacing-w)/2;i<w/2-.4;i+=spacing*.91) {
        if(rand()<.19) continue;
        const px=x+i*Math.cos(angle)-j*Math.sin(angle)+range(-.2,.2);
        const pz=z+j*Math.cos(angle)+i*Math.sin(angle)+range(-.24,.24);
        add(crop,px,pz,range(.76,1.17));
        if(orchard) group(px,pz,2,2,3,['apple']);
      }
    }
    for(const [x,z] of [[-13,13],[23,-44],[44,19]]) {
      zone(x,z,8);add('windmill',x,z,range(1,1.25),range(-.58,.58));
      group(x,z,9,8,32,['sheep','apple','pumpkin','flower']);
    }
    for(const [x,z] of [[-46,-23],[-46,43],[33,-24],[18,44],[-19,4]]) {
      add('barn',x,z,range(.95,1.24),range(-.41,.41));
      if(x!==-19) add('silo',x+(x===33?-5.7:5.7),z-1.7,range(.86,1.1));
      if(x!==33) add('tractor',x+3,z+4.2,.87,rand()*TAU);
      group(x,z,9,7,23,['sheep','crate','barrel','bush']);
      group(x,z,11,8,26,bits);
    }
    for(const [x,z,w,h] of [[-44,-43,12,9],[-4,9,7,13],[44,2,11,9],[14,-48,11,6],[-18,34,10,6]]) {
      patch(x,z,w,h);
      group(x,z,w,h,19,['tree','bush','tree']);
      group(x,z,w,h,47,['apple','flower']);
    }
  } else if(id==='pirate') {
    for(const [x,z,w,h] of [[-38,-36,15,12],[-8,-43,9,7],[30,-36,21,13],
      [-44,-9,7,9],[-9,-5,21,16],[42,-6,10,9],[-36,31,13,20],[-6,42,10,8],[25,26,18,15],[45,47,6,6]]) {
      const island=patch(x,z,w,h);
      const camp=w>11;
      const a=range(0,TAU);
      const dx=Math.cos(a)*w*.31,dz=Math.sin(a)*h*.31;
      if(camp) add(pick(['shack','tent']),x-dx,z-dz,range(1.08,1.48),rand()*TAU);
      const foliage=w>9?['palm','palm','bush','rock']:pick([['rock','bush'],['palm','palm']]);
      group(x+dx,z+dz,w*.51,h*.55,Math.floor(w*range(.57,1.47)),foliage);
      group(x-dx,z-dz,w*.42,h*.48,camp?16:7,['barrel','crate','chest']);
      group(x,z,w*.84,h*.88,Math.floor(w*2.64),bits);
      for(let i=0;i<14;i++) {
        const a=rand()*TAU,d=patchRadius(island,a);
        const px=x+Math.cos(a)*w*d,pz=z+Math.sin(a)*h*d;
        if(clear(px,pz,.31)) add('shell',px,pz,range(.75,1.21),a);
      }
    }
    for(const [x,z,a] of [[-25,-19,.7],[10,-21,-1.19],[-13,22,.45],[39,8,1.17],[8,45,-.27]]) {
      add('galleon',x,z,range(.92,1.11),a);
      group(x,z,10,6,8,['boat','barrel','barrel']);
    }

  } else if(id==='fort') {
    // The curtain wall follows the hillside and leaves breaks for three gates.
    const outline=[[-41,-33],[-12,-41],[24,-34],[32,-11],[43,6],[29,28],[-4,31],[-34,19],[-44,-8]];
    tiles.push({outline});
    for(let i=0;i<outline.length;i++) {
      const [x,z]=outline[i],[ex,ez]=outline[(i+1)%outline.length];
      const count=Math.round(Math.hypot(ex-x,ez-z)/4);
      const angle=-Math.atan2(ez-z,ex-x);
      add('keep',x,z,range(.88,1.23));
      for(let j=1;j<count;j++) {
        if([1,5,8].includes(i)&&Math.abs(j-count*.55)<1.04) continue;
        add('wall',x+(ex-x)*j/count,z+(ez-z)*j/count,1,angle);
      }
    }
    add('palace',-13,-12,1.59);
    group(-13,-12,11,10,35,['chest','star','coin']);
    for(const coords of [
      [[-55,-27],[-43,-21],[-27,-15],[-8,-2],[9,3],[13,29],[18,40],[46,55]],
      [[1,-56],[7,-37],[3,-23],[9,3],[28,10],[51,14]],
      [[-41,48],[-23,31],[-19,14],[-8,-2]]
    ]) {
      const road=route('dust',4.8,coords);
      verge(road,0,65,['banner','person','barrel','lantern']);
      verge(road,0,92,bits);
    }
    for(const [x,z] of [[-32,-4],[-25,-26],[17,-19],[28,3],[18,18],[-8,15],[-35,8]]) {
      if(x===-8) add('fountain',x,z,1.37);
      else if(x===28) {
        for(const offset of [-3.6,0,3.6]) add('stall',x+offset,z+offset*.28,.95,-.28);
      } else {
        add(x===-25?'keep':'house',x,z,range(.95,1.23),range(-1,1));
        if(x===17||x===-32) add('stall',x+3,z+4,1,range(-1,1));
      }
      group(x,z,8,8,21,['person','crate','barrel','cart']);
    }
    for(const [x,z] of [[-46,23],[-13,43],[39,40],[43,-28],[24,-47],[-45,-45]]) {
      if(x!==-45&&x!==24) add('tent',x,z,range(1.06,1.8),rand()*TAU);
      group(x,z,12,9,24,['tree','pine','rock','cart','bush']);
      group(x,z,11,12,46,[...bits,'crate','person']);
    }
  } else if(id==='ice') {
    patch(-4,1,34,25);
    patch(18,-17,17,17);
    patch(-20,21,13,14);
    for(const [x,z,s] of [[-46,-27,1.31],[-36,-37,.9],[-21,-42,1.14],[6,-18,.84],
      [34,-42,1.26],[47,-28,1.01],[42,26,1.3],[-7,43,1.22],[-39,31,1.18]]) {
      add('iceberg',x,z,s,rand()*TAU);
      group(x,z,10,11,22,['crystal','rock','snowman']);
      group(x,z,12,12,18,bits);
    }
    for(const [x,z] of [[-27,-12],[0,-32],[17,-42],[42,7],[18,33],[-40,7],[-27,46],[-10,17]]) {
      add('igloo',x,z,range(.89,1.43),rand()*TAU);
      group(x,z,12,9,21,['pine','snowman','crate','barrel']);
      group(x,z,9,8,23,bits);
    }
    for(const [x,z] of [[-22,-32],[48,43],[38,-9],[-51,4],[-39,42]]) {
      group(x,z,9,12,20,['pine','pine','bush','snowman'],.62,1.29);
    }
    const crossing=route('tracks',1.2,[[-43,18],[-23,6],[-5,5],[14,-5],[24,-26]]);
    verge(crossing,0,48,['penguin','pebble','crystal']);
    for(const [z,x,count] of [[-8,6,8],[2,-20,6],[13,-12,11],[19,-18,5]]) {
      for(let i=0;i<count;i++)
        traffic('penguin','x',z+range(-1.3,1.3),x+i*1.45,range(.9,1.61),x-3,x+count*1.45+4,range(.68,1.15),true);
    }
  } else if(id==='candy') {
    const paths=[
      [[-55,4],[-34,11],[-21,-6],[-34,-28],[-18,-42],[7,-31],[17,-11],[38,-8],[51,-27]],
      [[-48,51],[-36,29],[-14,22],[8,8],[17,-11],[39,-32],[33,-54]],
      [[-53,-19],[-34,-28],[-11,-18],[8,8],[35,17],[41,35],[32,46],[6,38],[-14,22]],
      [[-2,55],[6,38],[23,24],[35,17],[53,20]]
    ];
    for(const coords of paths) {
      const road=route('icing',range(4.1,6.3),coords);
      for(const t of [.17,.56,.86]) {
        const {x,z}=routePose(road,t);
        if(!zones.some(o=>Math.hypot(o.x-x,o.z-z)<8)) zone(x,z,range(2.35,3.26));
      }
      verge(road,0,92,bits);
    }
    add('cake',-5,-3,2.28);
    for(const [x,z] of [[-44,44],[49,-25],[24,-44],[-26,9]]) {
      group(x,z,9,10,14,['candyTree','flower','mushroom']);
      group(x,z,8,10,25,bits);
    }
    for(const [x,z] of [[-43,-39],[-6,-42],[-37,-8],[4,-18],[24,2],[-20,36],[15,46],[45,3],[26,33]]) {
      add(pick(['donut','cake','donut']),x,z,range(.92,1.28),range(-.8,.8));
      patch(x,z,range(7,14),range(7,13));
      group(x,z,11,10,19,['candyTree','mushroom','flower']);
      group(x,z,12,12,46,bits);
    }
  } else if(id==='neon') {
    const loop=route('circuit',7.2,[[-43,-28],[-18,-41],[8,-35],[41,-39],[46,-16],[21,-3],
      [29,17],[42,37],[9,46],[-9,27],[-38,28],[-45,6],[-28,-9]],true);
    for(const coords of [
      [[-56,4],[-45,6],[-15,11],[8,4],[21,-3],[47,9],[56,14]],
      [[-2,-56],[8,-35],[4,-14],[8,4],[-9,27],[-12,55]],
      [[-52,49],[-38,28],[-15,11],[-23,-20],[-18,-41]]
    ]) {
      const street=route('link',3.9,coords);
      verge(street,0,66,['bollard','person','light','crystal']);
      verge(street,0,87,bits);
    }
    for(const t of [.035,.14,.26,.335,.49,.68,.81,.955]) {
      const {x,z,angle}=routePose(loop,t);
      zone(x,z,3.53,angle);
    }
    for(const direction of [-1,1]) for(let i=0;i<17;i++) {
      const t=(i+range(.02,.46))/17;
      travel(pick(['car','van','taxi']),loop,t,direction*range(5.5,6.4),direction*1.65);
    }
    add('reactor',-8,-7,1.34);
    for(const [x,z,s] of [[-44,-45,1.32],[-10,-24,.95],[27,-25,1.41],[-37,13,.87],
      [-23,42,1.48],[11,22,1.26],[-5,42,.91],[43,6,1.16],[13,-47,.91],[-48,-9,1.08]]) {
      add('spire',x,z,s,range(-.41,.42));
      group(x,z,11,9,10,['crystal','lab','bush','light'],.62,.97);
      group(x,z,10,11,29,['can','bin','coin','person','cone']);
    }
    verge(loop,0,115,['crystal','bollard','cone','person']);
  }
  // Coordinates are shared with the ground painter. Keep moving traffic intact.
  const sites={
    port:[41,13], bloom:[12,-39], ice:[18,2], mesa:[-44,6],
    neon:[14,-12], farm:[-22,16], candy:[20,-36], pirate:[-40,20], fort:[46,-5]
  };
  const [sx,sz]=sites[id];
  for(let i=objects.length-1;i>=0;i--) {
    const o=objects[i];
    if(!o.drive&&!o.trip&&(o.r<2||o.kind==='palm')&&Math.hypot(o.x-sx,o.z-sz)<6+o.r) objects.splice(i,1);
  }
  const place=(kind,x,z,s=1,a=0)=>add(kind,sx+x,sz+z,s,a);
  if(id==='port') {
    place('beacon',1,-.65,1.12,-.36);
    for(let i=0;i<6;i++) place(i%2?'crate':'barrel',-4+i*1.32,2.6,.8,i*.24);
  } else if(id==='bloom') {
    place('torii',0,-3.6,.86);
    for(const s of [-1,1]) {
      place('cherry',s*4.65,-1.5,.92);
      place('lantern',s*3,2.75,1.4);
    }
  } else if(id==='ice') {
    place('igloo',-2,-2,.86,.5);
    place('snowman',2.9,-1.5,1.35);
    for(let i=0;i<6;i++) place('penguin',i-2,2+.75*Math.sin(i),1,.6*i);
  } else if(id==='mesa') {
    place('tent',-2,-2,1.13,.36);
    place('cart',2.8,-2,.92,-.52);
    for(let i=0;i<5;i++) place('crystal',i*1.64-3,2+Math.sin(i),.63+i*.09);
  } else if(id==='neon') {
    place('rocket',0,0,1.4,-.4);
    for(let i=0;i<8;i++) place('bollard',5*Math.cos(i*TAU/8),5*Math.sin(i*TAU/8),1.24);
  } else if(id==='farm') {
    for(let i=0;i<4;i++) place('hive',i*2.68-4,-2+Math.sin(i),.89+i*.05);
    group(sx,sz+2.5,8,3,28,['flower']);
  } else if(id==='candy') {
    for(let i=0;i<6;i++) place('wafer',4*Math.sin(i*TAU/6),4*Math.cos(i*TAU/6),1.18,i*TAU/6);
    place('candyTree',0,0,1.48);
  } else if(id==='pirate') {
    place('chest',0,0,1.55,-.38);
    place('palm',3,-3,1.15);
    place('barrel',-3,1);
  } else {
    for(const s of [-1,1]) {
      place('banner',s*3.7,2,1.42);
      place('tent',s*3,-2,.96,-s*.5);
    }
    place('chest',0,1);
  }
  for(let i=0;i<13;i++) {
    const a=.28+i*.19;
    const x=sx+Math.cos(a)*5.6,z=sz+Math.sin(a)*5.6;
    if(clear(x,z,.26)) add(i===6?'star':'coin',x,z);
  }
  const gates={
    port:[10,0],farm:[0,0],mesa:[-5.4,1],bloom:[0,4.1],
    fort:[1,21],candy:[5.8,10],ice:[0,10],neon:[0,10],pirate:[0,8]
  };
  const [startX,startZ]=gates[id];
  const spawns=[{x:startX,z:startZ}];
  for(let i=0;i<10;i++) {
    let best,score=-Infinity;
    for(let j=0;j<32;j++) {
      const candidate={x:range(-48,48),z:range(-48,48)};
      const space=Math.min(...spawns.map(p=>distance(candidate,p)));
      const value=space+(clear(candidate.x,candidate.z,.68)?18:0)-Math.hypot(candidate.x,candidate.z)*.28;
      if(value>score) {score=value;best=candidate}
    }
    spawns.push(best);
  }
  // Give each player a pair of curving trails with an open central starting point.
  for(const p of spawns) {
    const angle=p===spawns[0]?0:Math.atan2(-p.z,-p.x);
    for(const sign of [-1,1]) {
      let a=angle+(sign<0?Math.PI:0)+range(-.19,.19);
      let {x,z}=p;
      const bend=range(-.16,.16);
      for(let j=0;j<8;j++) {
        a+=bend+range(-.16,.16);
        const step=range(.68,1.05);
        x+=Math.cos(a)*step;z+=Math.sin(a)*step;
        if(clear(x,z,.24)) add(pick(bits),x,z,range(.66,.88),rand()*TAU);
      }
      if(sign>0) add('star',x+Math.cos(a),z+Math.sin(a));
    }
    group(p.x,p.z,4.7,3.6,7,bits,.62,.84);
  }
  for(let i=0;i<33;i++) {
    const x=range(-52,52),z=range(-52,52);
    if(clear(x,z,.68)) add('star',x,z,1.15);
  }
  const inside=objects.filter(o=>{
    if(Math.abs(o.x)>=55||Math.abs(o.z)>=55) return false;
    if(o.drive||o.trip) return true;
    const inFront=o.z>startZ && o.z-startZ<o.height*.81+1;
    if(inFront && (o.kind==='palm'||o.kind==='tree'||o.kind==='cherry') && Math.abs(o.x-startX)<o.r+1.1) return false;
    return distance(o,spawns[0])>o.r+.57;
  });
  return {map,objects:inside,tiles,zones,spawns,model,routes,patches,bridges,streets,sx,sz};
}
