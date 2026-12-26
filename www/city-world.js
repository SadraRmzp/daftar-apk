import * as THREE from 'three';

const cinematicTextureCache=new Map();
const cinematicTextureQueue=[];
let cinematicTextureActive=0,cinematicTextureLoader=null;
function pumpCinematicTextures(){
  if(!cinematicTextureLoader)cinematicTextureLoader=new THREE.TextureLoader();
  while(cinematicTextureActive<2&&cinematicTextureQueue.length){
    const task=cinematicTextureQueue.shift();cinematicTextureActive++;
    cinematicTextureLoader.load(task.url,loaded=>{
      const source=loaded.image;
      const limit=task.mobile?768:1024;
      if(source&&source.width>limit){
        const canvas=document.createElement('canvas');canvas.width=canvas.height=limit;
        const context=canvas.getContext('2d',{alpha:false});
        context.drawImage(source,0,0,limit,limit);loaded.image=canvas;
      }
      loaded.colorSpace=task.kind==='albedo'?THREE.SRGBColorSpace:THREE.NoColorSpace;
      loaded.wrapS=loaded.wrapT=THREE.RepeatWrapping;loaded.repeat.set(3,3);
      loaded.anisotropy=Math.min(8,task.renderer.capabilities.getMaxAnisotropy());
      loaded.generateMipmaps=true;loaded.minFilter=THREE.LinearMipmapLinearFilter;loaded.magFilter=THREE.LinearFilter;
      task.entry.texture=loaded;task.entry.status='ready';
      for(const [material,slots] of task.entry.users){
        for(const slot of slots)material[slot]=loaded;
        if(material.normalScale&&slots.has('normalMap'))material.normalScale.set(.58,.58);
        material.needsUpdate=true;
      }
      cinematicTextureActive--;pumpCinematicTextures();
    },undefined,error=>{
      task.entry.status='failed';
      console.warn('PBR texture fallback:',task.name,task.kind,error);
      cinematicTextureActive--;pumpCinematicTextures();
    });
  }
}
export function applyCinematicPbr(material,renderer,name){
  if(!material||!renderer||typeof window==='undefined'||typeof Image==='undefined')return material;
  const mobile=typeof innerWidth!=='undefined'&&innerWidth<700;
  for(const [slot,kind] of [['map','albedo'],['normalMap','normal'],['roughnessMap','roughness']]){
    const key=name+':'+kind;
    let entry=cinematicTextureCache.get(key);
    if(!entry){
      entry={texture:null,status:'queued',users:new Map()};
      cinematicTextureCache.set(key,entry);
      cinematicTextureQueue.push({
        name,kind,entry,renderer,mobile,
        url:new URL('./assets/pbr/'+name+'_'+kind+'.jpg',import.meta.url).href
      });
    }
    let slots=entry.users.get(material);
    if(!slots){slots=new Set();entry.users.set(material,slots)}
    slots.add(slot);
    if(entry.texture){
      material[slot]=entry.texture;
      if(slot==='normalMap'&&material.normalScale)material.normalScale.set(.58,.58);
      material.needsUpdate=true;
    }
  }
  pumpCinematicTextures();
  return material;
}

let sharedFaceResources=null;
const sharedFaceMaterials=new Map();

function getFaceResources(){
  if(sharedFaceResources)return sharedFaceResources;
  const skinCanvas=document.createElement('canvas');skinCanvas.width=skinCanvas.height=512;
  const skinCtx=skinCanvas.getContext('2d');
  const skinGrad=skinCtx.createLinearGradient(0,0,512,512);
  skinGrad.addColorStop(0,'#e1c0a7');skinGrad.addColorStop(.52,'#c99c80');skinGrad.addColorStop(1,'#e8c6ae');
  skinCtx.fillStyle=skinGrad;skinCtx.fillRect(0,0,512,512);
  let seed=0x5a17c9e3;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<5200;i++){
    const x=rand()*512,y=rand()*512,r=.35+rand()*1.25;
    skinCtx.fillStyle=rand()>.52?'rgba(255,235,216,.10)':'rgba(91,52,39,.055)';
    skinCtx.beginPath();skinCtx.arc(x,y,r,0,Math.PI*2);skinCtx.fill();
  }
  for(let i=0;i<160;i++){
    const x=rand()*512,y=rand()*512;
    skinCtx.fillStyle='rgba(137,73,55,.045)';skinCtx.beginPath();skinCtx.arc(x,y,.8+rand()*1.2,0,Math.PI*2);skinCtx.fill();
  }
  const skinMap=new THREE.CanvasTexture(skinCanvas);skinMap.colorSpace=THREE.SRGBColorSpace;
  skinMap.wrapS=skinMap.wrapT=THREE.RepeatWrapping;skinMap.anisotropy=4;

  const bumpCanvas=document.createElement('canvas');bumpCanvas.width=bumpCanvas.height=256;
  const bumpCtx=bumpCanvas.getContext('2d');bumpCtx.fillStyle='#808080';bumpCtx.fillRect(0,0,256,256);
  for(let i=0;i<3200;i++){
    const x=rand()*256,y=rand()*256,v=rand()>.5?'rgba(255,255,255,.16)':'rgba(0,0,0,.14)';
    bumpCtx.fillStyle=v;bumpCtx.beginPath();bumpCtx.arc(x,y,.35+rand()*.9,0,Math.PI*2);bumpCtx.fill();
  }
  const bumpMap=new THREE.CanvasTexture(bumpCanvas);bumpMap.wrapS=bumpMap.wrapT=THREE.RepeatWrapping;

  const geo={
    head:new THREE.SphereGeometry(.32,48,32),
    jaw:new THREE.SphereGeometry(.225,32,24),
    cheek:new THREE.SphereGeometry(.125,28,20),
    ear:new THREE.SphereGeometry(.09,24,18),
    earInner:new THREE.SphereGeometry(.052,20,14),
    eyeSocket:new THREE.SphereGeometry(.071,24,18),
    eyeWhite:new THREE.SphereGeometry(.056,28,20),
    iris:new THREE.SphereGeometry(.033,24,18),
    pupil:new THREE.SphereGeometry(.018,20,16),
    glint:new THREE.SphereGeometry(.0085,16,12),
    brow:new THREE.CapsuleGeometry(.014,.11,4,10),
    lid:new THREE.TorusGeometry(.061,.007,7,28,Math.PI),
    noseBridge:new THREE.CapsuleGeometry(.031,.12,5,12),
    noseTip:new THREE.SphereGeometry(.052,24,18),
    nostril:new THREE.SphereGeometry(.014,16,10),
    mouth:new THREE.SphereGeometry(.052,24,16),
    lip:new THREE.CapsuleGeometry(.012,.06,4,10),
    hairCap:new THREE.SphereGeometry(.333,40,28,0,Math.PI*2,0,Math.PI*.61),
    curl:new THREE.SphereGeometry(1,14,10),
    beard:new THREE.LatheGeometry([
      new THREE.Vector2(.025,-.43),new THREE.Vector2(.09,-.4),new THREE.Vector2(.15,-.31),
      new THREE.Vector2(.19,-.19),new THREE.Vector2(.18,-.08),new THREE.Vector2(.13,.01),
      new THREE.Vector2(.06,.055)
    ],28),
    moustache:new THREE.SphereGeometry(.06,20,14)
  };
  sharedFaceResources={skinMap,bumpMap,geo};
  return sharedFaceResources;
}

function faceMaterial(kind,color=0xffffff){
  const key=kind+':'+Number(color).toString(16);
  if(sharedFaceMaterials.has(key))return sharedFaceMaterials.get(key);
  const a=getFaceResources();
  let material;
  if(kind==='skin'){
    material=new THREE.MeshPhysicalMaterial({
      color,map:a.skinMap,bumpMap:a.bumpMap,bumpScale:.012,
      roughness:.76,metalness:0,clearcoat:.065,clearcoatRoughness:.72
    });
  }else if(kind==='skinLight'){
    material=new THREE.MeshPhysicalMaterial({
      color,map:a.skinMap,bumpMap:a.bumpMap,bumpScale:.008,
      roughness:.72,clearcoat:.08,clearcoatRoughness:.7
    });
  }else if(kind==='skinShade'){
    material=new THREE.MeshStandardMaterial({color,roughness:.88});
  }else if(kind==='hair'){
    material=new THREE.MeshStandardMaterial({color,roughness:.9});
  }else if(kind==='eye'){
    material=new THREE.MeshPhysicalMaterial({color,roughness:.18,clearcoat:.8,clearcoatRoughness:.12});
  }else{
    material=new THREE.MeshStandardMaterial({color,roughness:kind==='lip' ? .52 : .7});
  }
  sharedFaceMaterials.set(key,material);
  return material;
}

