// زندگیِ شهر: ساعتِ روز، مشعل‌ها، کارِ روزانهٔ مردم، نگهبانِ شب و جشن با رقص و ساز
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const SCALE=1.25,SQUARE={x:0,z:68};
const smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
// ۰ = روز، ۰٫۴۵ = سرخیِ غروب و سپیده، ۱ = شب
export const darkness=h=>h<5||h>=20?1:h<6?1-.55*smooth(5,6,h):h<8?.45*(1-smooth(6,8,h)):h<16.5?0:h<18.5?.45*smooth(16.5,18.5,h):.45+.55*smooth(18.5,20,h);

export function makeLife({scene,walls}){
  const root=new THREE.Group();root.userData.dynamic=1;scene.add(root);
  const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...o});
  const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,1,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(.25,'#ffc766cc');r.addColorStop(1,'#ff7a1a00');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  const additive={map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};

  /* ---------- مشعل‌ها: یک نورِ واقعی که دنبالِ نزدیک‌ترین مشعل می‌رود ---------- */
  const spots=[];
  for(let z=56;z<=116;z+=12)for(const x of[-4.2,4.2])if(Math.abs(z-SQUARE.z)>6)spots.push([x,z]);
  for(const x of[12,21,30,39])for(const z of[66.4,75.6])spots.push([x,z]);
  spots.push([-5,118],[5,118],[-12,86],[-10,62],[-22,62]);
  const torches=new THREE.Group();root.add(torches);
  const inst=(geo,mat,y,flat)=>{const m=new THREE.InstancedMesh(geo,mat,spots.length),o=new THREE.Object3D();spots.forEach(([x,z],i)=>{o.position.set(x,y,z);o.rotation.x=flat?-Math.PI/2:0;o.updateMatrix();m.setMatrixAt(i,o.matrix)});torches.add(m);return m};
  inst(new THREE.CylinderGeometry(.07,.1,2.8,6),std(0x4a3222),1.4).castShadow=true;
  inst(new THREE.CylinderGeometry(.24,.12,.26,8),std(0x8a6a2f,{metalness:.6,roughness:.45}),2.9);
  const flames=inst(new THREE.ConeGeometry(.15,.5,7),new THREE.MeshBasicMaterial({color:0xffa63a}),3.25);
  const pool=inst(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({...additive,color:0xff9a3c,opacity:0}),.09,true);
  const haloG=new THREE.BufferGeometry().setFromPoints(spots.map(([x,z])=>new THREE.Vector3(x,3.3,z)));
  const halo=new THREE.Points(haloG,new THREE.PointsMaterial({...additive,size:2.6,opacity:0}));torches.add(halo);
  const lamp=new THREE.PointLight(0xff8c2e,0,16,1.6);root.add(lamp);
  for(const[x,z]of spots)walls.push([x-.15,x+.15,z-.15,z+.15]);

  /* ---------- آدم‌ها ---------- */
  const loader=new GLTFLoader(),cache={},model=n=>cache[n]||(cache[n]=loader.loadAsync('models/'+n+'.glb'));
  function person(name,parent,clip){const g=new THREE.Group();parent.add(g);const p={g,m:null,mixer:null,acts:{}};
    model(name).then(src=>{const m=clone(src.scene);m.scale.setScalar(SCALE);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});g.add(m);p.m=m;
      p.mixer=new THREE.AnimationMixer(m);for(const c of src.animations)p.acts[c.name]=p.mixer.clipAction(c);const a=p.acts[clip]||p.acts.idle;a.time=Math.random()*a.getClip().duration;a.play()}).catch(e=>console.warn(name,e));
    return p}

  // نگهبانِ شب با مشعل؛ فقط شب‌ها در راهِ شاهی گشت می‌زند
  const watch=person('guard_hq',root,'walk');let wz=60,wd=1;
  {const stick=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,1.1,6),std(0x4a3222));stick.position.set(-.55,1.9,.2);const fl=new THREE.Sprite(new THREE.SpriteMaterial(additive));fl.position.set(-.55,2.65,.2);fl.scale.setScalar(.9);watch.g.add(stick,fl)}

  /* ---------- جشن ---------- */
  let party=null;
  function makeParty(){const g=new THREE.Group();g.position.set(SQUARE.x,0,SQUARE.z);root.add(g);
    const dancers=['woman_hq','noble_hq','lady','girl_hq'].map((n,i)=>{const p=person(n,g,'idle');p.a=i*Math.PI/2;return p});
    const band=[['potter',-3.6],['seller',3.6]].map(([n,x],i)=>{const p=person(n,g,'idle');p.g.position.set(x,0,-2.2);p.g.rotation.y=-x*.22;
      const prop=i?new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.75,7),std(0xb98a4a)):new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.08,20),std(0xe6cf9e));
      if(i){prop.position.set(0,1.75,.42);prop.rotation.x=.75}else{prop.position.set(0,1.55,.45);prop.rotation.x=Math.PI/2}p.g.add(prop);p.prop=prop;return p});
    const cols=[0xd2453a,0xf1b83b,0x2f8f6a,0x3d6fb8,0x8a4fa0],posts=[[-5,-4],[5,-4],[5,4],[-5,4]],bulbs=[],flagG=new THREE.ConeGeometry(.22,.55,3),bulbG=new THREE.SphereGeometry(.13,8,6);
    posts.forEach(([x,z],i)=>{const post=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,4.4,6),std(0x5a3b22));post.position.set(x,2.2,z);g.add(post);
      const[x2,z2]=posts[(i+1)%4];for(let k=1;k<10;k++){const u=k/10,px=x+(x2-x)*u,pz=z+(z2-z)*u,py=4.3-Math.sin(u*Math.PI)*.7;
        if(k%2){const f=new THREE.Mesh(flagG,std(cols[(k+i)%5]));f.position.set(px,py-.28,pz);f.rotation.x=Math.PI;g.add(f)}
        else{const b=new THREE.Mesh(bulbG,new THREE.MeshBasicMaterial({color:cols[(k+i)%5]}));b.position.set(px,py,pz);g.add(b);bulbs.push(b)}}});
    const rug=new THREE.Mesh(new THREE.CircleGeometry(3.9,40),std(0x8e2f34));rug.rotation.x=-Math.PI/2;rug.position.y=.07;rug.receiveShadow=true;g.add(rug);
    const ring=new THREE.Mesh(new THREE.RingGeometry(3.2,3.55,40),std(0xd9a441));ring.rotation.x=-Math.PI/2;ring.position.y=.08;g.add(ring);
    return{g,dancers,band,bulbs}}

  const q=new THREE.Quaternion(),qp=new THREE.Quaternion(),axis=new THREE.Vector3();
  function turn(bone,ang){if(!bone)return;bone.parent.getWorldQuaternion(qp);q.setFromAxisAngle(axis,ang);bone.quaternion.premultiply(qp.clone().invert().multiply(q).multiply(qp));bone.updateWorldMatrix(false,true)}
  function dance(p,i,t){const a=p.a+t*.45,beat=t*Math.PI*2*1.25;
    p.g.position.set(Math.cos(a)*2.3,Math.abs(Math.sin(beat))*.09,Math.sin(a)*2.3);
    // رو به مسیر، با چرخشِ گاه‌به‌گاه دورِ خود
    const spin=(t*.16+i*.25)%1;p.g.rotation.y=-a+(spin>.8?(spin-.8)*5*Math.PI*2:0)+Math.sin(beat*.5)*.25;
    if(!p.mixer)return;p.bones||(p.bones=['L_UpperArm','R_UpperArm','L_Forearm','R_Forearm'].map(n=>p.m.getObjectByName('Bip01_'+n)));
    p.g.updateMatrixWorld(true);axis.set(0,0,1).applyQuaternion(p.g.getWorldQuaternion(q));
    const s=Math.sin(beat*.5+i);turn(p.bones[0],1.35+.45*s);turn(p.bones[1],-(1.35-.45*s));turn(p.bones[2],.7+.45*Math.sin(beat+i));turn(p.bones[3],-(.7+.45*Math.cos(beat+i)))}

  /* ---------- ساز: دف و تار، ساختگی (ملودیِ اصیلِ خودمان) ---------- */
  let ac=null,out=null,next=0,step=0,noise=null;
  addEventListener('pointerdown',()=>{if(ac){ac.state==='suspended'&&ac.resume();return}try{ac=new AudioContext()}catch(e){return}
    out=ac.createGain();out.gain.value=0;out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*.2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});
  const env=(node,t,a,d)=>{const g=ac.createGain();g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+d);node.connect(g).connect(out);node.start(t);node.stop(t+d)};
  const dum=t=>{const o=ac.createOscillator();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(55,t+.18);env(o,t,.9,.3)};
  const tak=(t,a)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noise;f.type='bandpass';f.frequency.value=3200;f.Q.value=1.4;s.connect(f);const g=ac.createGain();g.gain.setValueAtTime(a,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);f.connect(g).connect(out);s.start(t);s.stop(t+.1)};
  const pluck=(t,f)=>{const o=ac.createOscillator(),l=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;l.type='lowpass';l.frequency.setValueAtTime(3400,t);l.frequency.exponentialRampToValueAtTime(700,t+.3);o.connect(l);const g=ac.createGain();g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.42);l.connect(g).connect(out);o.start(t);o.stop(t+.45)};
  // درجه‌ها با ربع‌پرده (سِنت نسبت به رِ)
  const SCALE_C=[0,150,300,500,700,800,1000,1200],hz=n=>293.66*2**(SCALE_C[n]/1200);
  const TUNE=[0,1,2,3,2,1, 2,3,4,3,2,3, 4,5,4,3,2,4, 3,2,1,2,1,0, 4,4,7,6,5,4, 5,4,3,4,3,2, 3,3,4,3,2,1, 2,1,0,1,0,0];
  function music(vol){if(!ac)return;out.gain.value+=(vol-out.gain.value)*.1;if(vol<.01){next=0;return}
    const now=ac.currentTime;if(next<now)next=now+.05;
    while(next<now+.3){const k=step%6;if(k===0)dum(next);else if(k===3){dum(next);tak(next,.25)}else tak(next,k===2||k===5?.5:.22);
      pluck(next,hz(TUNE[step%TUNE.length]));if(k===0&&step%12===0)pluck(next,hz(0)/2);next+=.19;step++}}

  let time=0,shown=false;
  return{SQUARE,
    get party(){return shown},
    celebrate(on){shown=on;if(on&&!party)party=makeParty();if(party)party.g.visible=on},
    // eye: جای شاه؛ t: تاریکی (۰ تا ۱)
    update(dt,eye,t,built,live){time+=dt;root.visible=built>0;if(!root.visible){music(0);return}
      const glow=smooth(.2,.75,t);flames.visible=glow>0;halo.material.opacity=glow*(.75+.08*Math.sin(time*11));pool.material.opacity=glow*.32;
      let best=spots[0],bd=1e9;for(const s of spots){const d=(s[0]-eye.x)**2+(s[1]-eye.z)**2;if(d<bd){bd=d;best=s}}
      lamp.position.set(best[0],3.2,best[1]);lamp.intensity=glow*(34+5*Math.sin(time*13)+3*Math.sin(time*7));
      watch.g.visible=t>.7;if(watch.g.visible&&watch.mixer){watch.mixer.update(dt);wz+=wd*dt*1.5;if(wz>112||wz<54){wd=-wd;wz=Math.min(112,Math.max(54,wz))}watch.g.position.set(1.6,0,wz);watch.g.rotation.y=wd>0?0:Math.PI}
      const near=Math.hypot(eye.x-SQUARE.x,eye.z-SQUARE.z);
      if(shown){for(const p of[...party.dancers,...party.band])p.mixer?.update(dt);party.dancers.forEach((p,i)=>dance(p,i,time));
        party.band[0].prop.rotation.z=Math.sin(time*16)*.12;party.band.forEach((p,i)=>p.g.position.y=Math.abs(Math.sin(time*4+i))*.03);party.bulbs.forEach((b,i)=>b.scale.setScalar(1+.25*Math.sin(time*5+i)))}
      music(shown&&live&&!document.hidden?.3*Math.max(0,1-near/55):0)}}
}
