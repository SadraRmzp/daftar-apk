// حیوان‌های شهر: هر کدام در محدودهٔ خودش می‌ایستد، چرا می‌کند و قدم می‌زند
import {model} from './assets.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const R=(a,b)=>a+Math.random()*(b-a);
// سرعتِ قدم (واحد بر ثانیه) هماهنگ با حرکتِ پاها
const SPEED={hen:.5,hen_white:.5,rooster:.6,duck:.45,dog:.9,goat:.6,sheep:.55,cow:.8,donkey:.8};
// [گونه، تعداد، مرکز x، مرکز z، شعاع x، شعاع z]
const HERDS=[
  ['sheep',6,-93,66,8,16],['goat',3,-90,40,7,8],['cow',2,-96,92,6,9],
  ['hen',4,-5,83,4,3],['hen_white',3,-55,77,4,4],['rooster',1,-55,77,5,4],['hen',3,-53,62,4,4],
  ['donkey',1,46,66,3,2],['donkey',1,-56,58,2,3],
  ['dog',1,3,63,4,4],['dog',1,-86,58,8,12],
  ['duck',5,83,52,3.4,14],['duck',3,83,95,3.4,10],
];

export function makeAnimals({scene,unit,free}){
  const loader=new GLTFLoader(),list=[],root=new THREE.Group();scene.add(root);
  const spot=a=>{for(let i=0;i<12;i++){const x=a.cx+R(-a.rx,a.rx),z=a.cz+R(-a.rz,a.rz);if(a.swim||free(x,z))return[x,z]}return null};
  for(const[kind,n,cx,cz,rx,rz]of HERDS){
    const src=model(kind);
    for(let i=0;i<n;i++){
      const g=new THREE.Group(),swim=kind==='duck',a={g,kind,cx,cz,rx,rz,swim,acts:null,cur:'idle',to:null,wait:R(1,9),skip:0};
      const p=spot(a)||[cx,cz];g.position.set(p[0],swim?-.36:0,p[1]);g.rotation.y=R(0,6.28);root.add(g);list.push(a);
      src.then(s=>{const m=clone(s.scene);m.scale.setScalar(unit*(swim?1:R(.9,1.06)));
        m.traverse(o=>{if(!o.isMesh)return;o.castShadow=!swim;o.receiveShadow=true;o.frustumCulled=false});g.add(m);
        a.mixer=new THREE.AnimationMixer(m);a.acts={};for(const c of s.animations)a.acts[c.name]=a.mixer.clipAction(c);
        const act=a.acts[a.cur];act.time=Math.random()*act.getClip().duration;act.play()}).catch(e=>console.warn(kind,e));
    }
  }
  const play=(a,n)=>{if(!a.acts||a.cur===n)return;a.acts[n].reset().play();a.acts[a.cur].crossFadeTo(a.acts[n],.35,false);a.cur=n};
  function step(a,dt){const g=a.g;
    if(!a.to){play(a,'idle');if((a.wait-=dt)<0){const p=spot(a);if(p)a.to=p;a.wait=R(3,11)}return}
    play(a,'walk');const dx=a.to[0]-g.position.x,dz=a.to[1]-g.position.z,d=Math.hypot(dx,dz),want=Math.atan2(dx,dz),
      turn=Math.atan2(Math.sin(want-g.rotation.y),Math.cos(want-g.rotation.y));
    g.rotation.y+=Math.max(-dt*1.8,Math.min(dt*1.8,turn));
    if(d<.3){a.to=null;return}
    if(Math.abs(turn)>1)return; // اول می‌چرخد، بعد راه می‌رود
    const v=SPEED[a.kind]*dt,x=g.position.x+Math.sin(g.rotation.y)*v,z=g.position.z+Math.cos(g.rotation.y)*v;
    if(!a.swim&&!free(x,z)){a.to=null;return}
    g.position.x=x;g.position.z=z;
  }
  return{list,
    // دورها پنهان و بی‌حرکت‌اند تا گوشی سبک بماند
    update(dt,eye){for(const a of list){const d=Math.hypot(a.g.position.x-eye.x,a.g.position.z-eye.z),small=a.g.position.y<0||SPEED[a.kind]<.7&&a.kind!=='sheep'&&a.kind!=='goat';
      a.g.visible=d<(small?60:130);if(!a.g.visible||!a.mixer)continue;
      step(a,dt);a.skip+=dt;if(d>45&&a.skip<.066)continue;a.mixer.update(a.skip);a.skip=0}}}
}