/** Shared, animated high-detail face rig. Front is +Z unless front:-1 is supplied. */
export function createExpressiveFace(parent,options={}){
  const a=getFaceResources(),q=options.quality||'high',low=q==='low',mid=q==='medium';
  const skin=faceMaterial('skin',options.skinTone??0x9b694c);
  const skinLight=faceMaterial('skinLight',options.skinLight??0xc28b6b);
  const skinShade=faceMaterial('skinShade',options.skinShade??0x754b3a);
  if(options.renderer){applyCinematicPbr(skin,options.renderer,'skin');applyCinematicPbr(skinLight,options.renderer,'skin');}
  const hair=faceMaterial('hair',options.hairTone??0x30231c);
  const hairHi=faceMaterial('hair',options.hairHighlight??0x5b3b2b);
  const ivory=faceMaterial('eye',0xf3e7d2),iris=faceMaterial('iris',options.irisTone??0x684329);
  const pupil=faceMaterial('pupil',0x1b1411),glint=faceMaterial('glint',0xffffff);
  const lip=faceMaterial('lip',options.lipTone??0x8f4e49),mouthDark=faceMaterial('mouth',0x351b1b);
  const group=new THREE.Group();group.name='High-detail expressive face';
  if(options.front===-1)group.rotation.y=Math.PI;
  if(parent)parent.add(group);
  let featureCount=0;
  const add=(geometry,material,x,y,z,sx=1,sy=1,sz=1,p=group)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=!low;mesh.receiveShadow=!low;p.add(mesh);featureCount++;return mesh;
  };
  const head=add(a.geo.head,skin,0,0,0,.91,1.13,.86);
  add(a.geo.jaw,skinLight,0,-.17,.075,.92,.58,.72);
  for(const side of[-1,1])add(a.geo.cheek,skinLight,side*.18,-.035,.205,1.08,.76,.53);
  if(!low&&!mid)for(const side of[-1,1]){
    add(a.geo.ear,skin,side*.278,.005,0,.48,.92,.55);
    add(a.geo.earInner,skinShade,side*.303,.004,.034,.42,.8,.35);
  }

  const eyes=[],eyeIrises=[],eyePupils=[],eyeGlints=[],brows=[];
  for(const side of[-1,1]){
    const eye=new THREE.Group();eye.position.set(side*.112,.058,.245);group.add(eye);
    add(a.geo.eyeSocket,skinShade,0,0,-.006,1,.83,.43,eye);
    add(a.geo.eyeWhite,ivory,0,0,.012,1,.78,.48,eye);
    const ir=add(a.geo.iris,iris,0,-.002,.039,1,.98,.48,eye);eyeIrises.push(ir);
    const pu=add(a.geo.pupil,pupil,0,-.002,.057,1,.98,.5,eye);eyePupils.push(pu);
    const hi=add(a.geo.glint,glint,-.011,.012,.071,1,1,.65,eye);eyeGlints.push(hi);
    if(!low){const lid=add(a.geo.lid,skin,0,.001,.031,1,1,1,eye);lid.rotation.z=Math.PI;}
    eyes.push(eye);
    if(!low){
      const brow=add(a.geo.brow,hair,side*.115,.158,.236,1,1,1,group);brow.rotation.z=-side*.16;
      brows.push({mesh:brow,base:-side*.16});
    }
  }

  const bridge=add(a.geo.noseBridge,skin,0,-.018,.255,.95,1,.95);bridge.rotation.x=-.06;
  add(a.geo.noseTip,skinLight,0,-.105,.304,.9,.68,.8);
  if(!low&&!mid)for(const side of[-1,1])add(a.geo.nostril,skinShade,side*.034,-.132,.318,.9,.48,.45);
  const mouth=add(a.geo.mouth,mouthDark,0,-.19,.254,1.0,.2,.26);
  if(!low&&!mid){
    const upper=add(a.geo.lip,lip,0,-.177,.277,1,.72,.6);upper.rotation.z=Math.PI/2;
    const lower=add(a.geo.lip,lip,0,-.207,.276,1,.72,.6);lower.rotation.z=Math.PI/2;
  }

  add(a.geo.hairCap,hair,0,.055,-.012,1,.98,.98);
  const curlCount=q==='hero'?26:low?8:mid?10:16;
  const curls=new THREE.InstancedMesh(a.geo.curl,hairHi,curlCount);
  const dummy=new THREE.Object3D();
  for(let i=0;i<curlCount;i++){
    const ang=(i/curlCount)*Math.PI*2;
    const radius=.245+(i%3)*.018;
    dummy.position.set(Math.cos(ang)*radius,.17+Math.sin(ang*2)*.07,Math.sin(ang)*.205);
    dummy.scale.setScalar(.047+(i%4)*.006);dummy.rotation.set(Math.sin(ang)*.3,ang,Math.cos(ang)*.22);
    dummy.updateMatrix();curls.setMatrixAt(i,dummy.matrix);
  }
  curls.instanceMatrix.needsUpdate=true;group.add(curls);featureCount++;

  let beard=null,moustaches=[];
  const beardStyle=options.beard||'none';
  if(beardStyle==='full'||beardStyle==='short'){
    beard=add(a.geo.beard,hair,0,-.275,.165,beardStyle==='short' ? .88 : 1,beardStyle==='short' ? .72 : 1,.7);
    for(const side of[-1,1]){
      const must=add(a.geo.moustache,hair,side*.052,-.145,.292,.9,.48,.45);moustaches.push(must);
    }
  }else if(beardStyle==='moustache'){
    for(const side of[-1,1]){
      const must=add(a.geo.moustache,hair,side*.052,-.145,.292,1.05,.5,.48);moustaches.push(must);
    }
  }
  const seed=Number(options.seed||0)*.71;
  function update(time=0,speech=0){
    const blink=Math.pow(Math.max(0,Math.sin(time*1.37+seed+1.1)),24);
    const open=1-.965*blink;
    for(const eye of eyes)eye.scale.y=open;
    for(let i=0;i<brows.length;i++){
      const b=brows[i];b.mesh.rotation.z=b.base+Math.sin(time*.8+seed+i*.6)*.026;
    }
    mouth.scale.y=speech>0 ? .2+Math.abs(Math.sin(time*17+seed))*1.15 : .18+.025*Math.sin(time*1.1+seed);
    group.rotation.z=Math.sin(time*.47+seed)*.008;
  }
  return{group,head,eyes,eyeIrises,eyePupils,eyeGlints,brows,mouth,beard,moustaches,curls,update,featureCount,quality:q};
}

/**
 * A self-contained, deterministic living-city layer.
 * Uses instancing for distant architecture/vegetation and animated low-poly citizens.
 * It deliberately supplements, rather than replaces, the story-driven city scene.
 */
