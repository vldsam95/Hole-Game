'use strict';
const upAxis = new T.Vector3(0,1,0);
const objectMatrix = new T.Object3D();
const tiltAxis = new T.Vector3(), rotation = new T.Quaternion();
function radialTexture(stops) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  const fill=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [pos,color] of stops) fill.addColorStop(pos,color);
  ctx.fillStyle=fill;ctx.fillRect(0,0,128,128);
  const texture=new T.CanvasTexture(tile);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
const shadowTexture=radialTexture([[0,'#261632be'],[.55,'#20103776'],[1,'#13123700']]);
const abyssTexture=radialTexture([[0,'#05021b'],[.54,'#08042a'],[.79,'#180e52'],[.93,'#342183'],[1,'#873aff']]);
function makeRift(index) {
  const group=new T.Group();
  const [,rim,base,glow]=skins[index];
  function piece(geometry,color,y,texture=null) {
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,map:texture,side:T.DoubleSide}));
    m.position.y=y;m.rotation.x=-Math.PI/2;
    group.add(m);
    return m;
  }
  const face=piece(new T.CircleGeometry(1.017,96),0xffffff,.031,abyssTexture);
  const well=new T.CylinderGeometry(1,1,32,80,1,true);
  const walls=new T.Mesh(well,new T.MeshBasicMaterial({color:0x080518,side:T.BackSide}));
  walls.position.y=-16;group.add(walls);
  const floor=piece(new T.CircleGeometry(1,80),0x04020c,-31.95);
  piece(new T.RingGeometry(.996,1.131,96),0x162045,.032);
  piece(new T.TorusGeometry(1.066,.058,10,96),base,.044);
  piece(new T.TorusGeometry(1.039,.037,10,96),rim,.067);
  piece(new T.RingGeometry(.994,1.005,96),0xffffff,.042);
  const arcs=[];
  for(let j=0;j<9;j++) {
    const r=.73+(j%3)*.093;
    const arc=piece(new T.RingGeometry(r,r+.011+(j%3)*.005,36,1,2.094*j+Math.floor(j/3)*.61,.56+j%3*.3),j%2?base:glow,.053);
    arcs.push(arc);
  }
  const eyes=[];
  for(const dir of [-1,1]) {
    const eye=piece(new T.CircleGeometry(1,32),0xffffff,.062);
    eye.position.x=.165*dir;eye.position.z=-.045;
    eye.scale.set(.092,.208,1);
    eyes.push(eye);
  }
  const shield=piece(new T.RingGeometry(1.16,1.19,96),0xffffff,.055);
  const boost=piece(new T.TorusGeometry(1.127,.037,6,80),0xffca22,.127);
  const dashes=[];
  for(let i=0;i<12;i++) {
    const dash=piece(new T.RingGeometry(1.17,1.214,12,1,i*TAU/12,.24),rim,.066);
    dashes.push(dash);
  }
  function update(p,t,lobby,az) {
    group.visible=!p.dead;
    if(p.dead) return;
    const size=p.r*(lobby?1+.012*Math.sin(t*4):1);
    floor.visible=walls.visible=!lobby;
    face.visible=lobby;
    group.scale.set(size,1,size);group.position.set(p.x,0,p.z);
    group.rotation.y=az;
    const blink=Math.sin(t*2.41-1.89)>.997?.12:1;
    for(const eye of eyes) {
      eye.visible=lobby;
      eye.scale.y=blink*.208;
      eye.position.z=-.04+Math.sin(t*2.1)*.04+clamp(p.vz*.012,-.13,.13);
      eye.position.x=Math.sign(eye.position.x)*.165+clamp(p.vx*.008,-.07,.07);
    }
    for(let i=0;i<arcs.length;i++) {
      arcs[i].visible=lobby;
      arcs[i].rotation.z=t*(.8+i%3*.42);
    }
    for(const dash of dashes) { dash.visible=lobby||p.fever>0;dash.rotation.z=-t*.69 }
    shield.visible=p.shield>0 && (p.shield>1 || Math.sin(t*22)>0);
    boost.visible=p.fever>0;
  }
  return {group,update};
}
function disposeTree(root) {
  root.traverse(item=>{
    if(item.geometry) item.geometry.dispose();
    if(item.material) item.material.dispose();
    if(item.isInstancedMesh) item.dispose();
  });
}
class View {
  constructor(canvas) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,280);
    this.menuCamera=this.camera;
    this.followCamera=new T.PerspectiveCamera(37,1,.06,270);
    this.scene=new T.Scene();
    this.scene.add(new T.HemisphereLight(0xfffbff,0xf2dfff,1.86));
    this.sun=new T.DirectionalLight(0xfff5e1,2.07);
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(innerWidth<650?1024:2048,innerWidth<650?1024:2048);
    this.sun.shadow.bias=-.00032;this.sun.shadow.normalBias=.027;
    this.sun.shadow.camera.far=180;
    this.scene.add(this.sun,this.sun.target);
    this.ground=new T.Mesh(new T.PlaneGeometry(128,128),new T.MeshLambertMaterial());
    this.ground.rotation.x=-Math.PI/2;
    this.ground.receiveShadow=true;
    this.scene.add(this.ground);
    this.ocean=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshBasicMaterial());
    this.ocean.rotation.x=-Math.PI/2;this.ocean.position.y=-.05;this.scene.add(this.ocean);
    this.holes=skins.map(()=>new T.Vector3());
    // Both surfaces must open or submerged meshes would be hidden at ground level.
    for(const plane of [this.ground,this.ocean]) {
      plane.material.onBeforeCompile=shader=>{
        shader.uniforms.openings={value:this.holes};
        shader.fragmentShader=`uniform vec3 openings[${skins.length}];
          varying vec2 floorPos;\n`+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          for(int i=0;i<${skins.length};i++) {
            vec3 hole=openings[i];
            vec2 diff=floorPos-hole.xy;
            if(dot(diff,diff)<hole.z*hole.z) discard;
          }`);
        shader.vertexShader='varying vec2 floorPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          floorPos=vec2(position.x,-position.y);`);
      };
    }
    const stormMaterial=new T.ShaderMaterial({
      uniforms:{radius:{value:71}},transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 ground;
        void main() {
          ground=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 ground;
        uniform float radius;
        void main() {
          float d=length(ground)-radius;
          if(d<0.) discard;
          vec4 fog=vec4(.61,.08,.93,.52);
          vec4 edge=vec4(1.,.73,1.,.97);
          gl_FragColor=mix(edge,fog,smoothstep(.12,.36,d));
        }`
    });
    this.storm=new T.Mesh(new T.PlaneGeometry(127,127),stormMaterial);
    this.storm.rotation.x=-Math.PI/2;this.storm.position.y=.022;
    this.scene.add(this.storm);
    this.rifts=skins.map((skin,i)=>{
      const model=makeRift(i);
      this.scene.add(model.group);
      return model;
    });
    this.width=0;this.height=0;
    this.resize();
  }
  resize() {
    this.width=innerWidth;this.height=innerHeight;
    const previous=this.ratio;
    this.ratio=this.width/this.height;
    if(previous && this.span) this.span*=Math.max(1,.76/this.ratio)/Math.max(1,.76/previous);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.economy?1:1.65,Math.sqrt((this.economy?850000:2900000)/this.width/this.height)));
    this.renderer.setSize(this.width,this.height,false);
  }
  load(world,lobby=false,preview=false) {
    if(this.models) {this.scene.remove(this.models);disposeTree(this.models)}
    if(this.ground.material.map) this.ground.material.map.dispose();
    this.world=world;
    this.ground.material.map=terrain(world,preview?1024:3072);
    this.ground.material.needsUpdate=true;
    this.ocean.material.color.set(world.map.water);
    this.models=new T.Group();
    this.scene.add(this.models);
    this.batches=new Map();
    this.lobby=lobby;
    const id=world.map.id;
    this.focus=id==='port'?{x:20,z:0}:id==='fort'?{x:0,z:21}:id==='pirate'?{x:6,z:9}:id==='ice'?{x:12,z:18}:{x:0,z:0};
    this.items=world.objects.slice();
    if(lobby) {
      this.items=this.items.filter(o=>distance(o,this.focus)>4.9);
      const extras = ['taxi','cone','star','star','crate'];
      if(id!=='port') extras[0]=({bloom:'cherry',mesa:'cart',pirate:'boat',neon:'car',farm:'sheep',fort:'chest',ice:'snowman',candy:'candyTree'})[id];
      this.showcase=extras.map((kind,i)=>({kind,variant:0,x:0,y:0,z:0,scale:[1.34,1.63,1.17,.76,.93][i],r:world.model(kind,0).radius,angle:0,spin:0,phase:0}));
      this.items.push(...this.showcase);
    }
    const material=new T.MeshLambertMaterial({vertexColors:true,transparent:true});
    // Fade tall foreground obstructions without changing their dimensions.
    this.cutaway=new T.Vector3(0,0,0);
    material.onBeforeCompile=shader=>{
      shader.uniforms.player={value:this.cutaway};
      shader.vertexShader=`attribute float solid; attribute float gait; varying vec3 occluder;\n`+shader.vertexShader.replace('#include <project_vertex>', `
        if(gait!=0.) {
          float leg=clamp((.35-position.y)*3.,0.,1.);
          float arm=step(.25,abs(position.x))*step(.36,position.y)*step(position.y,.78);
          transformed.z+=sign(position.x)*gait*(leg-.58*arm);
        }
        #include <project_vertex>
        vec3 wp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        vec3 sight=wp-cameraPosition;
        occluder=vec3(cameraPosition.xz+sight.xz*cameraPosition.y/max(.01,-sight.y),solid);`);
      shader.fragmentShader='uniform vec3 player; varying vec3 occluder;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
        if(occluder.z>.5) {
          float d=distance(occluder.xy,player.xy);
          diffuseColor.a*=mix(.18,1.,smoothstep(player.z,player.z*1.48,d));
        }
        #include <opaque_fragment>`);
    };
    for(const o of this.items) {
      const key=o.kind+'-'+o.variant;
      if(!this.batches.has(key)) this.batches.set(key,{items:[],kind:o.kind,v:o.variant});
      this.batches.get(key).items.push(o);
    }
    for(const b of this.batches.values()) {
      const {geometry}=world.model(b.kind,b.v);
      b.h=geometry.boundingBox.max.y;
      geometry.setAttribute('solid',new T.InstancedBufferAttribute(new Float32Array(b.items.length),1));
      geometry.setAttribute('gait',new T.InstancedBufferAttribute(new Float32Array(b.items.length),1));
      b.mesh=new T.InstancedMesh(geometry,material,b.items.length);
      b.mesh.castShadow=b.mesh.receiveShadow=true;
      b.mesh.frustumCulled=false;
      this.models.add(b.mesh);
    }
    const blob=new T.PlaneGeometry(1,1);blob.rotateX(-Math.PI/2);
    this.shadows=new T.InstancedMesh(blob,new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity:.54,depthWrite:false}),this.items.length);
    this.shadows.frustumCulled=false;
    this.models.add(this.shadows);
    this.eyeX=world.spawns[0].x;this.eyeZ=world.spawns[0].z;this.span=this.spanFor(baseRadius);
  }
  spanFor(r) {
    // Keep the early zoom, then ease toward a fixed view as the hole outgrows the city.
    const framed=r<=4?r:4+2.35*(1-Math.exp((4-r)/2.35));
    return (5.55+7.22*framed)*Math.max(1,.76/this.ratio);
  }
  aim(x,z,span,az,pitch,playing=false) {
    this.az=az;
    const cam=playing?this.followCamera:this.menuCamera;
    this.camera=cam;
    const half=span*.5;
    let radius=100;
    if(playing) {
      cam.aspect=this.ratio;
      radius=half/Math.tan(cam.fov*Math.PI/360);
    } else {
      cam.left=-half*this.ratio;cam.right=-cam.left;cam.top=half;cam.bottom=-half;
    }
    cam.position.set(x+Math.sin(az)*radius*Math.cos(pitch),radius*Math.sin(pitch),z+Math.cos(az)*radius*Math.cos(pitch));
    cam.lookAt(x,0,z);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    this.sun.position.set(x-26,47,z+19);
    this.sun.target.position.set(x,0,z);
    const s=this.sun.shadow.camera, box=clamp(half*Math.max(this.ratio,1)+6,21,60);
    Object.assign(s,{left:-box,right:box,top:box,bottom:-box});s.updateProjectionMatrix();
    this.cx=x;this.cz=z;this.pitch=pitch;this.range=span;
  }
  project(x,y,z) {
    point.set(x,y,z).project(this.camera);
    return {x:(point.x+1)*this.width*.5,y:(1-point.y)*this.height*.5};
  }
  show(t,skin) {
    const {x,z}=this.focus,az=-.53+Math.sin(t*.19)*.045;
    const span=26.7*Math.max(1,.68/this.ratio);
    const radius=Math.min(3.58,span*this.ratio*.198);
    const center=.47;
    const shift=(.5-center)*span/Math.sin(.83);
    this.aim(x+Math.sin(az)*shift,z+Math.cos(az)*shift,span,az,.83);
    this.storm.visible=false;
    const dummy={x,z,r:radius,skin,vx:0,vz:0};
    this.updateRifts([dummy],t);
    const offsets=[[-2.89,-1.36,.88],[2.93,.62,1.05],[2.9,-2.15,1.26],[-3.61,1.75,.84],[.42,-3.58,.64]];
    this.showcase.forEach((o,i)=>{
      const [left,depth,h]=offsets[i],a=az+Math.sin(t*.8+i)*.12;
      o.x=x+left*Math.cos(a)+depth*Math.sin(a);
      o.z=z-left*Math.sin(a)+depth*Math.cos(a);
      o.y=h+Math.sin(t*2.5+i)*.22;
      o.angle=a+(i===0?1.14:i===1?-.95:Math.sin(t*1.7+i)*.45);
      o.tilt=i===0?.66+Math.sin(t*2)*.1:i===1?-.78:.32;
      o.axis=i===0?.32:1.26;
    });
    this.draw(t);
  }
  updateRifts(players,t) {
    for(const model of this.rifts) model.group.visible=false;
    for(const hole of this.holes) hole.z=0;
    for(const p of players) {
      if(!this.lobby&&!p.dead) this.holes[p.skin].set(p.x,p.z,p.r);
      this.rifts[p.skin].update(p,t,this.lobby,this.az);
    }
  }
  play(game,dt) {
    const p=game.hero, blend=1-Math.exp(-dt*15);
    this.eyeX+=(p.x+p.vx*.055-this.eyeX)*blend;
    this.eyeZ+=(p.z+p.vz*.055-this.eyeZ)*blend;
    this.span+=(this.spanFor(p.r)-this.span)*(1-Math.exp(-dt*4.4));
    const pitch=.925+clamp((this.span-9.45)*.0043,0,.24);
    this.aim(this.eyeX,this.eyeZ,this.span,0,pitch,true);
    this.storm.visible=game.mode===1;
    if(this.storm.visible) this.storm.material.uniforms.radius.value=game.limit;
    this.updateRifts(game.actors,game.time);
    this.draw(game.time,p);
  }
  draw(t,hero) {
    const tmp=objectMatrix, shadows=this.shadows;
    shadows.count=0;
    if(hero&&!hero.dead) this.cutaway.set(hero.x,hero.z,hero.r*1.17);
    else this.cutaway.set(0,0,0);
    const sa=Math.sin(this.az),ca=Math.cos(this.az),halfW=this.range*this.ratio*.5,halfD=this.range*.5/Math.sin(this.pitch);
    const pad=hero?1.42:1;
    for(const b of this.batches.values()) {
      const mesh=b.mesh;mesh.count=0;
      for(const o of b.items) {
        if(o.eaten) continue;
        const dx=o.x-this.cx,dz=o.z-this.cz;
        if(Math.abs(dx*ca-dz*sa)>halfW*pad+o.r+1 || Math.abs(dx*sa+dz*ca)>halfD*pad+b.h+2) continue;
        const star=o.kind==='star';
        const walking=o.drive?.walk && !o.support;
        const bob=walking ? .041*Math.abs(Math.sin(t*7+o.phase)) : 0;
        const y=o.y+(star && !o.owner ? .14*Math.sin(t*3+o.phase) : bob);
        const appear=o.arrival?Math.min(1,(t-o.arrival)*3+.01):1;
        const scale=o.scale*appear;
        const angle=o.angle+o.spin+(star?Math.sin(t*2+o.phase)*.77:0);
        tmp.position.set(o.x,y,o.z);
        tmp.quaternion.setFromAxisAngle(upAxis,angle);
        if(o.tilt) {
          tiltAxis.set(Math.sin(o.axis),0,-Math.cos(o.axis));
          tmp.quaternion.premultiply(rotation.setFromAxisAngle(tiltAxis,o.tilt));
        }
        tmp.scale.setScalar(scale);tmp.updateMatrix();
        const blocksView=hero && !hero.dead && !o.owner && !o.support && b.h*scale>1.15 && o.z>=hero.z-o.r;
        mesh.geometry.attributes.solid.setX(mesh.count,blocksView?1:0);
        if(b.kind==='person') mesh.geometry.attributes.gait.setX(mesh.count,walking ? .17*Math.sin(t*7+o.phase) : 0);
        mesh.setMatrixAt(mesh.count++,tmp.matrix);
        if(!o.owner) {
          tmp.position.set(o.x,.014,o.z);
          tmp.quaternion.identity();
          const d=Math.max(.68,o.r*3.1);
          tmp.scale.set(d,1,d);tmp.updateMatrix();shadows.setMatrixAt(shadows.count++,tmp.matrix);
        }
      }
      mesh.instanceMatrix.needsUpdate=true;
      mesh.geometry.attributes.solid.needsUpdate=true;
      if(b.kind==='person') mesh.geometry.attributes.gait.needsUpdate=true;
    }
    shadows.instanceMatrix.needsUpdate=true;
    this.renderer.render(this.scene,this.camera);
  }
}
