// کوچهٔ نمونه: هندسه و نورِ غیرمستقیم از پیش ساخته شده، آفتاب و آدم‌ها زنده‌اند
import {model} from './assets.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
const S=1.25; // متر به واحدِ شهر
// مختصاتِ طرح (متر): x چپ و راست، y طولِ کوچه
const P=(x,y,z=0)=>new THREE.Vector3(x*S,z*S,-y*S);
const TEX=['cobble','ashlar','brick','plaster','wood','clay','glaze','bread','clothred','clothblue','burlap','linen'];
export function buildAlley(renderer,world){
  // world: کوچه داخلِ خودِ شهر گذاشته می‌شود و آسمان و آفتابِ شهر را می‌گیرد
  const scene=world?new THREE.Group():new THREE.Scene(),mixers=[],folk=[],puffs=[];
  const tl=new THREE.TextureLoader(),aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const tex=(f,srgb)=>{const t=tl.load('alley/'+f);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  const light=tl.load('alley/light.jpg');light.flipY=false;light.colorSpace=THREE.SRGBColorSpace;light.channel=1;light.anisotropy=4;
  // آسمان و نورِ محیط (فقط برای آدم‌ها و فلزها؛ دیوارها نورشان را از نقشهٔ نور می‌گیرند)
  const sky=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;void main(){float y=clamp(d.y,0.,1.);vec3 c=mix(vec3(.95,.72,.5),vec3(.2,.42,.78),smoothstep(0.,.55,y));float s=max(dot(d,normalize(vec3(.5,.8,.32))),0.);c+=vec3(1.,.75,.4)*pow(s,40.)*.5;if(d.y<0.)c=vec3(.3,.2,.12);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  if(!world)scene.add(new THREE.Mesh(new THREE.SphereGeometry(300,32,20),sky));
  const env=new THREE.Scene();env.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,20),sky));
  for(const[x,y,z,r,c]of[[-6,0,0,3,0x9a7248],[6,1,0,3,0xc79a68],[0,-7,0,4,0x8a6a48]]){const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);env.add(m)}
  const pm=new THREE.PMREMGenerator(renderer),envMap=pm.fromScene(env,.03).texture;pm.dispose();
  const sun=new THREE.DirectionalLight(new THREE.Color().setRGB(1,.8,.56),4.2);
  const mid=P(0,11);sun.position.set(mid.x+.5*60,.8*60,mid.z+.32*60);sun.target.position.copy(mid);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:20,far:110});sun.shadow.bias=-.0003;sun.shadow.normalBias=.035;if(!world)scene.add(sun,sun.target);
  // جنسِ سطح‌ها
  const mats={};
  for(const n of TEX){const o={map:tex(n+'_c.jpg',true),normalMap:tex((n==='clothblue'?'clothred':n==='linen'?'burlap':n)+'_n.jpg'),roughnessMap:tex((n==='clothblue'?'clothred':n==='linen'?'burlap':n)+'_r.jpg'),roughness:1};
    if(n==='clothblue'||n==='linen')o.map=tex(n+'_c.jpg',true);mats[n]=new THREE.MeshStandardMaterial(o);mats[n].normalScale.set(1,-1);if(n.startsWith('cloth'))mats[n].side=THREE.DoubleSide}
  mats.linen.side=THREE.DoubleSide;
  mats.gold=new THREE.MeshStandardMaterial({color:0xe2ab45,metalness:.85,roughness:.34,envMap});
  mats.dark=new THREE.MeshStandardMaterial({color:0x2c2018,roughness:.7});
  mats.flour=new THREE.MeshStandardMaterial({color:0xe6dfcc,roughness:1});
  mats.leaf=new THREE.MeshStandardMaterial({color:0x3c6630,roughness:.8,flatShading:true,envMap,envMapIntensity:.25});
  mats.fire=new THREE.MeshBasicMaterial({color:0xffb040});mats.ember=new THREE.MeshBasicMaterial({color:0xe8560c});
  for(const m of Object.values(mats))if(m.isMeshStandardMaterial){m.lightMap=light;m.lightMapIntensity=4*Math.PI}
  const gltf=new GLTFLoader();
  const ready=gltf.loadAsync('alley/alley.glb').then(g=>{const root=g.scene;root.scale.setScalar(S);
    root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;o.material=mats[n]||o.material;o.castShadow=o.receiveShadow=!(n==='fire'||n==='ember');if(world)trim(o)});scene.add(root)});
  // دیوارِ ته و حیاطِ پشتِ طاق در شهر لازم نیست
  function trim(o){const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position,keep=[];for(let i=0;i<p.count;i+=3){const y=-(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;if(y>-3.8&&y<23.4)keep.push(i,i+1,i+2)}
    for(const k in g.attributes){const a=g.attributes[k],n=a.itemSize,out=new a.array.constructor(keep.length*n);keep.forEach((v,j)=>{for(let c=0;c<n;c++)out[j*n+c]=a.array[v*n+c]});g.setAttribute(k,new THREE.BufferAttribute(out,n,a.normalized))}g.computeBoundingSphere();o.geometry=g}
  // آدم‌ها
  function actor(name,x,y,ry,clip,who){const g=new THREE.Group();g.position.copy(P(x,y));g.rotation.y=ry;scene.add(g);
    // هر آدم یک حرکتِ پایه دارد و موقعِ حرف زدن نرم به حرکتِ گفتگو می‌رود
    const f={g,who,acts:null,base:clip,cur:clip,left:0};f.say=(sec=6)=>{f.left=sec};
    model(name+'_hq').then(src=>{const m=cloneSkinned(src.scene);m.scale.setScalar(S);
      m.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;const q=o.material;q.envMap=envMap;q.envMapIntensity=world?.25:.85;if(q.map)q.map.anisotropy=aniso});g.add(m);
      const mx=new THREE.AnimationMixer(m);f.acts={};for(const c of src.animations)f.acts[c.name]=mx.clipAction(c);if(!f.acts[f.base])f.base=f.cur='idle';const a=f.acts[f.cur];a.time=Math.random()*a.getClip().duration;a.play();mixers.push(mx)}).catch(e=>console.warn(name,e));
    if(who)folk.push(f);return g}
  function pose(f,dt){if(!f.acts)return;f.left=Math.max(0,f.left-dt);const want=f.left>0&&f.acts.talk?'talk':f.base;if(want===f.cur)return;f.acts[want].reset().play();f.acts[f.cur].crossFadeTo(f.acts[want],.4,false);f.cur=want}
  let chat=3;
  actor('baker',-2.95,8.5,Math.PI/2,'work','baker');
  actor('woman',-1.12,8.3,-Math.PI/2+.15,'idle','woman');
  actor('girl',-1.05,9.05,-Math.PI/2-.3,'idle','girl');
  actor('guard',1.15,20.6,-.25,'idle','guard');
  const walker=actor('noble',.45,17,0,'walk','noble');let wy=17,dir=-1;
  // دودِ تنور
  const puffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#fff8');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  for(let i=0;i<9;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,opacity:0}));scene.add(s);puffs.push({s,t:i/9})}
  const LINES={baker:['نانوا: سرورم! نانِ تازه از تنور درآمده.','نانوا: گندمِ امسال خوب است؛ خرج را که بنویسی، برکتش هم می‌ماند.'],woman:['زن: نانِ امروز برشته‌تر از دیروز است.','زن: دو تا نان بس است؛ اسراف نکنیم.'],girl:['دختر: بوی نان را دنبال کردم و رسیدم اینجا!'],guard:['نگهبان: درود. راهِ بازار امن است.'],noble:['بزرگ‌زاده: این کوچه از همیشه آبادتر است.']};
  let n=0;const v=new THREE.Vector3(),at=(x,z)=>{v.set(x,0,z);scene.updateWorldMatrix(true,false);return scene.worldToLocal(v)};
  const can=(x,y)=>(x>-1.95&&x<1.95&&y>-3.4&&y<21.6&&!(x<-1.4&&y>6.9&&y<11.3)&&!(x>1.05&&y>10&&y<14.9)&&!(x>1.4&&y>4.7&&y<6.4))||(Math.abs(x)<1.3&&y>=21.4&&y<23.8);
  // برخورد در دنیای باز: دیوارهای دو طرف و پیشخوان
  const blocked=(x,z)=>{const q=at(x,z),X=q.x/S,y=-q.z/S;if(y<-4||y>23.4||X<-5.5||X>2.8)return false;
    return(Math.abs(X)>1.95&&!(y>21.6&&Math.abs(X)<1.3))||(X<-1.4&&y>6.9&&y<11.3)||(X>1.05&&y>10&&y<14.9)||(X>1.4&&y>4.7&&y<6.4)||(y>21.6&&Math.abs(X)>1.3)};
  return{scene,ready,folk,blocked,mats,
    nearW(x,z){const f=folk.find(f=>{if(!f.g.visible)return false;f.g.getWorldPosition(v);return Math.hypot(v.x-x,v.z-z)<3.4});return f&&{who:f.who,line:()=>{f.say();return LINES[f.who][n++%LINES[f.who].length]}}},
    can:(x,z)=>can(x/S,-z/S)&&!folk.some(f=>f.g.visible&&Math.hypot(f.g.position.x-x,f.g.position.z-z)<.65),
    floor:()=>0,
    spawn:{x:P(.3,0).x,z:P(.3,1.2).z,y:0,yaw:.06,pitch:.02},
    near(x,z){const f=folk.find(f=>f.g.visible&&Math.hypot(f.g.position.x-x,f.g.position.z-z)<3.4);return f&&{who:f.who,line:()=>{f.say();return LINES[f.who][n++%LINES[f.who].length]}}},
    // شب زن و دختر و بزرگ‌زاده به خانه می‌روند؛ نانوا و نگهبان می‌مانند
    night(on){for(const f of folk)if(f.who==='woman'||f.who==='girl'||f.who==='noble')f.g.visible=!on;walker.visible=!on},
    update(dt,t,walkerStops){mixers.forEach(m=>m.update(dt));
      // زن و دختر گاه‌به‌گاه با هم حرف می‌زنند
      if((chat-=dt)<0){chat=7+Math.random()*8;const who=Math.random()<.65?'woman':'girl';folk.find(f=>f.who===who)?.say(5)}folk.forEach(f=>pose(f,dt));
      const near=walkerStops&&Math.hypot(walker.position.x-walkerStops.x,walker.position.z-walkerStops.z)<2.2;
      if(!near){wy+=dir*dt*.75;if(wy<13||wy>20)dir=-dir,wy=Math.max(13,Math.min(20,wy));walker.position.copy(P(.45,wy));walker.rotation.y=dir<0?0:Math.PI}
      for(const p of puffs){p.t=(p.t+dt*.11)%1;p.s.position.copy(P(-4.2+p.t*1.4,9.9+Math.sin(p.t*9)*.1,1.3+p.t*1.3));p.s.scale.setScalar(.15+p.t*.75);p.s.material.opacity=Math.sin(p.t*Math.PI)*.09}
      mats.fire.color.setHSL(.09,1,.55+Math.sin(t*13)*.06+Math.sin(t*7.3)*.05)}}}
