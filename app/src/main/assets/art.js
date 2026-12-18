'use strict';
// Each prop is a single vertex-coloured mesh, shared by all copies in the scene.
const T = THREE;
const cube = new T.BoxGeometry().toNonIndexed();
const roundCube = new T.BoxGeometry(1,1,1,3,3,3);
const point = new T.Vector3(), core = new T.Vector3();
for(let i=0;i<roundCube.attributes.position.count;i++) {
  point.fromBufferAttribute(roundCube.attributes.position,i);
  for(const axis of ['x','y','z']) if(Math.abs(point[axis])<.4) point[axis]=Math.sign(point[axis])*.37;
  core.copy(point).clampScalar(-.37,.37);
  point.sub(core).normalize().multiplyScalar(.13).add(core);
  roundCube.attributes.position.setXYZ(i,point.x,point.y,point.z);
}
const soft = roundCube.toNonIndexed();
const gem = new T.DodecahedronGeometry(.5,0);
const forms = new Map();
function frustum(ratio,sides) {
  const key=ratio+'-'+sides;
  if(!forms.has(key)) forms.set(key,new T.CylinderGeometry(.5*ratio,.5,1,sides).toNonIndexed());
  return forms.get(key);
}
function buildArt(kind,v=0,theme='port') {
  const points=[], colors=[];
  const mat=new T.Matrix4(), vec=new T.Vector3(), c=new T.Color();
  function append(geometry,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    mat.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).scale(vec.set(w,h,d)).setPosition(x,y,z);
    c.set(color);
    const attr=geometry.attributes.position;
    for(let i=0;i<attr.count;i++) {
      vec.fromBufferAttribute(attr,i).applyMatrix4(mat);
      points.push(vec.x,vec.y,vec.z);
      colors.push(c.r,c.g,c.b);
    }
  }
  function box(...args){append(cube,...args)}
  function bevel(...args){append(soft,...args)}
  function ball(...args){append(gem,...args)}
  function cyl(color,x,y,z,r,h,top=1,sides=10,rx=0,ry=0,rz=0) {
    append(frustum(top,sides),color,x,y,z,2*r,h,2*r,rx,ry,rz);
  }
  const white=0xfff9e7, sun=0xffb915, red=0xf34448, navy=0x23314f, black=0x202134, wood=0x955137;
  const mint=0x23d6bc, blue=0x3387ef, glass=0x277ba0, pink=0xfe6096;
  const accent=[red,mint,blue,sun][v], grass=[0x65ca36,0x17ad70,0x9bd727,0x39b648][v];
  const isSnow=theme==='ice';
  function wheel(x,y,z,r) {
    cyl(black,x,y,z,r,.19,1,10,0,0,Math.PI/2);
    cyl(0xf5eece,x+Math.sign(x)*.105,y,z,r*.54,.04,1,9,0,0,Math.PI/2);
  }
  function trunk(h) {
    cyl(wood,0,h*.48,0,.19,h,.65,7);
  }
  function windows(w,d,h,floors,cols,tint,lit=false) {
    for(let level=0;level<floors;level++) {
      const y=h+level*1.17;
      for(const sign of [-1,1]) {
        for(let i=0;i<cols;i++) {
          const x=(i-(cols-1)*.5)*w/cols;
          const color=lit && (i+level)%2===0 ? 0xffee95:tint;
          box(color,x,y,sign*d*.5,w/cols*.66,.72,.046);
          box(color,sign*w*.5,y,x*d/w,.046,.72,d/cols*.66);
        }
      }
    }
  }
  function roof(w,y,d,color) {
    for(const s of [-1,1]) {
      box(color,s*w*.25,y+.62,0,w*.61,.28,d,0,0,-s*.48);
      box(0xfff0c9,s*w*.25,y+.57,d*.5,w*.62,.19,.15,0,0,-s*.48);
    }
    box(color,0,y+1.12,0,.3,.31,d+.05);
  }
  switch(kind) {
    case 'bus': case 'van': case 'tram': {
      const bus=kind!=='van', len=bus?6.4:3.9, paint=kind==='tram'?0xbc3030:bus?0xf8871c:accent;
      bevel(paint,0,1.04,0,1.91,1.54,len);
      box(white,0,1.86,0,1.9,1.16,len-.15);
      box(glass,0,1.81,len*.5,1.75,.9,.09);
      bevel(white,0,2.49,0,2.01,.21,len);
      for(const s of [-1,1]) {
        for(let i=0;i<(bus?6:1);i++) box(navy,.958*s,1.83,len*.5-.68-i,.034,.84,.82);
        box(white,s*.66,.62,len*.5,.36,.22,.08);
        for(const side of [-1,1]) wheel(s*.93,.395,side*len*.33,.4);
      }
      if(bus) box(0xa8b8ca,0,2.65,-.44,1.15,.26,2.32);
      if(kind==='tram') {
        box(navy,0,2.88,0,.14,.75,.14);
        box(sun,0,3.25,0,1.49,.09,.12);
      }
      break;
    }
    case 'scooter':
      for(const s of [-1,1]) wheel(.02,.22,s*.5,.22);
      bevel(accent,0,.46,-.31,.49,.45,.82);
      box(navy,0,.713,-.32,.48,.11,.54);
      box(accent,0,.62,.38,.44,.78,.15,.25);
      box(navy,0,1.04,.45,.76,.08,.1);ball(white,0,1.02,.52,.28,.29,.22);
      break;
    case 'paper':
      box(white,0,.028,0,.31,.055,.43);
      box(blue,0,.066,.11,.26,.026,.11);
      break;
    case 'can':
      cyl(accent,0,.16,0,.112,.32);cyl(white,0,.32,0,.113,.025);
      cyl(white,0,.17,0,.115,.048);
      break;
    case 'apple':
      ball(v%2?red:0x76cc3a,0,.177,0,.36,.34,.35);
      box(wood,0,.36,0,.035,.17,.033,0,0,.2);break;
    case 'pebble':
      ball(v%2?0xbec8df:0x978b9a,0,.09,0,.37,.24,.28);break;
    case 'shell':
      for(let i=-2;i<=2;i++) ball(v%2?0xffb198:0xfff1d5,.081*i,.077,0,.143,.153,.42-.052*Math.abs(i));
      break;
    case 'coin':
      cyl(sun,0,.094,0,.175,.14,1,12);cyl(0xffef7f,0,.18,0,.13,.038);
      break;
    case 'mail':
      bevel(blue,0,.66,0,.68,1.3,.57);
      box(navy,0,.9,.293,.42,.11,.05);box(white,0,.62,.293,.27,.15,.05);
      break;
    case 'sign':
      cyl(navy,0,.95,0,.052,1.9);
      cyl(white,0,1.92,0,.4,.12,1,8,Math.PI/2);
      cyl(red,0,1.92,0,.344,.14,1,8,Math.PI/2);
      box(white,0,1.92,.08,.46,.12,.018);
      break;
    case 'stall':
      box(wood,0,.48,0,2.38,.94,1.55);
      for(const s of [-1,1]) box(wood,s*1.04,1.59,0,.12,1.38,.13);
      for(let i=-3;i<=3;i++) {
        box(i%2?white:accent,i*.38,2.37,0,.39,.31,1.96);
        ball(i%2?red:sun,i*.32,1.09,.18,.35,.36,.4);
      }
      break;
    case 'fountain':
      cyl(white,0,.36,0,2.34,.72,1,18);cyl(0x3deaff,0,.74,0,2.1,.12,1,18);
      cyl(white,0,1.4,0,.5,1.54,.65);cyl(white,0,2.14,0,.52,.47,2.1);
      cyl(0x56d5fe,0,2.87,0,.21,1.38,.55);ball(0xa2faff,0,3.63,0,.55,.5,.55);
      break;
    case 'hotel':
      for(let i=0;i<4;i++) {
        const w=10.4-i*1.53,d=7-i*.88;
        box(i%2?0x1598b3:0x35bfcf,0,2.69+i*5.35,0,w,5.38,d);
        windows(w,d,1.22+i*5.35,4,6,0x194269,true);
        box(white,0,5.29+i*5.35,0,w+.36,.36,d+.28);
      }
      cyl(0xdeeaff,0,23,0,.14,4);ball(red,0,25.13,0,.54,.54,.54);
      box(0xffa527,0,2.34,3.9,5.4,.33,1.88);
      break;
    case 'wheel':
      for(const s of [-1,1]) box(white,s*1.2,3.26,0,.45,7.03,.58,0,0,s*.36);
      for(let i=0;i<16;i++) {
        const a=i*TAU/16,x=Math.cos(a),y=Math.sin(a);
        box(white,x*2.89,6.66+y*2.89,0,5.86,.128,.15,0,0,a);
        box(red,x*5.66,6.66+y*5.66,0,.33,2.32,.4,0,0,a);
        bevel([pink,mint,sun,blue][i%4],x*5.79,6.45+y*5.79,.45,1.38,1.03,1.35);
        box(navy,x*5.79,6.56+y*5.79,1.14,1.12,.48,.04);
      }
      cyl(sun,0,6.66,0,.98,1.26,1,16,1.57);
      break;
    case 'taxi': case 'car': {
      const taxi=kind==='taxi', paint=taxi?0xffb40a:[0xed4652,0x21c3cd,0x525ef1,0xf6f7fb][v];
      bevel(paint,0,.53,0,1.48,.67,2.94);
      bevel(navy,0,.96,-.16,1.29,.76,1.77);
      bevel(0x4499bc,0,.99,-.16,1.32,.62,1.69);
      bevel(paint,0,1.31,-.17,1.34,.17,1.55);
      for(const s of [-1,1]) {
        box(paint,s*.659,1,-.05,.06,.62,.1);
        box(white,s*.45,.62,1.468,.35,.19,.055);
        box(red,s*.46,.62,-1.472,.35,.19,.05);
        box(navy,s*.76,.89,.49,.19,.13,.19);
        for(const side of [-1,1]) wheel(s*.71,.305,side*.91,.301);
        if(taxi) for(let i=-3;i<=3;i++) box(black,s*.744,.667+(i%2===0?.055:-.055),i*.11,.02,.11,.11);
      }
      box(navy,0,.38,1.48,.69,.16,.036);
      box(white,0,.43,-1.5,.49,.18,.02);
      if(taxi) {
        box(navy,0,1.46,-.2,.64,.22,.39);
        box(sun,0,1.5,-.2,.61,.14,.4);
      }
      break;
    }
    case 'person': {
      const skin=[0xffba84,0xba7252,0xfad19c,0xe9a16a][v];
      for(const s of [-1,1]) {
        box(navy,s*.108,.18,s*.06,.16,.34,.2);
        box(skin,s*.264,.56,0,.12,.34,.17);
      }
      box(accent,0,.56,0,.44,.48,.31);
      bevel(skin,0,1,0,.48,.48,.45);
      box(black,0,1.22,-.035,.51,.17,.48);
      for(const s of [-1,1]) box(navy,s*.105,1,.224,.045,.066,.024);
      if(v===2) box(0xf54884,0,.63,-.21,.38,.38,.17);
      box(v===1?white:accent,0,1.31,0,.56,.13,.57);
      break;
    }
    case 'cone':
      box(0xf45616,0,.065,0,.56,.13,.56);
      cyl(0xff681e,0,.38,0,.235,.64,.23);
      cyl(white,0,.41,0,.154,.13,.7);
      break;
    case 'bollard': case 'lantern':
      cyl(navy,0,.42,0,.12,.84);
      cyl(kind==='lantern'?red:sun,0,.77,0,kind==='lantern'?.28:.13,.29);
      cyl(navy,0,.99,0,.21,.14,.3);
      break;
    case 'light':
      cyl(navy,0,.21,0,.21,.42,.82);
      cyl(0x37556c,0,1.55,0,.081,3.1);
      box(navy,0,3.08,.36,.13,.14,.91);
      box(0xffefad,0,3.01,.72,.38,.17,.66);
      box(navy,0,3.13,.72,.4,.12,.7);
      break;
    case 'hydrant':
      cyl(red,0,.43,0,.207,.82); cyl(red,0,.83,0,.26,.22,.52);
      cyl(navy,0,.14,0,.24,.092); cyl(red,0,.52,0,.12,.69,1,8,0,0,1.57);
      break;
    case 'barrel': case 'bin': {
      const barrel=kind==='barrel';
      cyl(barrel?0xc07939:0x349578,0,.45,0,.34,.86);
      for(const y of [.15,.74]) cyl(navy,0,y,0,.36,.084);
      if(!barrel) cyl(0x134769,0,.88,0,.28,.04);
      break;
    }
    case 'crate': case 'chest': {
      box(0xb96d37,0,.43,0,.94,.86,.91);
      for(const s of [-1,1]) {
        box(kind==='chest'?sun:0xe8a758,s*.34,.43,0,.12,.9,.94);
        box(0x814130,0,.42+s*.31,0,.96,.12,.96);
      }
      if(kind==='chest') {bevel(0xffbd19,0,.9,0,1,.36,.94); box(sun,0,.6,.5,.27,.26,.11)}
      break;
    }
    case 'bench': case 'cart': {
      for(const s of [-1,1]) {
        box(navy,s*.64,.26,0,.11,.52,.62);
        if(kind==='cart') wheel(s*.91,.36,0,.36);
      }
      box(0xdc8840,0,.57,0,1.8,.15,.67);
      box(wood,0,.84,-.32,1.8,.52,.12,-.09);
      if(kind==='cart') {box(wood,0,.79,.32,1.8,.43,.12);ball(sun,0,1,0,1.4,.7,.68)}
      break;
    }
    case 'tree': case 'cherry': case 'bush': {
      const bush=kind==='bush', cherry=kind==='cherry';
      const y=bush?.57:2.44, r=bush?.94:1.84;
      if(!bush) trunk(y);
      ball(cherry?0xff87b3:grass,0,y,0,r,r*1.04,r);
      ball(cherry?0xffc9dc:0x9ddd40,-r*.31,y-.18,.16,r*.76,r*.8,r*.81);
      ball(cherry?0xff649e:0x45b944,r*.3,y-.33,-.18,r*.74,r*.71,r*.72);
      break;
    }
    case 'palm': {
      for(let i=0;i<7;i++) cyl(i%2?0xb66e3e:0xd58c4b,i*.052,.23+i*.45,0,.19-i*.01,.48,.88,7,0,0,-.115);
      for(let i=0;i<9;i++) {
        const a=i*TAU/9,h=i%2===0?.05:.33;
        const leaf=[0x7ddd2d,0x26bd55,0x98e42c][i%3];
        box(leaf,.32+Math.sin(a)*.52,3.25+h,Math.cos(a)*.52,.48,.15,1.12,-.33-h,a);
        box(leaf,.32+Math.sin(a)*1.37,3.17+1.8*h,Math.cos(a)*1.37,.38,.13,.98,.57,a);
      }
      for(let i=0;i<3;i++) ball(wood,.35+Math.sin(i*2)*.23,3,Math.cos(i*2)*.26,.37,.47,.38);
      break;
    }
    case 'pine':
      trunk(1);
      for(let i=0;i<3;i++) {
        cyl(0x168865,0,1.49+i*.8,0,1.09-i*.18,1.78,.03,7);
        if(isSnow) cyl(white,0,1.66+i*.8,0,.96-i*.15,1.55,0,7);
      }
      break;
    case 'parasol':
      cyl(white,0,1.03,0,.05,2.06);
      for(let i=0;i<10;i++) {
        const slice=new T.CylinderGeometry(.05,1.24,.58,1,1,true,i*TAU/10,TAU/10).toNonIndexed();
        append(slice,i%2?white:accent,0,2.02,0,1,1,1);
        slice.dispose();
      }
      cyl(sun,0,2.34,0,.09,.12);
      break;
    case 'star': {
      const outline=new T.Shape();
      for(let i=0;i<10;i++) {
        const a=i*TAU/10,r=i%2?.31:.59;
        outline[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
      }
      const star=new T.ExtrudeGeometry(outline,{depth:.135,bevelThickness:.05,bevelSize:.055,bevelSegments:1});
      append(star,0xffca13,0,.8,0,1,1,1,-.54);
      append(star,0xfff070,0,.86,.14,.65,.65,.65,-.54);
      star.dispose();
      break;
    }
    case 'rock': case 'crystal':
      if(kind==='rock') ball(0xa3939f,0,.29,0,1,.73,.86);
      else for(const s of [-1,0,1]) cyl(s?0x5deaff:0xd778ff,s*.44,1.05,0,.42,2.9-Math.abs(s),.06,5,0,0,-s*.3);
      break;
    case 'cactus':
      cyl(0x3fab60,0,1.24,0,.24,2.48);
      for(const s of [-1,1]) {box(0x399856,s*.29,1+s*.23,0,.6,.25,.27);cyl(0x3fab60,s*.54,1.24+s*.23,0,.15,.72)}
      ball(red,0,2.5,0,.23,.21,.24);
      break;
    case 'flower': case 'pumpkin': case 'mushroom':
      cyl(kind==='mushroom'?white:0x398532,0,.31,0,.11,.62);
      ball(kind==='pumpkin'?0xff7b18:kind==='mushroom'?red:accent,0,kind==='pumpkin'?.28:.61,0,.76,.55,.76);
      break;
    case 'candy': case 'candyTree': {
      const h=kind==='candy'?.48:2.31;
      if(h>1) cyl(white,0,h*.5,0,.106,h);
      for(let i=0;i<5;i++) cyl(i%2?white:accent,0,h+(i-2)*h*.15,0,h*(.42-.06*Math.abs(2-i)),.17*h);
      break;
    }
    case 'snowman':
      ball(white,0,.52,0,1.14,1.13,1.15); ball(white,0,1.33,0,.86,.86,.86);
      cyl(red,0,1,0,.39,.18);cyl(navy,0,1.8,0,.38,.32);
      box(0xf3760b,0,1.4,.43,.14,.12,.27);
      break;
    case 'sheep':
      for(const x of [-.3,.3]) box(black,x,.21,0,.12,.42,.57);
      ball(white,0,.68,0,1.23,.92,.9);ball(navy,.52,.77,0,.52,.56,.62);
      break;
    case 'boat':
      bevel(wood,0,.35,0,1.6,.66,3.54);box(white,0,.66,0,1.54,.2,3.39);
      cyl(wood,0,1.91,0,.06,2.76);
      for(let i=0;i<6;i++) box(i===2?accent:white,.62-i*.096,1.07+i*.35,0,1.22-i*.19,.36,.105);
      break;
    case 'tent':
      cyl(accent,0,1.32,0,1.76,2.64,0,6); box(navy,0,.54,1.13,.72,1.1,.25,-.5);
      break;
    case 'igloo':
      ball(0xf0fdff,0,.3,0,4.1,4.18,4.1);
      bevel(white,0,.57,1.96,1.68,1.4,1.25);box(navy,0,.42,2.597,1,.82,.06);
      break;
    case 'silo': case 'windmill':
      cyl(white,0,2.6,0,2,5.2,.68); cyl(red,0,5.73,0,1.59,1.3,.05);
      box(wood,0,.9,1.94,1.06,1.8,.16);
      if(kind==='windmill') {
        for(let i=0;i<4;i++) {
          const a=.63+i*Math.PI/2;
          box(wood,Math.sin(a)*1.55,4+Math.cos(a)*1.55,1.98,.54,3.1,.17,0,0,-a);
          box(white,Math.sin(a)*1.73,4+Math.cos(a)*1.73,2.09,.39,2.52,.09,0,0,-a);
        }
        cyl(red,0,4,2.17,.37,.38,1,10,Math.PI/2);
      }
      break;
    case 'cake':
      for(let i=0;i<3;i++) {
        const r=2.7-i*.63;
        cyl(i===1?pink:0xf59e73,0,.68+i*1.26,0,r,1.32);
        cyl(white,0,1.26+i*1.26,0,r+.07,.35);
      }
      ball(red,0,4.09,0,.86,.91,.86);
      break;
    case 'torii':
      for(const s of [-1,1]) {
        cyl(red,s*2.36,2.8,0,.28,5.6);
        cyl(navy,s*2.36,.45,0,.4,.9);
        box(red,s*3.42,6.12,0,1.52,.46,.85,0,0,s*.24);
      }
      box(red,0,4.26,0,6.42,.35,.56);box(red,0,5.67,0,7.83,.5,.77);
      box(navy,0,5.99,0,8.11,.23,.92);box(sun,0,4.97,0,.69,1.14,.48);
      break;
    case 'iceberg':
      for(const s of [-1,0,1]) {
        const x=s*2.27,h=s===0?8.6:5.7;
        cyl(0x65d9ee,x,h*.36,0,2.7,h*.72,.65,6);
        cyl(white,x,h*.86,0,1.87,h*.28,.12,6);
      }
      break;
    case 'penguin':
      ball(navy,0,.51,0,.74,1.03,.77);ball(white,0,.48,.24,.56,.71,.42);
      ball(navy,0,.99,0,.64,.58,.63);box(sun,0,.97,.32,.18,.13,.26);
      for(const s of [-1,1]) {
        ball(white,s*.13,1.08,.26,.096,.103,.089);
        box(sun,s*.15,.06,.14,.22,.12,.39);
      }
      break;
    case 'mesaRock':
      for(let j=0;j<5;j++) cyl([0xad5033,0xe47638,0xffac61,0xb14f30,0xeb9952][j],0,.99+j*1.94,0,4.64-j*.36,1.95,.92,7);
      break;
    case 'engine':
      box(navy,0,.75,0,2.35,.64,5.9);
      cyl(0x196363,0,1.73,.53,1,4,1,12,Math.PI/2);
      box(red,0,2,-1.89,2.36,2.72,1.98);
      box(navy,0,3.51,-1.89,2.73,.31,2.18);
      box(sun,0,2.49,-1.87,2.4,1.08,1.33);
      cyl(navy,0,3.13,1.54,.32,1.38,1.44);
      for(const x of [-1.17,1.17]) for(const z of [-1.84,0,1.84]) wheel(x,.56,z,.57);
      break;
    case 'reactor':
      for(let i=0;i<6;i++) {
        const a=i*TAU/6;
        cyl(navy,4*Math.sin(a),2.48,4*Math.cos(a),1,4.96,.77,6);
        cyl(0x26ebfb,4*Math.sin(a),5.03,4*Math.cos(a),.82,.45,1,6);
      }
      cyl(0xe64aff,0,4.68,0,2.35,9.36,.12,6);
      for(const y of [1,3,6.3]) cyl(navy,0,y,0,3,.48,1,12);
      break;
    case 'tractor':
      box(0x358640,0,.93,.22,1.64,1.32,3.8);box(navy,0,1.02,2.13,1.34,.88,.072);
      box(glass,0,2.17,-.6,1.56,1.53,1.57);box(0x64bb32,0,3,-.6,1.99,.25,1.96);
      for(const x of [-1,1]) {wheel(x,.94,-1.11,.94);wheel(x,.54,1.32,.54)}
      break;
    case 'donut':
      for(let i=0;i<18;i++) {
        const a=TAU*i/18,x=3*Math.cos(a),y=3.97+3*Math.sin(a);
        ball(0xdf883e,x,y,0,2.6,2.6,2.42);
        ball(pink,x,y,.45,2.47,2.37,2.25);
        box([sun,white,mint][i%3],x,y,1.54,.5,.16,.15,0,0,a*3);
      }
      break;
    case 'galleon':
      bevel(wood,0,1.14,0,4.29,2.45,11.45);box(0xf9b25d,0,2.38,0,4.14,.24,11.17);
      for(const s of [-1,1]) {
        cyl(wood,0,5.49,s*2.54,.156,8.47);
        for(let i=0;i<2;i++) {
          box(i?red:white,0,4.51+i*2.82,s*2.54,5.28-i*1.57,2.56,.29);
          box(navy,0,5.8+i*2.82,s*2.54,5.66-i*1.58,.13,.22);
        }
        box(navy,1,9.41,s*2.54,2.18,1.15,.17);
        for(let k=-2;k<=2;k++) cyl(navy,s*2.15,1.46,k*1.81,.36,.51,1,8,0,0,1.57);
      }
      break;
    case 'banner':
      cyl(wood,0,1.26,0,.071,2.52);box(accent,.35,1.97,0,.74,1.1,.18);
      box(sun,.34,2,.1,.32,.32,.06,0,0,Math.PI/4);break;
    case 'beacon':
      cyl(navy,0,.23,0,2.05,.46);
      for(let i=0;i<5;i++) {
        const r=1.64-i*.15;
        cyl(i%2?red:white,0,1.1+i*1.3,0,r,1.31,1-.15/r);
      }
      box(wood,0,1,1.53,.84,1.7,.23);
      cyl(navy,0,7,0,1.52,.32);
      cyl(sun,0,7.85,0,.86,1.4);
      for(let i=0;i<6;i++) cyl(navy,Math.sin(i*TAU/6),7.85,Math.cos(i*TAU/6),.072,1.5);
      cyl(red,0,9,0,1.47,1,.08);
      ball(sun,0,9.6,0,.4,.4,.4);
      break;
    case 'rocket':
      cyl(white,0,2.8,0,1.08,3.6);
      cyl(red,0,5.55,0,1.08,1.9,.035);
      cyl(navy,0,.72,0,.84,.75,.72);
      cyl(navy,0,3.54,1,.57,.2,1,16,Math.PI/2);
      cyl(mint,0,3.54,1.12,.43,.1,1,16,Math.PI/2);
      for(const s of [-1,1]) {
        bevel(red,1.22*s,1.31,0,.61,2.6,.6,0,0,s*.4);
        box(navy,1.72*s,.14,0,.84,.28,.84);
      }
      break;
    case 'hive':
      for(let i=0;i<5;i++) cyl(i%2?0xf19420:sun,0,.21+i*.34,0,1-i*i*.033,.42,.94);
      ball(wood,0,.51,.93,.48,.64,.1);
      break;
    case 'wafer':
      bevel(0xb85a29,0,.25,0,2,.5,1.22);
      bevel(white,0,.58,0,1.95,.2,1.18);
      bevel(0xffbf62,0,.83,0,2,.36,1.22);
      for(let i=-2;i<=2;i++) box(0xdb8336,i*.34,1.01,0,.07,.022,1.12);
      for(const z of [-.25,.25]) box(0xdb8336,0,1.01,z,1.89,.024,.07);
      break;
    case 'pagoda':
      for(let i=0;i<3;i++) {
        const d=3.59-i*.54;
        box(i===0?red:white,0,.83+i*1.75,0,d,1.7,d);
        cyl(navy,0,1.94+i*1.75,0,d*1.01,1.07,.48,4,0,Math.PI/4);
        box(wood,0,1+i*1.75,d/2,.89,1.18,.14);
      }
      cyl(sun,0,6.28,0,.18,1.21,.2);
      break;
    case 'wall':
      box(0xb0acc0,0,1.36,0,4.1,2.72,1.18);
      for(let i=-1;i<=1;i++) box(0xe1d9d7,i*1.39,3.06,0,.81,.68,1.19);
      break;
    case 'palace': case 'keep': {
      const r=kind==='keep'?2.4:3.68;
      cyl(0xd9d0c2,0,r,0,r,2*r,1,8);
      cyl(0xffeac5,0,r*2,0,r*1.08,.64,1,8);
      cyl(0x6761b5,0,r*2.63,0,r*1.11,r*1.24,.027,8);
      box(navy,0,1.17,r*.96,1.33,2.34,.36);
      box(red,.64,r*3.25,0,1.32,.79,.13);
      break;
    }
    case 'house': case 'saloon': case 'barn': case 'shack': {
      const cabin=kind==='shack', w=cabin?3.5:4.56, d=cabin?2.8:3.96;
      box(kind==='barn'?red:kind==='house'?0xffe5bc:0xcb814c,0,1.41,0,w,2.82,d);
      windows(w,d,1.59,1,3,glass);
      box(wood,0,.95,d/2,1.16,1.93,.14);
      if(kind==='saloon') {
        box(wood,0,3.11,1.98,4.71,1.18,.22);
        box(0xffb65e,0,2.61,2.37,5.13,.21,1.33);
      } else roof(w+.46,2.7,d+.51,isSnow?white:kind==='house'?accent:navy);
      box(wood,-w*.29,3.57,-.72,.54,1.22,.56);
      break;
    }
    case 'shop': {
      const paint=[0xfb7756,0x22c7b1,0xffb830,0xf6588c][v];
      box(0xffe8b9,0,1.84,0,4.82,3.68,4.65);
      windows(4.83,4.67,2.89,1,3,glass);
      box(0x1a607c,0,1,2.35,4.15,2,.1);
      for(let i=-4;i<=4;i++) {
        box(i%2===0?paint:white,i*.545,2.12,2.61,.55,.15,1.11,.36);
        box(i%2===0?paint:white,i*.545,1.82,3.11,.55,.25,.1);
      }
      box(paint,0,3.79,0,5.02,.34,4.84);box(0xfff4cf,0,3.95,0,4.61,.09,4.45);
      box(0xafbace,.99,4.12,-.66,1.34,.36,.86);
      break;
    }
    case 'tower': case 'block': case 'lab': case 'spire': {
      const sci=theme==='neon', tall=kind==='tower'||kind==='spire';
      const floors=(tall?7:3)+v, h=floors*1.17+.74, w=5.27, d=5.02;
      const color=sci?0x252055:[0xffcc8a,0x80dace,0x8bb5eb,0xff9581][v];
      const tint=sci?[0x00ffff,0xff3aff,0x825bff,0xff795c][v]:0x2c7393;
      box(color,0,h/2,0,w,h,d);
      windows(w,d,1.08,floors,4,tint,sci);
      for(const y of [.28,h,h+.36]) box(sci?tint:white,0,y,0,w+.31,.23,d+.31);
      box(sci?navy:0xb3c8cd,0,h+.41,0,w-.43,.14,d-.42);
      box(sci?tint:white,.67,h+.83,-.4,1.83,.74,1.72);
      for(const z of [-.85,-.57,-.29,-.01]) box(navy,.67,h+1.22,z,1.41,.05,.12);
      if(tall) {cyl(navy,-1.4,h+1.64,1,.063,2.63);ball(red,-1.4,h+2.96,1,.32,.32,.32)}
      break;
    }
    default: throw Error('Unknown model '+kind);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}