export function createLivingWorld(scene, renderer) {
  const rand = (seed) => {
    let x = seed >>> 0;
    return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
  };
  const r = rand(20261226);
  const mat = (color, roughness = .86, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  // Procedural Achaemenid limestone: subtle ashlar courses, warm mineral variation and fine pores.
  const masonryTexture = (() => {
    const canvas = document.createElement('canvas'); canvas.width=canvas.height=512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle='#c7a47c'; ctx.fillRect(0,0,512,512);
    for(let row=0;row<8;row++) {
      const offset=row%2?64:0, y=row*64;
      for(let x=-128;x<640;x+=128) {
        const shade=188+Math.floor(r()*27);
        ctx.fillStyle=`rgb(${shade},${Math.floor(shade*.83)},${Math.floor(shade*.64)})`;
        ctx.fillRect(x+offset+1,y+1,126,62);
        ctx.fillStyle='rgba(255,235,199,.22)'; ctx.fillRect(x+offset+2,y+2,124,2);
        ctx.fillStyle='rgba(73,48,31,.16)'; ctx.fillRect(x+offset+2,y+61,124,2);
        for(let n=0;n<34;n++) {
          const px=x+offset+r()*126, py=y+r()*62;
          ctx.fillStyle=r()<.5?'rgba(91,62,39,.10)':'rgba(255,241,213,.13)';
          ctx.fillRect(px,py,1+r()*2,1);
        }
      }
    }
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    return texture;
  })();
  const sandstone = mat(0xffffff,.9,{map:masonryTexture});
  const pale = mat(0xe4c49a,.82,{map:masonryTexture.clone()});
  const shadow = mat(0x704b3a);
  const turquoise = mat(0x176c72, .46), lapis = mat(0x244a78, .48);
  const copper = mat(0xb97843, .38, { metalness: .48 });
  const gold = mat(0xe3b85e, .3, { metalness: .58 });
  const wood = mat(0x60402d), leaf = mat(0x315b3b), leaf2 = mat(0x54794a);
  const waterMat = mat(0x286d83, .19, { metalness: .25, transparent: true, opacity: .9 });
  for(const [material,asset] of [[sandstone,'sandstone'],[pale,'limestone'],[shadow,'plaster'],[turquoise,'ceramic'],[lapis,'ceramic'],[copper,'copper'],[gold,'bronze'],[wood,'oak']])
    applyCinematicPbr(material,renderer,asset);
  const isMobile = typeof innerWidth !== 'undefined' && innerWidth < 700;
  const root = new THREE.Group(); root.name = 'Living Iranian city';
  // Collision registry is declared before any bazaar stall is registered.
  const crowdObstacles=[];
  const addCrowdObstacle=(x,z,hx,hz)=>crowdObstacles.push([x-hx,x+hx,z-hz,z+hz]);
  const isCrowdBlocked=(px,pz)=>px< -43||px>43||pz< -47||pz>37||
    crowdObstacles.some(b=>px+.62>b[0]&&px-.62<b[1]&&pz+.62>b[2]&&pz-.62<b[3]);
  const crowdPathBlocked=(x0,z0,x1,z1)=>{
    const distance=Math.hypot(x1-x0,z1-z0),steps=Math.max(1,Math.ceil(distance/.3));
    for(let k=1;k<=steps;k++){const f=k/steps;if(isCrowdBlocked(x0+(x1-x0)*f,z0+(z1-z0)*f))return true}
    return false;
  };
  addCrowdObstacle(0,-4,23.5,17.5);
  addCrowdObstacle(17,23,2.6,2.6);
  addCrowdObstacle(-37,28,7.5,9);
  addCrowdObstacle(-19,35,4.5,4.5);
  addCrowdObstacle(-9,25,2.5,2.5);addCrowdObstacle(9,25,2.5,2.5);
  for(const [x,z] of [[34,20],[41,25],[33,31],[42,34]])addCrowdObstacle(x,z,2.7,2.5);
  const make = (g, m, p, x=0, y=0, z=0) => {
    const o = new THREE.Mesh(g,m); o.position.set(x,y,z); o.castShadow=!isMobile; o.receiveShadow=!isMobile; p.add(o); return o;
  };
  const box = (p,w,h,d,m,x,y,z) => make(new THREE.BoxGeometry(w,h,d),m,p,x,y,z);
  const cylinder = (p,rt,rb,h,m,x,y,z,n=12) => make(new THREE.CylinderGeometry(rt,rb,h,n),m,p,x,y,z);
  // Monumental Achaemenid Apadana: broad terrace, ceremonial stair and double-bull capitals.
  const citadel = new THREE.Group(); citadel.name='Achaemenid Apadana palace'; citadel.position.set(108,0,58); root.add(citadel);
  box(citadel,46,2.2,36,sandstone,0,1.1,0);
  box(citadel,43,.7,33,pale,0,2.55,0);
  // Deep, layered terrace courses and a continuous carved-looking frieze.
  box(citadel,44,.32,1.0,gold,0,1.9,-17.2);
  box(citadel,44,.32,1.0,gold,0,1.9,17.2);
  box(citadel,1.0,.32,34,gold,-22.2,1.9,0);
  box(citadel,1.0,.32,34,gold,22.2,1.9,0);
  const columnPositions=[];
  for(const z of [-11,0,11]) for(let x=-15;x<=15;x+=7.5) {
    columnPositions.push([x,z]);
    cylinder(citadel,.72,.92,10,pale,x,7.5,z,16);
    cylinder(citadel,1.12,1.12,.55,gold,x,12.7,z,16);
    cylinder(citadel,1.02,1.02,.22,pale,x,12.98,z,16);
    box(citadel,2.2,.65,2.2,pale,x,13.25,z);
  }
  // Triple architrave lines align with all three column rows.
  // Fine vertical fluting is instanced as one draw call instead of dozens of separate meshes.
  const fluteGeo=new THREE.CylinderGeometry(.035,.035,8.5,5);
  const fluteMesh=new THREE.InstancedMesh(fluteGeo,mat(0x9d7958,.95),columnPositions.length*8);
  const fluteDummy=new THREE.Object3D(); let fluteIndex=0;
  for(const [x,z] of columnPositions) for(let k=0;k<8;k++) {
    const a=k*Math.PI/4;
    fluteDummy.position.set(x+Math.cos(a)*.79,7.5,z+Math.sin(a)*.79);
    fluteDummy.updateMatrix(); fluteMesh.setMatrixAt(fluteIndex++,fluteDummy.matrix);
  }
  fluteMesh.instanceMatrix.needsUpdate=true; citadel.add(fluteMesh);
  for(const z of [-11,0,11]) {
    box(citadel,36,1.2,2.4,pale,0,14.1,z);
    box(citadel,37,.22,2.7,gold,0,14.82,z);
  }
  // Flat roof terrace, edged by a stepped stone cornice (no dome or later-period silhouette).
  box(citadel,41,.75,31,sandstone,0,15.28,0);
  box(citadel,42,.22,32,pale,0,15.78,0);
  box(citadel,43,.18,33,gold,0,15.98,0);
  // Instanced paired bull-head motifs keep the repeated Achaemenid capitals inexpensive.
  const bullHeadGeo=new THREE.SphereGeometry(1,10,8);
  const bullHeadMesh=new THREE.InstancedMesh(bullHeadGeo,pale,columnPositions.length*2);
  const hornGeo=new THREE.ConeGeometry(.22,.85,7);
  const hornMesh=new THREE.InstancedMesh(hornGeo,gold,columnPositions.length*4);
  const bullMuzzleGeo=new THREE.SphereGeometry(1,8,6);
  const muzzleMesh=new THREE.InstancedMesh(bullMuzzleGeo,sandstone,columnPositions.length*2);
  const bullDummy=new THREE.Object3D();
  let headIndex=0,hornIndex=0,muzzleIndex=0;
  for(const [x,z] of columnPositions) for(const direction of [-1,1]) {
    bullDummy.position.set(x,14.55,z+direction*.78);
    bullDummy.rotation.set(0,direction===1?0:Math.PI,0);
    bullDummy.scale.set(.52,.42,.68); bullDummy.updateMatrix(); bullHeadMesh.setMatrixAt(headIndex++,bullDummy.matrix);
    bullDummy.position.set(x,14.48,z+direction*1.22);
    bullDummy.scale.set(.28,.23,.32); bullDummy.updateMatrix(); muzzleMesh.setMatrixAt(muzzleIndex++,bullDummy.matrix);
    for(const side of [-1,1]) {
      bullDummy.position.set(x+side*.36,14.92,z+direction*.72);
      bullDummy.rotation.set(0,0,side*.34);
      bullDummy.scale.set(1,1,1); bullDummy.updateMatrix(); hornMesh.setMatrixAt(hornIndex++,bullDummy.matrix);
    }
  }
  bullHeadMesh.instanceMatrix.needsUpdate=true; hornMesh.instanceMatrix.needsUpdate=true; muzzleMesh.instanceMatrix.needsUpdate=true;
  citadel.add(bullHeadMesh,hornMesh,muzzleMesh);
  // Monumental ceremonial stair with broad cheek walls and repeated shallow treads.
  for(let i=0;i<10;i++) box(citadel,23-i*.55,.34,5.6,pale,0,3.0+i*.34,19-i*1.25);
  for(const x of [-12.2,12.2]) {
    box(citadel,.8,1.1,13,sandstone,x,4.0,13.2);
    for(let i=0;i<5;i++) box(citadel,.95,.18,1.0,gold,x,3.25+i*.34,17-i*.95);
  }
  // Paired monumental Achaemenid bull guardians at the foot of the Apadana stair.
  // Shared instanced parts keep the sculpture detail to a small, predictable draw-call count.
  const guardianParts = (geo, material, transforms) => {
    const mesh=new THREE.InstancedMesh(geo,material,transforms.length);
    const dummy=new THREE.Object3D();
    transforms.forEach((t,i)=>{
      dummy.position.set(t[0],t[1],t[2]);
      dummy.rotation.set(t[3]||0,t[4]||0,t[5]||0);
      dummy.scale.set(t[6]||1,t[7]||1,t[8]||1);
      dummy.updateMatrix(); mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true; citadel.add(mesh);
  };
  const guardians=[-1,1];
  guardianParts(new THREE.BoxGeometry(3.9,.85,4.2),sandstone,guardians.map(s=>[s*14, .58, 20.6]));
  guardianParts(new THREE.SphereGeometry(1,10,8),pale,guardians.map(s=>[s*14,2.0,20.55,0,0,0,1.18,.92,1.55]));
  guardianParts(new THREE.SphereGeometry(.62,10,8),pale,guardians.map(s=>[s*14,3.0,21.55,0,0,0,.78,.9,.72]));
  guardianParts(new THREE.SphereGeometry(.38,8,6),gold,guardians.map(s=>[s*14,2.83,22.08,0,0,0,.9,.65,.55]));
  guardianParts(new THREE.ConeGeometry(.22,.9,7),gold,guardians.flatMap(s=>[-1,1].map(side=>[s*14+side*.43,3.48,21.45,0,0,side*.38,1,1,1])));
  guardianParts(new THREE.BoxGeometry(1.0,1.65,.24),pale,guardians.flatMap(s=>[-1,1].map(side=>[s*14+side*1.08,2.25,19.95,0,0,side*.2,1.2,1,1.35])));
  guardianParts(new THREE.BoxGeometry(.24,.16,1.1),gold,guardians.flatMap(s=>[-1,1].flatMap(side=>[0,1,2].map(k=>[s*14+side*(1.55+k*.16),2.35+k*.13,19.65-k*.38,0,0,side*.12,1,1,1]))));
  guardianParts(new THREE.BoxGeometry(.48,1.05,.52),pale,guardians.flatMap(s=>[-1,1].flatMap(side=>[-1,1].map(front=>[s*14+side*.66,.98,20.1+front*1.15,0,0,0,1,1,1]))));
  // Gold collars visually join the guardian heads to their bodies.
  guardianParts(new THREE.TorusGeometry(.57,.09,6,12),gold,guardians.map(s=>[s*14,2.88,21.08,Math.PI/2,0,0,1,1,1]));
  for(const x of [-7,7]) {
    cylinder(citadel,.9,1.2,8,pale,x,7,-15,16);
    cylinder(citadel,1.4,1.4,.65,gold,x,11.3,-15,16);
  }
  // Winged-disk inspired relief and low-relief processional frieze panels.
  const emblem=make(new THREE.CircleGeometry(2.0,24),gold,citadel,0,10.8,-18.3);
  emblem.rotation.x=-Math.PI/2;
  for(const side of [-1,1]) {
    const wing=make(new THREE.BoxGeometry(4.4,.16,.75),pale,citadel,side*3.1,10.8,-18.1);
    wing.rotation.y=side*.12;
  }
  for(let i=0;i<9;i++) {
    const px=-17+i*4.25;
    box(citadel,2.2,.72,.12,gold,px,4.5,-18.15);
    box(citadel,1.55,.38,.16,pale,px,4.5,-18.25);
  }
  // Repeated rosette medallions add readable Achaemenid bas-relief without extra draw calls.
  const petalGeo=new THREE.SphereGeometry(1,8,6), petalMesh=new THREE.InstancedMesh(petalGeo,gold,72);
  const rosetteCore=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),pale,9);
  const reliefDummy=new THREE.Object3D(); let petalIndex=0;
  for(let i=0;i<9;i++) {
    const px=-17+i*4.25;
    reliefDummy.position.set(px,4.5,-18.39); reliefDummy.scale.set(.19,.19,.07);
    reliefDummy.updateMatrix(); rosetteCore.setMatrixAt(i,reliefDummy.matrix);
    for(let k=0;k<8;k++) {
      const a=k*Math.PI/4;
      reliefDummy.position.set(px+Math.cos(a)*.34,4.5+Math.sin(a)*.25,-18.39);
      reliefDummy.rotation.z=a; reliefDummy.scale.set(.22,.105,.065);
      reliefDummy.updateMatrix(); petalMesh.setMatrixAt(petalIndex++,reliefDummy.matrix);
    }
  }
  rosetteCore.instanceMatrix.needsUpdate=true; petalMesh.instanceMatrix.needsUpdate=true;
  citadel.add(rosetteCore,petalMesh);
  const citizens = [], lanterns = [], clouds = [];
  const quality = isMobile
    ? Math.min(.42, Math.max(.32, (renderer.capabilities.maxTextureSize >= 4096 ? .42 : .36) * (innerWidth < 430 ? .9 : 1)))
    : Math.min(1, renderer.capabilities.maxTextureSize >= 4096 ? 1 : .65);
  // Stepped stone roof inspired by ancient Iranian fire-temple and palace rooflines;
  // deliberately avoids later Islamic dome silhouettes.
  const dome = (p,x,z,rad,height,m) => {
    // Historical helper name retained for compatibility; geometry is now a square stepped roof.
    const g=new THREE.Group(); g.position.set(x,0,z); p.add(g);
    for(let i=0;i<3;i++) {
      const size=rad*2*(1-i*.23), hh=Math.max(.22,height*.2);
      box(g,size,hh,size,m,0,height*.22+i*hh,0);
      box(g,size*1.05,.1,size*1.05,gold,0,height*.22+i*hh+hh/2+.05,0);
    }
    return g;
  };
  const archedOpening = (w,h) => {
    const shape=new THREE.Shape();
    shape.moveTo(-w/2,0); shape.lineTo(-w/2,h*.55);
    shape.quadraticCurveTo(0,h*1.28,w/2,h*.55); shape.lineTo(w/2,0); shape.closePath();
    return shape;
  };
  const archedRingGeometry = (w,h,depth) => {
    const shape=archedOpening(w,h), hole=new THREE.Path();
    hole.moveTo(-w*.365,0); hole.lineTo(w*.365,0); hole.lineTo(w*.365,h*.50);
    hole.quadraticCurveTo(0,h*1.12,-w*.365,h*.50); hole.closePath();
    shape.holes.push(hole);
    const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12});
    geo.translate(0,0,-depth/2); geo.computeVertexNormals(); return geo;
  };
  const arch = (p,x,y,z,w,h,depth,m) => {
    // Masonry voussoir arch: a continuous extruded stone ring with a true open centre.
    box(p,w*.13,h*.64,depth,shadow,x-w*.435,y+h*.32,z);
    box(p,w*.13,h*.64,depth,shadow,x+w*.435,y+h*.32,z);
    const ring=make(archedRingGeometry(w*.82,h*.62,depth*.8),m,p,x,y+h*.05,z);
    box(p,w*.58,.12,depth*.7,shadow,x,y+h*.06,z);
    return ring;
  };

  // Great Sasanian iwan: a monumental vaulted portal inspired by late antique Iranian palaces.
  // The arch is a real open masonry ring; the dark recessed opening creates strong architectural depth.
  const sasanian=new THREE.Group(); sasanian.name='Great Sasanian iwan'; sasanian.position.set(58,0,43); root.add(sasanian);
  addCrowdObstacle(58,43,18.5,18.5);
  box(sasanian,35,27,8,sandstone,0,13.5,0);
  box(sasanian,37,1.0,9,pale,0,1,0);
  box(sasanian,36,.42,9.2,gold,0,5.2,-.12);
  box(sasanian,36,.38,9.2,pale,0,16.8,-.12);
  box(sasanian,37,.55,9.5,gold,0,25.9,0);
  // Deep shadowed portal silhouette sits behind the projecting voussoir ring.
  const iwanOpening=make(new THREE.ShapeGeometry(archedOpening(21,20)),shadow,sasanian,0,1.35,-4.08);
  const iwanRing=make(archedRingGeometry(27,22,1.45),pale,sasanian,0,1.35,-4.55);
  // Layered voussoir bands and side buttresses make the facade read as massive stone construction.
  for(const side of [-1,1]) {
    box(sasanian,4.2,23,9,sandstone,side*15.3,13.5,-.1);
    box(sasanian,4.7,.7,9.5,gold,side*15.3,24.8,-.1);
    box(sasanian,.55,22.2,9.2,pale,side*12.7,13.2,-.18);
  }
  for(const y of [8.2,19.5,23.8]) {
    box(sasanian,34,.24,9.35,gold,0,y,-.18);
    box(sasanian,33,.12,9.4,pale,0,y+.28,-.18);
  }
  // Stone voussoir blocks trace the arch curve as a carved radial crown.
  const voussoirGeo=new THREE.BoxGeometry(1.25,.62,.34), voussoirMesh=new THREE.InstancedMesh(voussoirGeo,gold,17);
  const voussoirDummy=new THREE.Object3D();
  for(let i=0;i<17;i++) {
    const a=Math.PI-i*Math.PI/16;
    voussoirDummy.position.set(Math.cos(a)*13.35,1.35+Math.sin(a)*10.9,-5.34);
    voussoirDummy.rotation.z=-a+Math.PI/2;
    voussoirDummy.scale.set(1,1,1); voussoirDummy.updateMatrix(); voussoirMesh.setMatrixAt(i,voussoirDummy.matrix);
  }
  voussoirMesh.instanceMatrix.needsUpdate=true; sasanian.add(voussoirMesh);
  // Broad ceremonial stair, anchored to the ground and aligned with the portal.
  for(let i=0;i<9;i++) box(sasanian,24-i*.45,.32,1.25,pale,0,.18+i*.2,-5.8-i*1.05);
  // Parapet merlons and a stepped roofline reinforce the pre-Islamic palace silhouette.
  for(let i=-5;i<=5;i++) box(sasanian,1.35,1.15,1.15,pale,i*3.1,27.0,0);
  box(sasanian,38,.5,10,pale,0,28.0,0);
  box(sasanian,35,.45,8.5,gold,0,28.48,0);

  // Ancient Persian skyline: flat terraces, crenellations and stepped roof crowns.
  const skyline = new THREE.Group(); root.add(skyline);
  for (let i=0;i<34*quality;i++) {
    const a=(i/34)*Math.PI*2 + (r()-.5)*.12, radius=112+r()*34;
    const w=5+r()*7, d=5+r()*7, h=9+r()*23;
    const g=new THREE.Group(); g.position.set(Math.cos(a)*radius,0,Math.sin(a)*radius); g.rotation.y=-a; skyline.add(g);
    box(g,w,h,d,sandstone,0,h/2,0);
    box(g,w*1.08,.45,d*1.08,pale,0,h*.72,0);
    for(let side=-1;side<=1;side+=2) {
      for(let j=0;j<Math.max(1,Math.floor(h/5));j++) {
        const win=box(g,.62,1.25,.09,j%2?lapis:turquoise,side*w*.24,2.1+j*4,d/2+.055);
        win.material.emissive=new THREE.Color(0x0b2637); win.material.emissiveIntensity=.08;
      }
    }
    // Restrained pilasters and a continuous belt course give the masonry real depth.
    for(const side of [-1,1]) box(g,.38,h*.82,.42,pale,side*w*.39,h*.49,d/2+.03);
    box(g,w*1.015,.22,d*1.015,gold,0,h*.72,0);
    if(i%4===0) {
      box(g,w*.5,.35,d*.5,copper,0,h+.15,0);
      const crown=dome(g,0,0,w*.34,w*.43,turquoise); crown.position.y=h+.25;
      cylinder(g,.22,.38,3,gold,0,h+2.5,0,10);
      make(new THREE.ConeGeometry(.32,1,8),gold,g,0,h+4.4,0);
    } else {
      box(g,w*.82,.55,d*.82,pale,0,h+.25,0);
      for(let q=-1;q<=1;q++) box(g,.65,1.1,.65,gold,q*w*.25,h+.95,0);
    }
  }

  // Monumental Persian defensive walls, square bastions and royal gateways.
  for(let i=0;i<24;i++) {
    const a=i/24*Math.PI*2, radius=94, x=Math.cos(a)*radius, z=Math.sin(a)*radius;
    const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=-a; root.add(g);
    const length=(i%6===0)?12:8;
    box(g,length,7,2.8,sandstone,0,3.5,0);
    box(g,length+.7,.65,3.4,pale,0,7.15,0);
    for(let k=-length/2+.7;k<length/2;k+=1.55) {
      box(g,.75,1.1,3.2,pale,k,8,0);
    }
    if(i%6===0) {
      for(const side of [-1,1]) {
        box(g,5.2,11,5.2,pale,side*7,5.5,0);
        box(g,6,.65,6,pale,side*7,11.3,0);
        for(let q=-1;q<=1;q++) box(g,.8,1.0,1.0,pale,side*7+q*1.7,12.1,0);
        const towerCrown=dome(g,side*7,0,2.2,2.6,turquoise); towerCrown.position.y=11.7;
        make(new THREE.ConeGeometry(.48,2,8),gold,g,side*7,14,0);
      }
      arch(g,0,0,1.52,7,6,1.1,lapis);
    }
  }

  // A winding canal with stone banks, stepping bridges, animated ripples and reed beds.
  const riverCurve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-118,.16,-52),new THREE.Vector3(-76,.18,-42),
    new THREE.Vector3(-36,.16,-54),new THREE.Vector3(8,.17,-39),
    new THREE.Vector3(50,.16,-48),new THREE.Vector3(110,.16,-28)
  ]);
  const riverSamples=riverCurve.getPoints(240);
  const river=make(new THREE.TubeGeometry(riverCurve,100,3.8,12,false),waterMat,root);
  river.material.side=THREE.DoubleSide;
  const bankMat=mat(0xc9a477);
  for(let side of [-1,1]) {
    const pts=riverCurve.getPoints(90);
    for(let i=0;i<pts.length-1;i+=3) {
      const p=pts[i], tangent=riverCurve.getTangent(i/90), nx=-tangent.z*side, nz=tangent.x*side;
      box(root,4.2,.6,2.1,bankMat,p.x+nx*4.5,.12,p.z+nz*4.5).rotation.y=Math.atan2(tangent.x,tangent.z);
    }
  }
  for(const t of [.22,.52,.82]) {
    const p=riverCurve.getPoint(t), tangent=riverCurve.getTangent(t);
    const bridge=new THREE.Group(); bridge.position.copy(p); bridge.rotation.y=Math.atan2(tangent.x,tangent.z); root.add(bridge);
    box(bridge,13,.8,4,pale,0,.8,0);
    for(let x=-5;x<=5;x+=2) box(bridge,.45,1.4,.55,gold,x,1.55,0);
    for(const side of [-1,1]) cylinder(bridge,.65,.85,1.6,sandstone,side*4,.0,0,10);
  }
  const rippleGeo=new THREE.BufferGeometry(), rippleN=Math.floor(180*quality), ripplePos=new Float32Array(rippleN*3), ripplePhase=[];
  for(let i=0;i<rippleN;i++){const p=riverCurve.getPoint(r());ripplePos[i*3]=p.x+(r()-.5)*4;ripplePos[i*3+1]=.3+r()*.08;ripplePos[i*3+2]=p.z+(r()-.5)*4;ripplePhase.push(r()*Math.PI*2)}
  rippleGeo.setAttribute('position',new THREE.BufferAttribute(ripplePos,3));
  const ripples=new THREE.Points(rippleGeo,new THREE.PointsMaterial({color:0xb6e5dc,size:.22,transparent:true,opacity:.65})); root.add(ripples);

  // Dense gardens: instanced trunks and crowns keep draw calls low on phones.
  const treeCount=Math.floor(150*quality), trunkGeo=new THREE.CylinderGeometry(.18,.28,2.5,7), crownGeo=new THREE.IcosahedronGeometry(1.65,1);
  const trunks=new THREE.InstancedMesh(trunkGeo,wood,treeCount), crowns=new THREE.InstancedMesh(crownGeo,leaf,treeCount);
  const dummy=new THREE.Object3D();
  for(let i=0;i<treeCount;i++) {
    const a=r()*Math.PI*2, rad=50+r()*66, x=Math.cos(a)*rad, z=Math.sin(a)*rad;
    // Keep the central palace and market sight-lines open.
    if(Math.abs(x)<27 && z>-5 && z<48){i--;continue}
    const s=.7+r()*.65; dummy.position.set(x,1.25*s,z); dummy.scale.set(s,s,s); dummy.rotation.y=r()*6.28; dummy.updateMatrix(); trunks.setMatrixAt(i,dummy.matrix);
    dummy.position.y=3.1*s; dummy.scale.set(s*(.85+r()*.25),s*(.9+r()*.25),s); dummy.updateMatrix(); crowns.setMatrixAt(i,dummy.matrix);
  }
  trunks.instanceMatrix.needsUpdate=true; crowns.instanceMatrix.needsUpdate=true; root.add(trunks,crowns);

  // Three public bazaar quarters are distributed through the walled town, away from the palace.
  const shopCatalog=[
    {name:'نان سنگک',kind:'bread'},{name:'پارچه و دیبا',kind:'fabric'},{name:'زرگری',kind:'gold'},
    {name:'سفال و کوزه',kind:'pottery'},{name:'ادویه‌فروشی',kind:'spice'},{name:'میوه و خشکبار',kind:'fruit'},
    {name:'کتاب و کتیبه',kind:'books'},{name:'آهنگری',kind:'iron'},{name:'فرش ایرانی',kind:'carpet'},
    {name:'چرم و کفش',kind:'leather'},{name:'عطاری',kind:'herbs'},{name:'ظروف مسی',kind:'copper'},
    {name:'غله و حبوبات',kind:'grain'},{name:'ابریشم',kind:'silk'},{name:'نجاری',kind:'wood'},
    {name:'شیرینی‌پزی',kind:'sweets'},{name:'عطر و روغن',kind:'perfume'},{name:'ابزار کشاورزی',kind:'tools'}
  ];
  // All 18 shops are kept on the town's side terraces, with measured palace and river clearance.
  const bazaarCenters=[[-34,-23,0,.56],[34,-23,0,.56],[34,0,0,.56]];
  const bazaarFootprints=[];
  const riverClearance=(cx,cz,hx,hz)=>{
    let nearest=Infinity;
    for(const point of riverSamples){
      const dx=Math.max(Math.abs(point.x-cx)-hx,0),dz=Math.max(Math.abs(point.z-cz)-hz,0);
      nearest=Math.min(nearest,Math.hypot(dx,dz));
    }
    return nearest;
  };
  const rectOverlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
  const palaceRect={minX:-23.5,maxX:23.5,minZ:-21.5,maxZ:13.5};
  const vendorSpots=[];
  // Reusable, higher-detail merchandise geometry. Every stall shares geometry/materials
  // so richer inventories do not multiply GPU resources unnecessarily.
  const stockGeo={
    loaf:new THREE.SphereGeometry(.38,18,14),
    jar:new THREE.LatheGeometry([new THREE.Vector2(.08,0),new THREE.Vector2(.2,.04),new THREE.Vector2(.28,.18),new THREE.Vector2(.25,.42),new THREE.Vector2(.14,.55),new THREE.Vector2(.13,.68),new THREE.Vector2(.19,.7)],14),
    amphora:new THREE.LatheGeometry([new THREE.Vector2(.08,0),new THREE.Vector2(.22,.06),new THREE.Vector2(.42,.25),new THREE.Vector2(.48,.58),new THREE.Vector2(.34,.92),new THREE.Vector2(.18,1.08),new THREE.Vector2(.13,1.34),new THREE.Vector2(.2,1.4)],18),
    bowl:new THREE.LatheGeometry([new THREE.Vector2(.08,0),new THREE.Vector2(.34,.02),new THREE.Vector2(.48,.12),new THREE.Vector2(.52,.28),new THREE.Vector2(.45,.32),new THREE.Vector2(.39,.2)],18),
    roll:new THREE.CylinderGeometry(.19,.19,.82,16),
    fruit:new THREE.SphereGeometry(.25,14,12),
    coin:new THREE.CylinderGeometry(.2,.2,.045,20),
    book:new THREE.BoxGeometry(.48,.13,.36),
    ingot:new THREE.BoxGeometry(.42,.17,.25),
    carpet:new THREE.BoxGeometry(.72,.1,.48),
    box:new THREE.BoxGeometry(.42,.34,.34),
    ring:new THREE.TorusGeometry(.2,.045,8,20),
    bottle:new THREE.LatheGeometry([new THREE.Vector2(.08,0),new THREE.Vector2(.16,.04),new THREE.Vector2(.17,.28),new THREE.Vector2(.1,.38),new THREE.Vector2(.07,.55),new THREE.Vector2(.1,.58)],14),
    handle:new THREE.CylinderGeometry(.04,.055,.78,9),
    blade:new THREE.BoxGeometry(.12,.62,.08),
    plank:new THREE.BoxGeometry(.2,.12,1.1),
    shoe:new THREE.LatheGeometry([new THREE.Vector2(.06,0),new THREE.Vector2(.16,.03),new THREE.Vector2(.24,.12),new THREE.Vector2(.2,.2)],12),
    page:new THREE.BoxGeometry(.38,.018,.3)
  };
  const makeWovenTexture=(base,accent,pattern)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
    for(let i=0;i<256;i+=6){
      ctx.fillStyle=i%12===0?accent:'rgba(20,12,8,.12)';
      if(pattern==='stripe')ctx.fillRect(i,0,3,256);
      else {ctx.fillRect(0,i,256,2);ctx.fillRect(i,0,2,256)}
    }
    if(pattern==='carpet'){
      ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.strokeRect(12,12,232,232);
      ctx.lineWidth=2;ctx.strokeRect(20,20,216,216);
      for(let y=34;y<230;y+=24)for(let x=34;x<230;x+=24){
        ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+7,y);ctx.lineTo(x,y+7);ctx.lineTo(x-7,y);ctx.closePath();ctx.stroke();
      }
    }
    const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
  };
  const fabricTexture=makeWovenTexture('#315c78','#d9b66e','stripe');
  const silkTexture=makeWovenTexture('#536d91','#e5c27c','stripe');
  const carpetTexture=makeWovenTexture('#873844','#d8b16b','carpet');
  const stockMat={
    bread:mat(0xc58a45,.88),breadAccent:mat(0xd8a85f,.9),fabric:mat(0xffffff,.94,{map:fabricTexture}),gold:mat(0xdcb34e,.24,{metalness:.72}),
    pottery:mat(0x9b4931,.48),spice:mat(0xb65a28,.95),fruit:mat(0x8c3d31,.34),
    books:mat(0x67452e,.82),iron:mat(0x59636a,.38,{metalness:.62}),carpet:mat(0xffffff,.96,{map:carpetTexture}),
    leather:mat(0x68442d,.82),herbs:mat(0x4d7041,.95),copper:mat(0xb97843,.3,{metalness:.62}),
    grain:mat(0xc6a15b,.95),silk:mat(0xffffff,.42,{map:silkTexture}),wood:mat(0x805432,.88),
    sweets:mat(0xe4b65d,.45),perfume:mat(0x277b78,.2,{metalness:.12}),tools:mat(0x687078,.36,{metalness:.66})
  };
  const produceMats=[mat(0xb63b32,.36),mat(0xe1a52f,.4),mat(0x648b3e,.42),mat(0x7d4a9c,.38)];
  const trimMat=mat(0xd9b66e,.38,{metalness:.38}), pageMat=mat(0xe4d4ad,.96), darkWood=mat(0x3e2a20,.92);
  for(const [material,asset] of [
    [stockMat.fabric,'woven'],[stockMat.silk,'silk'],[stockMat.carpet,'carpet'],
    [stockMat.leather,'leather'],[stockMat.pottery,'terracotta'],[stockMat.gold,'bronze'],
    [stockMat.copper,'copper'],[stockMat.perfume,'ceramic'],[darkWood,'walnut'],[pageMat,'plaster']
  ])applyCinematicPbr(material,renderer,asset);
  function addShopStock(parent,x,z,kind){
    // Deep timber counter, inset display trays and carved corner supports.
    box(parent,4.55,.22,1.35,darkWood,x,.62,z+4.2);
    box(parent,4.45,.12,1.28,wood,x,.79,z+4.2);
    for(const sx of [-2.05,2.05])for(const sz of [-.42,.42])box(parent,.13,.72,.13,darkWood,x+sx,.35,z+4.2+sz);
    const put=(geo,material,px,py,pz,sx=1,sy=1,sz=1,rz=0)=>{
      const item=make(geo,material,parent,px,py,pz);item.scale.set(sx,sy,sz);item.rotation.z=rz;return item;
    };
    const tray=(px,pz,w=1.12,d=.72)=>{box(parent,w,.08,d,darkWood,px,.9,pz);box(parent,w-.12,.035,d-.12,wood,px,.955,pz)};
    const m=stockMat[kind], positions=[x-1.35,x,x+1.35], front=z+4.18;
    if(kind==='bread'){
      tray(x,front,3.95,.92);
      positions.forEach((px,i)=>{const loaf=put(stockGeo.loaf,m,px,1.13,front,.9,.58,1.25,i%2?.16:-.12);loaf.rotation.z=i===1?.1:-.08});
      for(let i=0;i<3;i++)put(stockGeo.loaf,stockMat.breadAccent,x-1+i*.95,1.08,front-.32,.45,.34,.55);
    }else if(kind==='fabric'||kind==='silk'){
      positions.forEach((px,i)=>{
        const roll=put(stockGeo.roll,m,px,1.12,front,.9,1,1,Math.PI/2);
        put(stockGeo.roll,trimMat,px,1.12,front+.43,.92,.16,.16,Math.PI/2);
        const drape=make(new THREE.PlaneGeometry(1.12,1.35,8,10),m,parent,px,2.05,z+3.0);
        const a=drape.geometry.attributes.position;
        for(let v=0;v<a.count;v++){const xx=a.getX(v),yy=a.getY(v);a.setZ(v,.08*Math.sin(xx*8)+.035*Math.cos(yy*9))}
        a.needsUpdate=true;drape.geometry.computeVertexNormals();drape.rotation.y=(i-1)*.08;
      });
      box(parent,3.9,.12,.18,wood,x,2.75,z+3.0);
    }else if(kind==='gold'){
      positions.forEach((px,i)=>{
        for(let k=0;k<3;k++)put(stockGeo.coin,m,px-.22,1.02+k*.055,front);
        put(stockGeo.ring,m,px+.25,1.08,front);
        put(stockGeo.ring,trimMat,px+.25,1.16,front,.72,.72,.72);
      });
      const necklace=make(new THREE.TorusGeometry(.48,.035,8,36),m,parent,x,1.28,front-.05);necklace.scale.set(1,.72,1);
    }else if(kind==='pottery'||kind==='copper'){
      positions.forEach((px,i)=>{
        const vessel=put(stockGeo.amphora,m,px,1.02,front,.72,.72,.72);
        put(stockGeo.bowl,kind==='copper'?trimMat:m,px+.45,1.0,front-.08,.72,.7,.72);
        if(kind==='copper')put(stockGeo.handle,trimMat,px-.35,1.12,front,.65,.55,.65);
      });
    }else if(kind==='perfume'){
      positions.forEach((px,i)=>{
        put(stockGeo.bottle,m,px,1.02,front,.9,.9,.9);
        put(stockGeo.handle,trimMat,px,1.62,front,.48,.18,.48);
        put(stockGeo.ring,trimMat,px,1.22,front,.7,.7,.7);
      });
    }else if(kind==='spice'||kind==='herbs'||kind==='grain'){
      positions.forEach((px,i)=>{
        tray(px,front,.98,.84);
        const bowl=put(stockGeo.bowl,kind==='herbs'?leaf:kind==='grain'?stockMat.grain:stockMat.spice,px,1.02,front);
        for(let k=0;k<5;k++)put(stockGeo.fruit,produceMats[(i+k)%produceMats.length],px-.28+(k%3)*.28,1.08+(k%2)*.06,front-.12+Math.floor(k/3)*.24,.42,.3,.42);
        put(stockGeo.jar,kind==='herbs'?stockMat.herbs:stockMat.spice,px,1.12,front+.42,.65,.65,.65);
      });
    }else if(kind==='fruit'||kind==='sweets'){
      tray(x,front,4.05,.95);
      for(let i=0;i<12;i++){
        const px=x-1.5+(i%4)*1.0,pz=front-.3+Math.floor(i/4)*.3;
        const fruit=put(stockGeo.fruit,kind==='sweets'?produceMats[(i+1)%4]:produceMats[i%4],px,1.08+(i%3)*.08,pz,.9,.82,.9);
      }
    }else if(kind==='books'){
      positions.forEach((px,i)=>{
        for(let k=0;k<3;k++){
          put(stockGeo.book,k%2?darkWood:stockMat.books,px,1.02+k*.14,front,1,1,1,(i-k)*.08);
          put(stockGeo.page,pageMat,px,1.09+k*.14,front);
        }
      });
      box(parent,3.9,.08,.08,trimMat,x,1.48,front+.35);
    }else if(kind==='iron'||kind==='tools'){
      positions.forEach((px,i)=>{
        put(stockGeo.ingot,m,px,1.02,front);
        put(stockGeo.handle,wood,px+.28,1.22,front,.8,.8,.8,.12);
        put(stockGeo.blade,m,px-.25,1.3,front,.8,1,.65,.2);
      });
    }else if(kind==='carpet'){
      positions.forEach((px,i)=>{
        const rug=put(stockGeo.carpet,m,px,1.0,front,.95,1,1.2,(i-1)*.08);
        for(let k=0;k<5;k++)box(parent,.035,.04,.16,trimMat,px-.32+k*.16,1.0,front+.28);
        put(stockGeo.roll,m,px,1.32,front-.18,.9,.9,.9,Math.PI/2);
      });
    }else if(kind==='leather'){
      positions.forEach((px,i)=>{
        put(stockGeo.shoe,m,px,1.02,front,.95,.8,1.3);
        put(stockGeo.box,m,px+.38,1.12,front+.18,.9,1.1,.8);
      });
    }else if(kind==='wood'){
      positions.forEach((px,i)=>{
        put(stockGeo.box,darkWood,px,1.08,front);
        put(stockGeo.plank,m,px+.32,1.12,front+.12,1,1,1,(i-1)*.1);
        put(stockGeo.handle,wood,px-.3,1.15,front,.9,.7,.7);
      });
    }
  }
  const awningColors=[0x9c3542,0x236b70,0xd19a42,0x314d83];
  function shopLabel(name) {
    const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#241a16'; ctx.fillRect(0,0,512,128);
    ctx.strokeStyle='#e7bd70'; ctx.lineWidth=8; ctx.strokeRect(5,5,502,118);
    ctx.direction='rtl'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font='bold 43px Vazirmatn,Tahoma,sans-serif'; ctx.fillStyle='#ffe5ad';
    ctx.shadowColor='#000'; ctx.shadowBlur=5; ctx.fillText(name,256,66,470);
    const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({map:texture});
  }
  for(let district=0;district<bazaarCenters.length;district++) {
    const [cx,cz,rotation,scale]=bazaarCenters[district], quarter=new THREE.Group();
    quarter.position.set(cx,0,cz); quarter.rotation.y=rotation; quarter.scale.setScalar(scale); root.add(quarter);
    for(let i=0;i<6;i++) {
      const x=(i%3-1)*12, z=(Math.floor(i/3)-.5)*17;
      const c=Math.cos(rotation),s=Math.sin(rotation),localZ=z+1.1;
      const wx=cx+(x*c+localZ*s)*scale,wz=cz+(-x*s+localZ*c)*scale;
      // Footprint covers the shop, awning, supports and merchandise counter, with a safety margin.
      const hx=(Math.abs(c)*3.45+Math.abs(s)*5.2)*scale+.3;
      const hz=(Math.abs(s)*3.45+Math.abs(c)*5.2)*scale+.3;
      const footprint={district,index:i,cx:wx,cz:wz,hx,hz,minRiverClearance:riverClearance(wx,wz,hx,hz)};
      bazaarFootprints.push(footprint);
      addCrowdObstacle(wx,wz,hx,hz);
      box(quarter,6.6,4.5,5.8,sandstone,x,2.25,z);
      box(quarter,7,.35,6.2,pale,x,4.6,z);
      const awning=make(new THREE.BoxGeometry(6.7,.18,4.6),mat(awningColors[(i+district)%4],.7),quarter,x,5.0,z+2.8);
      awning.rotation.x=-.12;
      for(const sx of [-2.7,2.7]) cylinder(quarter,.12,.16,4.8,wood,x+sx,2.4,z+3.8,8);
      arch(quarter,x,0,z+3.0,3.4,3.8,.22,lapis);
      const sign=box(quarter,3.45,.82,.22,gold,x,3.8,z+3.12);
      sign.material.emissive=new THREE.Color(0x50300a); sign.material.emissiveIntensity=.16;
      const label=make(new THREE.PlaneGeometry(3.18,.62),shopLabel(shopCatalog[district*6+i].name),quarter,x,3.8,z+3.245);
      addShopStock(quarter,x,z,shopCatalog[district*6+i].kind);
       vendorSpots.push({quarter,x,z,district,clothIndex:(district*6+i+2)%6,phase:r()*Math.PI*2,name:shopCatalog[district*6+i].name});
      if(!isMobile || i%3===0) {
        const lamp=new THREE.PointLight(0xffb45c,isMobile?.42:2.8,isMobile?8:12,2);
        lamp.position.set(x,4.1,z+1.8); quarter.add(lamp); lanterns.push(lamp);
      }
    }
  }


  // A Persian palace courtyard with columned arcades, central water basin and square corner towers.
  const inn=new THREE.Group(); inn.position.set(-35,0,12); root.add(inn);
  addCrowdObstacle(-35,12,18.5,15.5);
  box(inn,37,1.1,31,sandstone,0,.55,0);
  box(inn,34,8,2.2,pale,0,4,-14.5); box(inn,34,8,2.2,pale,0,4,14.5);
  box(inn,2.2,8,26,pale,-16,4,0); box(inn,2.2,8,26,pale,16,4,0);
  for(let i=0;i<7;i++) {
    const x=-14+i*4.65;
    arch(inn,x,1.1,-13.3,3.7,5.8,.5,lapis); arch(inn,x,1.1,13.3,3.7,5.8,.5,lapis);
  }
  for(const x of [-16,16]) for(const z of [-14.5,14.5]) {
    box(inn,4.2,10,4.2,sandstone,x,5,z);
    box(inn,4.8,.55,4.8,pale,x,10.25,z);
    const arcadeCrown=dome(inn,x,z,1.8,2.1,turquoise); arcadeCrown.position.y=10.5;
    make(new THREE.ConeGeometry(.3,1.5,8),gold,inn,x,11.7,z);
  }
  cylinder(inn,4.2,4.8,.7,pale,0,1.5,0,24);
  cylinder(inn,3.7,3.7,.12,waterMat,0,1.92,0,24);
  cylinder(inn,.42,.65,2.5,pale,0,3.1,0,12);
  const fountainCrown=dome(inn,0,0,1.5,.9,turquoise); fountainCrown.position.y=4.35;

  // A tiered crowd: a small foreground cast gets detailed faces and layered garments;
  // distant citizens keep a light shared-mesh silhouette to protect mobile frame time.
  const skin=mat(0x9b694c), hairMat=mat(0x30231c), faceDark=mat(0x211a16);
  const goldTrim=mat(0xc69b59,.48,{metalness:.28}), beltMat=mat(0x67452d,.78);
  const clothTexture=(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#b9aa91';ctx.fillRect(0,0,256,256);
    for(let y=0;y<256;y+=4)for(let x=0;x<256;x+=4){
      const v=((x*13+y*19)%9);
      ctx.fillStyle=v>4?'rgba(255,255,255,.13)':'rgba(25,20,16,.11)';
      ctx.fillRect(x,y,2,2);
    }
    // Fine woven crosshatch and a restrained ornamental border, shared by every robe.
    ctx.strokeStyle='rgba(70,43,29,.12)';ctx.lineWidth=1;
    for(let p=0;p<256;p+=8){ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,256);ctx.moveTo(0,p);ctx.lineTo(256,p);ctx.stroke()}
    ctx.strokeStyle='rgba(226,190,126,.38)';ctx.lineWidth=2;
    ctx.strokeRect(5,5,246,246);ctx.strokeRect(9,9,238,238);
    const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.5,1.2);
    t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;
  })();
  const clothColors=[0x8e3540,0x315d73,0x9a743b,0x42664d,0xddd0b0,0x69465f];
  const cloths=clothColors.map(color=>mat(color,.94,{map:clothTexture}));
  const robeGeo=(()=>{
    const seg=24,rows=12,pos=[],uv=[],idx=[];
    for(let j=0;j<rows;j++){const t=j/(rows-1),y=t*1.8,base=.19+.25*Math.pow(1-t,1.12);
      for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2;
        const pleat=Math.sin(a*8+.4)*.014*(.25+.75*(1-t))+Math.sin(a*3)*.007;
        const hemWave=Math.sin(a*10)*.02*Math.pow(1-t,5);
        const rr=base+pleat+hemWave;pos.push(Math.cos(a)*rr,y,Math.sin(a)*rr);uv.push(i/seg,t)}}
    for(let j=0;j<rows-1;j++)for(let i=0;i<seg;i++){const a=j*seg+i,b=j*seg+(i+1)%seg,c=(j+1)*seg+i,d=(j+1)*seg+(i+1)%seg;idx.push(a,c,b,b,c,d)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  })();
  const headGeo=new THREE.SphereGeometry(.34,14,12), neckGeo=new THREE.CylinderGeometry(.13,.15,.22,10);
  const eyeGeo=new THREE.SphereGeometry(.034,8,6), browGeo=new THREE.BoxGeometry(.09,.022,.028);
  const noseGeo=new THREE.ConeGeometry(.055,.15,8), earGeo=new THREE.SphereGeometry(.06,8,6);
  const hairGeo=new THREE.SphereGeometry(.35,12,10), beardGeo=new THREE.SphereGeometry(.19,10,8);
  const hatGeo=new THREE.CylinderGeometry(.28,.4,.18,10), sashGeo=new THREE.BoxGeometry(.14,1.28,.5);
  const beltGeo=new THREE.TorusGeometry(.31,.045,7,20), hemGeo=new THREE.TorusGeometry(.37,.018,5,24);
  const armGeo=new THREE.CapsuleGeometry(.13,.62,3,7), legGeo=new THREE.CapsuleGeometry(.16,.62,3,7);
  const handGeo=new THREE.SphereGeometry(.085,8,6), shoeGeo=new THREE.BoxGeometry(.25,.14,.38);
  const simpleBodyGeo=new THREE.CapsuleGeometry(.43,.85,4,8), simpleHeadGeo=new THREE.SphereGeometry(.34,10,8);
  const simpleHatGeo=new THREE.CylinderGeometry(.27,.4,.18,8);
  const simpleArmGeo=new THREE.CapsuleGeometry(.13,.62,3,6), simpleLegGeo=new THREE.CapsuleGeometry(.16,.62,3,6);
  // One attendant per shop: shared meshes keep the market lively without multiplying geometry.
  const vendors=[];
  for(const spot of vendorSpots) {
    const g=new THREE.Group();g.name='Shopkeeper · '+spot.name;
    const detailed=!isMobile&&spot.district===2;
    g.position.set(spot.x,0,spot.z+3.45);g.rotation.y=Math.PI;spot.quarter.add(g);
    const cloth=cloths[spot.clothIndex];
    make(robeGeo,cloth,g,0,0,0);
    make(hemGeo,goldTrim,g,0,.09,0).rotation.x=Math.PI/2;
    make(neckGeo,skin,g,0,1.91,0);
    make(beltGeo,beltMat,g,0,1.16,0).rotation.x=Math.PI/2;
    make(new THREE.BoxGeometry(.14,.14,.06),goldTrim,g,0,1.16,.31);
    const face=createExpressiveFace(g,{
      front:-1,quality:detailed||(isMobile&&spot.district===0)?'hero':'high',
      skinTone:[0x9b694c,0xb47b58,0x85563f,0xc18a68][(spot.district*6+spot.clothIndex)%4],
      hairTone:[0x211711,0x30231c,0x493326][spot.clothIndex%3],
      seed:spot.phase,beard:spot.district===1?'short':spot.clothIndex%3===0?'moustache':'none',renderer
    });
    face.group.position.set(0,2.16,0);
    const head=face.group;
    make(hatGeo,cloths[(spot.clothIndex+3)%cloths.length],g,0,2.52,0);
    const apron=make(sashGeo,goldTrim,g,.08,1.1,-.34);apron.scale.set(.7,.92,.16);apron.rotation.z=-.12;
    const shoulderDrape=make(new THREE.BoxGeometry(.86,.2,.52),cloth,g,0,1.55,-.03);shoulderDrape.rotation.z=.035;
    const arms=[];
    for(const side of[-1,1]) {
      const pivot=new THREE.Group();pivot.position.set(side*.48,1.43,0);g.add(pivot);
      make(simpleArmGeo,cloth,pivot,0,-.3,0);
      make(handGeo,skin,pivot,0,-.72,-.015);
      arms.push(pivot);
    }
    vendors.push({g,head,face,arms,phase:spot.phase,stallZ:spot.z,detailed});
  }
  // Mobile gets a fuller but still geometry-shared crowd; citizens now walk at human pace.
  const crowdCount=Math.floor((isMobile?56:44)*quality);
  const detailedCount=Math.min(isMobile?7:9,Math.ceil(crowdCount*.28));
  let crowdSpawnFailures=0;
  for(let i=0;i<crowdCount;i++) {
    const g=new THREE.Group();root.add(g);
    const route=i%4,baseRadius=32+route*1.3+(i%2)*.25,cloth=cloths[i%cloths.length];
    const initialAngle=r()*Math.PI*2;
    let angle=initialAngle,routeRadius=baseRadius,spawned=false;
    // Search neighboring lanes as well as angles so a citizen never starts inside a stall.
    for(const radialOffset of [0,-1.5,1.5,-3,3]) {
      const candidateRadius=baseRadius+radialOffset;
      for(let attempt=0;attempt<144;attempt++) {
        const candidateAngle=initialAngle+attempt*Math.PI/72;
        const px=Math.cos(candidateAngle)*candidateRadius,pz=Math.sin(candidateAngle)*candidateRadius;
        if(!isCrowdBlocked(px,pz)) {
          angle=candidateAngle;routeRadius=candidateRadius;spawned=true;break;
        }
      }
      if(spawned)break;
    }
    if(!spawned)crowdSpawnFailures++;
    g.visible=spawned;
    g.position.set(Math.cos(angle)*routeRadius,0,Math.sin(angle)*routeRadius);
    const arms=[],legs=[];
    let face=null,head=null;
    if(i<detailedCount){
      face=createExpressiveFace(g,{
        front:-1,quality:'high',
        skinTone:[0x9b694c,0xb47b58,0x85563f,0xc18a68][i%4],
        hairTone:[0x211711,0x30231c,0x493326,0x59402e][i%4],
        seed:i+2,beard:i%5===0?'full':i%3===0?'moustache':'none',renderer
      });
      face.group.position.set(0,2.13,0);head=face.group;
      make(robeGeo,cloth,g,0,0,0);
      make(hemGeo,goldTrim,g,0,.09,0).rotation.x=Math.PI/2;
      make(neckGeo,skin,g,0,1.94,0);
      make(beltGeo,beltMat,g,0,1.16,0).rotation.x=Math.PI/2;
      if(i%2===0){const sash=make(sashGeo,goldTrim,g,.12,1.12,.02);sash.rotation.z=-.42}
      if(i%4===1)make(hatGeo,i%2?goldTrim:cloths[(i+2)%cloths.length],g,0,2.47,0);
      for(const side of [-1,1]){
        const armPivot=new THREE.Group();armPivot.position.set(side*.52,1.48,0);g.add(armPivot);
        make(armGeo,cloth,armPivot,0,-.31,0);
        make(handGeo,skin,armPivot,0,-.78,-.01);
        arms.push(armPivot);
        const legPivot=new THREE.Group();legPivot.position.set(side*.2,.72,0);g.add(legPivot);
        make(legGeo,wood,legPivot,0,-.28,0);
        make(shoeGeo,beltMat,legPivot,0,-.64,-.035);
        legs.push(legPivot);
      }
    } else {
      make(simpleBodyGeo,cloth,g,0,1.15,0);
      head=make(simpleHeadGeo,skin,g,0,2.12,0);
      const lowEyes=new THREE.InstancedMesh(eyeGeo,faceDark,2),eyeDummy=new THREE.Object3D();
      for(let sideIndex=0;sideIndex<2;sideIndex++){
        eyeDummy.position.set(sideIndex===0?-.11:.11,2.16,-.295);
        eyeDummy.scale.set(.9,1,.45);eyeDummy.updateMatrix();lowEyes.setMatrixAt(sideIndex,eyeDummy.matrix);
      }
      lowEyes.instanceMatrix.needsUpdate=true;g.add(lowEyes);
      const lowNose=make(noseGeo,skin,g,0,2.1,-.28);lowNose.rotation.x=-Math.PI/2;
      make(simpleHatGeo,i%3===0?gold:cloths[(i+2)%cloths.length],g,0,2.43,0);
      for(const side of [-1,1]){
        const arm=make(simpleArmGeo,cloth,g,side*.52,1.32,0);arm.rotation.z=side*.25;arms.push(arm);
        const leg=make(simpleLegGeo,wood,g,side*.2,.48,0);legs.push(leg);
      }
    }
    citizens.push({g,arms,legs,phase:r()*6.28,angle,routeRadius,baseRadius,speed:.055+r()*.025,direction:route===0?1:-1,route,head,face,detailed:i<detailedCount,travelled:0,spawned});
  }

  // Rooftop standards, fire-altars and wind vanes enrich the ancient skyline silhouette.
  const standards=[];
  for(let i=0;i<18;i++) {
    const a=i/18*Math.PI*2, x=Math.cos(a)*68, z=Math.sin(a)*68, g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=-a;root.add(g);
    box(g,.22,7,.22,gold,0,3.5,0);
    const flag=make(new THREE.PlaneGeometry(3.2,1.9,12,8),mat([0x9e343d,0x1e6b70,0xd5a64a,0x314b78][i%4],.7,{side:THREE.DoubleSide}),g,1.55,5.5,0);
    standards.push({flag,phase:r()*6.28});
    const vane=make(new THREE.ConeGeometry(.25,1.5,8),copper,g,0,7.6,0); vane.rotation.z=Math.PI;
  }

  // Distant Zagros-inspired mountain silhouettes soften the horizon and frame the old city.
  const mountainMat=mat(0x625e55), snowMat=mat(0xb9b4a4);
  for(let i=0;i<30;i++) {
    const a=i/30*Math.PI*2, radius=166+(i%3)*7, h=22+(i%7)*7, w=15+(i%5)*5;
    const mountain=new THREE.Group(); mountain.position.set(Math.cos(a)*radius,0,Math.sin(a)*radius); mountain.rotation.y=-a; root.add(mountain);
    const peak=make(new THREE.ConeGeometry(w,h,7),mountainMat,mountain,0,h*.48,0);
    peak.rotation.y=(i%2)*.24;
    if(i%4===0) make(new THREE.ConeGeometry(w*.22,h*.2,7),snowMat,mountain,0,h*.88,0);
  }

  // Slow high-altitude cloud banks; low-poly layered meshes keep the cost predictable.
  const cloudMat=new THREE.MeshStandardMaterial({color:0xe6e1d6,roughness:1,transparent:true,opacity:.58,depthWrite:false});
  for(let i=0;i<7;i++) {
    const cloud=new THREE.Group(); cloud.position.set(-145+i*46,48+(i%3)*7,-95+(i%4)*52); root.add(cloud);
    for(let j=0;j<5;j++) {
      const puff=make(new THREE.IcosahedronGeometry(4.5+(j%3)*1.2,1),cloudMat,cloud,(j-2)*4,(j%2)*1.2,Math.sin(j)*2);
      puff.scale.y=.48;
    }
    clouds.push({group:cloud,baseX:cloud.position.x,phase:i*.9,speed:1.2+(i%3)*.25});
  }

  // Atmospheric motes above the water and courtyards.
  const moteN=Math.floor(120*quality), motePos=new Float32Array(moteN*3);
  for(let i=0;i<moteN;i++){motePos[i*3]=(r()-.5)*150;motePos[i*3+1]=2+r()*22;motePos[i*3+2]=(r()-.5)*150}
  const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute('position',new THREE.BufferAttribute(motePos,3));
  const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({color:0xffd88b,size:.16,transparent:true,opacity:.5,depthWrite:false})); root.add(motes);

  const crowdCullPoint = new THREE.Vector3();
  let elapsed=0, frameSkip=0;
  function update(time, dt, night=0, cameraPosition=null) {
    elapsed=time; frameSkip++;
    if(frameSkip%2===0) {
      const p=rippleGeo.attributes.position;
      for(let i=0;i<rippleN;i++) p.setY(i,.25+Math.sin(time*2.1+ripplePhase[i])*.055);
      p.needsUpdate=true;
      for(const vendor of vendors) {
        vendor.face.update(time,0);
        const wave=Math.sin(time*1.65+vendor.phase),offer=Math.sin(time*2.15+vendor.phase*.7);
        vendor.arms[0].rotation.x=-.14+wave*.2;
        vendor.arms[1].rotation.x=.12+offer*.24;
        vendor.arms[0].rotation.z=.12+offer*.08;
        vendor.arms[1].rotation.z=-.08-wave*.07;
        vendor.head.rotation.y=Math.sin(time*.62+vendor.phase)*.13;
      }
      for(const c of citizens) {
        if(cameraPosition) {
          const cx=Math.cos(c.angle)*c.routeRadius, cz=Math.sin(c.angle)*c.routeRadius;
          crowdCullPoint.set(cx,1,cz); c.g.visible=c.spawned&&cameraPosition.distanceToSquared(crowdCullPoint)<19000;
        }
        if(!c.g.visible) continue;
        const step=dt*c.speed*c.direction, oldAngle=c.angle, oldRadius=c.routeRadius;
        const oldX=Math.cos(oldAngle)*oldRadius,oldZ=Math.sin(oldAngle)*oldRadius;
        let nextAngle=oldAngle+step,nextRadius=oldRadius;
        let x=Math.cos(nextAngle)*nextRadius,z=Math.sin(nextAngle)*nextRadius;
        if(crowdPathBlocked(oldX,oldZ,x,z)) {
          // A short radial detour lets pedestrians pass market fronts instead of oscillating at them.
          const angleFactors=[1,-1.5,2,-2.5,3.5,-4.5,6,-7,9,-10];
          const radiusOffsets=[0,-1.4,1.4,-2.8,2.8];
          let found=false;
          for(const radialOffset of radiusOffsets) {
            const candidateRadius=Math.max(28,Math.min(42,oldRadius+radialOffset));
            for(const factor of angleFactors) {
              const candidateAngle=oldAngle+step*factor;
              const candidateX=Math.cos(candidateAngle)*candidateRadius;
              const candidateZ=Math.sin(candidateAngle)*candidateRadius;
              if(!crowdPathBlocked(oldX,oldZ,candidateX,candidateZ)) {
                nextAngle=candidateAngle;nextRadius=candidateRadius;
                x=candidateX;z=candidateZ;found=true;
                if(factor<0)c.direction*=-1;
                break;
              }
            }
            if(found)break;
          }
          if(!found){nextAngle=oldAngle;nextRadius=oldRadius;x=oldX;z=oldZ;}
        } else {
          nextRadius+=(c.baseRadius-nextRadius)*Math.min(1,dt*1.15);
          x=Math.cos(nextAngle)*nextRadius;z=Math.sin(nextAngle)*nextRadius;
        }
        c.angle=nextAngle;c.routeRadius=nextRadius;
        const moved=Math.hypot(x-oldX,z-oldZ);c.travelled+=moved;
        c.g.position.set(x,0,z); c.g.rotation.y=-c.angle+(c.route%2?Math.PI:0);
        const gait=Math.sin(time*4.1+c.phase);
        c.arms[0].rotation.x=gait*(c.detailed?.3:.35); c.arms[1].rotation.x=-gait*(c.detailed?.3:.35);
        c.legs[0].rotation.x=-gait*(c.detailed?.34:.42); c.legs[1].rotation.x=gait*(c.detailed?.34:.42);
        c.g.position.y=Math.abs(gait)*.025;
        if(c.face)c.face.update(time,0);
        if(c.head)c.head.rotation.y=Math.sin(time*.7+c.phase)*.12;
      }
      for(const cloud of clouds) {
        cloud.group.position.x=cloud.baseX+Math.sin(time*.025+cloud.phase)*8;
        cloud.group.position.z+=dt*.16*cloud.speed;
        if(cloud.group.position.z>155) cloud.group.position.z=-155;
      }
      for(const f of standards) {
        const a=f.flag.geometry.attributes.position;
        for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i);a.setZ(i,Math.sin(time*2.2+f.phase+x*1.6+y*.7)*.22*x/3.2)}
        a.needsUpdate=true;
      }
      const m=moteGeo.attributes.position;
      for(let i=0;i<moteN;i++) m.setY(i,2+((m.getY(i)-2+dt*(.45+(i%5)*.12))%22));
      m.needsUpdate=true;
      lanterns.forEach((l,i)=>{
        l.intensity=isMobile
          ? .42+night*(.72+Math.sin(time*2+i)*.08)
          : 2.2+night*(5+Math.sin(time*2+i)*.6);
      });
      motes.material.opacity=.18+night*.38;
    }
    waterMat.opacity=.82+Math.sin(time*1.3)*.035;
  }
  const diagnostics={
    crowdCount:citizens.length,
    detailedCrowdCount:detailedCount,
    faceCount:citizens.filter(c=>!!c.face).length+vendors.length,
    facialFeatureMeshCount:citizens.reduce((sum,c)=>sum+ (c.face?.featureCount||0),0)+vendors.reduce((sum,v)=>sum+v.face.featureCount,0),
    vendorCount:vendors.length,
    animatedVendorCount:vendors.filter(v=>v.arms.length===2&&!!v.head).length,
    detailedVendorCount:vendors.filter(v=>v.detailed).length,
    vendorsOutsideShopWall:vendors.filter(v=>v.g.position.z-v.stallZ>=3.2).length,
    bazaarCount:bazaarFootprints.length,
    bazaarTownViolations:bazaarFootprints.filter(f=>f.cx-f.hx< -43||f.cx+f.hx>43||f.cz-f.hz< -47||f.cz+f.hz>37).length,
    bazaarPalaceOverlaps:bazaarFootprints.filter(f=>rectOverlap({minX:f.cx-f.hx,maxX:f.cx+f.hx,minZ:f.cz-f.hz,maxZ:f.cz+f.hz},palaceRect)).length,
    bazaarRiverViolations:bazaarFootprints.filter(f=>f.minRiverClearance<7.5).length,
    bazaarMinRiverClearance:Math.min(...bazaarFootprints.map(f=>f.minRiverClearance)),
    bazaarFootprints,
    spawnFailures:crowdSpawnFailures,
    get blockedCrowdCount(){return citizens.filter(c=>isCrowdBlocked(c.g.position.x,c.g.position.z)).length;},
    get movingCrowdCount(){return citizens.filter(c=>c.travelled>.05).length;},
    get meanCrowdTravel(){return citizens.length?citizens.reduce((sum,c)=>sum+c.travelled,0)/citizens.length:0;},
    obstacleCount:crowdObstacles.length
  };
  // Attach only after every district has been built successfully; failures cannot leave a half-city.
  scene.add(root);
  return { update, root, quality, diagnostics };
}
