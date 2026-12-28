// داخلِ ساختمان‌ها: خزانهٔ کاخ و خانهٔ بافنده (صحنهٔ جدا)، آتشکده و کاروانسرا (همان‌جا در جهانِ باز)
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const SCALE=1.25,fa=n=>Math.round(n).toLocaleString('fa-IR');
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...o});
const rnd=(a,b)=>a+Math.random()*(b-a);
const loader=new GLTFLoader(),cache={},model=n=>cache[n]||(cache[n]=loader.loadAsync('models/'+n+'.glb'));

/* ---------- ابزارِ ساخت ---------- */
const add=(g,geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.castShadow=q.receiveShadow=true;g.add(q);return q};
const box=(g,w,h,d,m,x,y,z,...r)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z,...r);
const cyl=(g,a,b,h,m,x,y,z,...r)=>add(g,new THREE.CylinderGeometry(a,b,h,14),m,x,y,z,...r);
const ball=(g,r,m,x,y,z)=>add(g,new THREE.SphereGeometry(r,12,8),m,x,y,z);
const lathe=(g,pts,m,x,y,z,k=1)=>add(g,new THREE.LatheGeometry(pts.map(([r,h])=>new THREE.Vector2(r*k,h*k)),18),m,x,y,z);
const JAR=[[0,0],[.22,.02],[.34,.3],[.28,.6],[.12,.74],[.18,.86]];

/* ---------- آدم‌ها ---------- */
function crowd(parent){
  const root=new THREE.Group();root.userData.dynamic=1;parent.add(root);const list=[];
  function person(name,x,y,z,ry,base='idle',seat){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;root.add(g);
    const p={g,acts:null,cur:base,base,left:0,m:null,say(s=5){p.left=s}};
    model(name).then(src=>{const m=clone(src.scene);m.scale.setScalar(SCALE);m.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;o.frustumCulled=false});g.add(m);p.m=m;
      p.mixer=new THREE.AnimationMixer(m);p.acts={};for(const c of src.animations)p.acts[c.name]=p.mixer.clipAction(c);if(!p.acts[p.base])p.base=p.cur='idle';
      const a=p.acts[p.cur];a.time=p.base==='sit'?0:Math.random()*a.getClip().duration;a.play();
      if(seat!=null){p.mixer.update(0);g.updateWorldMatrix(true,true);const h=g.worldToLocal(m.getObjectByName('Bip01_Pelvis').getWorldPosition(new THREE.Vector3())).y;m.position.y=seat+.16-h}
      p.onload?.(p)}).catch(e=>console.warn(name,e));
    list.push(p);return p}
  return{root,list,person,update(dt){for(const p of list){if(!p.acts)continue;p.left=Math.max(0,p.left-dt);const want=p.left>0&&p.base!=='sit'&&p.acts.talk?'talk':p.base;
    if(want!==p.cur){p.acts[want].reset().play();p.acts[p.cur].crossFadeTo(p.acts[want],.4,false);p.cur=want}p.mixer.update(dt)}}};
}

/* ---------- آتش ---------- */
function fire(parent,x,y,z,k=1,power=26){
  const g=new THREE.Group();g.userData.dynamic=1;g.position.set(x,y,z);parent.add(g);
  const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),gr=c.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(0,0,64,64);const tex=new THREE.CanvasTexture(cv);
  const tongues=Array.from({length:26},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));g.add(s);return{s,p:Math.random(),a:rnd(0,6.28),r:rnd(0,.28),v:rnd(.7,1.3)}});
  const light=new THREE.PointLight(0xff8a30,power,24*Math.max(1,k),1.8);light.position.y=1.1*k;g.add(light);
  let t=rnd(0,9),boost=0;const col=new THREE.Color();
  return{flare(){boost=6},update(dt){t+=dt;boost=Math.max(0,boost-dt);const b=1+Math.min(1,boost/2)*.8;
    for(const f of tongues){f.p=(f.p+dt*f.v)%1;const u=f.p,r=f.r*(1-u)*k;f.s.position.set(Math.cos(f.a+t)*r,u*1.5*k*b,Math.sin(f.a+t)*r);f.s.scale.set(.5*k*(1-u*.7)*b,.75*k*(1-u*.6)*b,1);
      col.setHSL(.11-.09*u,1,.62-.22*u);f.s.material.color.copy(col);f.s.material.opacity=.8*(1-u)}
    light.intensity=power*b*(.9+Math.sin(t*11)*.06+Math.sin(t*27)*.04)}};
}

export function makeInteriors({renderer,scene,M,HILL,say,info}){
  const envScene=new THREE.Scene();envScene.background=new THREE.Color(0x5a3f2c);
  for(const[x,y,z,c]of[[0,6,0,0xfff0cc],[-6,2,2,0xffb866],[6,2,-2,0xffd9a0],[0,2,7,0xfff6e0]]){const m=new THREE.Mesh(new THREE.SphereGeometry(2,10,8),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);envScene.add(m)}
  let env=null;const envMap=()=>env||(()=>{const pm=new THREE.PMREMGenerator(renderer);env=pm.fromScene(envScene,.04).texture;pm.dispose();return env})();
  const gold=std(0xf0b93e,{metalness:.9,roughness:.26}),silver=std(0xd7d9de,{metalness:.9,roughness:.24}),bronze=std(0x8a5a2a,{metalness:.75,roughness:.38}),
    white=std(0xf2ede0),red=std(0x8e2226),blue=std(0x1f4a72),dark=std(0x2a1a10),ember=new THREE.MeshBasicMaterial({color:0xff7a1e});
  const rugTex=(a,b,c)=>{const cv=document.createElement('canvas');cv.width=128;cv.height=192;const g=cv.getContext('2d');
    for(const[i,col]of[a,b,c,b,a].entries()){g.fillStyle=col;const p=i*8;g.fillRect(p,p,128-2*p,192-2*p)}
    g.fillStyle=b;for(let y=54;y<150;y+=21)for(let x=44;x<92;x+=20){g.beginPath();g.moveTo(x,y-8);g.lineTo(x+8,y);g.lineTo(x,y+8);g.lineTo(x-8,y);g.fill()}
    const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return std(0xffffff,{map:t,roughness:.95,side:THREE.DoubleSide})};
  const rugA=rugTex('#7a1d1d','#d9b45a','#1f3f6b'),rugB=rugTex('#1f4f46','#e6d3a0','#8e2a22');
  const lines=(p,L)=>{let n=0;return()=>{p.say();say(L[n++%L.length])}};
  const near=(w,x,z,d)=>Math.hypot(w.x-x,w.z-z)<d;

  /* ---------- پوستهٔ یک اتاق ---------- */
  function room(W,D,H,wall,floor,sky){
    const s=new THREE.Scene();s.background=new THREE.Color(sky);s.environment=envMap();s.environmentIntensity=.45;
    s.add(new THREE.HemisphereLight(0xffe4bd,0x3a2418,.75));
    const d=new THREE.DirectionalLight(0xffdcae,1.2);d.position.set(5,14,8);d.castShadow=true;d.shadow.mapSize.set(1024,1024);Object.assign(d.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:2,far:40});d.shadow.bias=-.0006;s.add(d);
    const tiled=(m,u,v)=>{const q=m.clone();for(const k of['map','normalMap','roughnessMap','aoMap'])if(q[k]){q[k]=q[k].clone();q[k].wrapS=q[k].wrapT=THREE.RepeatWrapping;q[k].repeat.set(u,v)}return q};
    const flat=(w,h,m,x,y,z,rx,ry)=>{const q=add(s,new THREE.PlaneGeometry(w,h),m,x,y,z,rx,ry);q.castShadow=false;return q};
    // برای بافتِ درست، تکرار متناسب با اندازهٔ سطح است
    const fm=tiled(floor,1,1),wm=tiled(wall,1,1);
    const uv=(q,u,v)=>{const a=q.geometry.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v);return q};
    for(const m of[fm,wm])for(const k of['map','normalMap','roughnessMap'])if(m[k]){m[k].repeat.set(1,1);m[k].offset.set(0,0)}
    uv(flat(W,D,fm,0,0,0,-Math.PI/2,0),W/3,D/3);
    uv(flat(D,H,wm,-W/2,H/2,0,0,Math.PI/2),D/3,H/3);uv(flat(D,H,wm,W/2,H/2,0,0,-Math.PI/2),D/3,H/3);
    uv(flat(W,H,wm,0,H/2,-D/2,0,0),W/3,H/3);uv(flat(W,H,wm,0,H/2,D/2,0,Math.PI),W/3,H/3);
    flat(W,D,std(0x2e1c10),0,H,0,Math.PI/2,0);
    for(let z=-D/2+1.5;z<D/2;z+=2.6)box(s,W,.3,.36,M.wood,0,H-.16,z).castShadow=false;
    box(s,2.6,4,.2,M.wood,0,2,D/2-.08);box(s,3,.3,.34,M.ashlar,0,4.15,D/2-.1);for(const x of[-1.45,1.45])box(s,.3,4.2,.34,M.ashlar,x,2.1,D/2-.1);
    const cols=[];
    return{scene:s,cols,exit:D/2,floor:()=>0,
      can:(x,z)=>Math.abs(x)<W/2-.7&&z>-D/2+.7&&z<D/2-.5&&!cols.some(([a,b,r])=>Math.hypot(x-a,z-b)<r),
      cam:(x,z)=>Math.abs(x)<W/2-.35&&z>-D/2+.35&&z<D/2-.35};
  }

  /* ---------- خزانه ---------- */
  function treasury(){
    const R=room(15,17,6.5,M.ashlar,M.ashlar,0x0c0806),s=R.scene,I=info(),level=I.treasure||0;
    const P=crowd(s),g=new THREE.Group();s.add(g);
    add(g,new THREE.PlaneGeometry(3,11),rugA,0,.03,1.5,-Math.PI/2);
    const fires=[-6.4,6.4].flatMap(x=>[-6,2].map(z=>{cyl(g,.09,.13,1.7,bronze,x,.85,z);cyl(g,.3,.14,.24,bronze,x,1.78,z);R.cols.push([x,z,.6]);return fire(s,x,1.92,z,.42,12)}));
    // تپه‌های سکه: هر پله از پس‌انداز یک تپهٔ تازه
    const SPOTS=[[-4,-5.6],[4,-5.6],[0,-6.6],[-4.6,-1.6],[4.6,-1.6],[-4.4,2.6],[4.4,2.6],[-2,-4.2]];
    const n=Math.min(8,level),coin=new THREE.CylinderGeometry(.085,.085,.022,10),N=n*230,coins=new THREE.InstancedMesh(coin,gold,Math.max(1,N)),o=new THREE.Object3D();coins.count=N;coins.receiveShadow=true;
    let k=0;for(let i=0;i<n;i++){const[x,z]=SPOTS[i],rad=.95+Math.min(1,level/8)*.3;for(let j=0;j<230;j++){const d=Math.sqrt(Math.random())*rad,a=rnd(0,6.28);o.position.set(x+Math.cos(a)*d,Math.max(.02,(1-d/rad)*.62+rnd(-.03,.05)),z+Math.sin(a)*d);o.rotation.set(rnd(-.5,.5),rnd(0,6),rnd(-.5,.5));o.updateMatrix();coins.setMatrixAt(k++,o.matrix)}
      add(g,new THREE.ConeGeometry(rad*.86,.5,16),std(0xb98a24,{metalness:.8,roughness:.45}),x,.25,z);R.cols.push([x,z,rad+.15]);
      for(let j=0;j<3;j++)lathe(g,[[0,0],[.12,0],[.04,.06],[.04,.16],[.15,.26],[.17,.4],[.14,.4],[0,.26]],j===1?silver:gold,x+rnd(-.5,.5),.42+rnd(0,.1),z+rnd(-.5,.5),1)}
    g.add(coins);
    // صندوق‌ها و خمره‌های سیم
    for(let i=0;i<2+n;i++){const side=i%2?1:-1,z=-7.2+Math.floor(i/2)*1.9,x=side*6.5;if(Math.abs(z-2)<1||Math.abs(z+6)<.7)continue;box(g,.8,.6,1.3,M.wood,x,.3,z);const lid=cyl(g,.4,.4,1.3,M.wood,x,.6,z,Math.PI/2);lid.scale.x=.9;for(const q of[-.45,.45])box(g,.86,.66,.09,gold,x,.33,z+q);R.cols.push([x,z,.85])}
    for(let i=0;i<Math.ceil(n/2)+1;i++){const x=-5.6+i*.8;lathe(g,JAR,M.clay,x,0,6.8,1.1);ball(g,.14,silver,x,.92,6.8);R.cols.push([x,6.8,.55])}
    box(g,1.7,.9,.8,M.wood,3.2,.45,3.8);cyl(g,.04,.05,.8,bronze,3.2,1.3,3.8);box(g,1,.04,.04,bronze,3.2,1.7,3.8);for(const q of[-.46,.46]){cyl(g,.005,.005,.38,bronze,3.2+q,1.5,3.8);cyl(g,.18,.1,.06,bronze,3.2+q,1.29,3.8)}R.cols.push([3.2,3.8,1.1]);
    const man=P.person('attar',2.1,0,3.2,-.5);R.cols.push([2.1,3.2,.6]);
    const money=I.saved>0?'گنجور: در حساب‌های پس‌اندازت '+fa(I.saved)+' تومان ثبت شده.':'گنجور: خزانه خالی است سرورم. یک حساب را «پس‌انداز» علامت بزن تا پر شود.';
    const talk=lines(man,[money,level>=5?'گنجور: چنین خزانه‌ای دشمن را از دروازه برمی‌گرداند.':level>0?'گنجور: هر چه پس‌انداز دو برابر شود، تپه‌ای تازه اینجا می‌چینم.':'گنجور: از کم شروع کن؛ اولین تپه با اولین سکه ساخته می‌شود.','گنجور: زرِ امروز، نانِ روزِ تنگی است.']);
    return{...R,level,update(dt){P.update(dt);fires.forEach(f=>f.update(dt))},
      action:w=>near(w,2.1,3.2,2.6)?['حرف با گنجور',talk]:null};
  }

  /* ---------- خانهٔ بافنده ---------- */
  function house(){
    const R=room(13,13,5,M.plaster,M.brick,0x150d08),s=R.scene,P=crowd(s),g=new THREE.Group();s.add(g);
    add(g,new THREE.PlaneGeometry(5,7),rugA,0,.03,-.6,-Math.PI/2);add(g,new THREE.PlaneGeometry(2.4,3.4),rugB,3.9,.04,2.6,-Math.PI/2);
    // دار قالی
    for(const x of[-1.7,1.7])box(g,.18,3.4,.18,M.wood,x,1.7,-6);for(const y of[.45,3.25])box(g,3.6,.18,.18,M.wood,0,y,-6);
    add(g,new THREE.PlaneGeometry(3.1,1.7),rugB,0,1.35,-5.98);for(let i=0;i<30;i++)box(g,.012,1.1,.012,white,-1.5+i*.103,2.7,-6);R.cols.push([0,-6,1.9]);
    box(g,1.6,.35,.6,M.wood,0,.18,-4.9);
    // تنور و دیگ
    cyl(g,.75,.9,.9,M.clay,-4.8,.45,-4.8);cyl(g,.5,.5,.1,ember,-4.8,.92,-4.8);cyl(g,.45,.35,.4,bronze,-4.8,1.15,-4.8);R.cols.push([-4.8,-4.8,1.1]);
    const oven=fire(s,-4.8,.9,-4.8,.35,9),lamp=fire(s,5.9,2.45,-2,.16,5);box(g,.5,.08,.5,M.wood,6.2,2.3,-2);
    for(let i=0;i<4;i++){lathe(g,JAR,M.clay,5.6,0,-5.4+i*.9,1-i*.08);R.cols.push([5.6,-5.4+i*.9,.55])}
    for(const x of[-6.3,6.3]){box(g,.35,.08,2.4,M.wood,x,2,1);for(let i=0;i<5;i++)lathe(g,JAR,i%2?M.clay:bronze,x,2.04,.1+i*.45,.45)}
    // کرسیِ کوتاه با نان و میوه
    box(g,1.6,.45,1.1,M.wood,-3.4,.23,1.6);for(let i=0;i<5;i++)lathe(g,[[0,0],[.2,.01],[.23,.05],[.12,.08],[0,.09]],M.bread,-3.8+i*.2,.46+i*.02,1.5);
    for(let i=0;i<6;i++)ball(g,.09,i%2?red:std(0xd99a20),-2.95+Math.cos(i)*.2,.55,1.7+Math.sin(i)*.2);R.cols.push([-3.4,1.6,1.05]);
    for(const[x,z,m]of[[-5.2,1.6,red],[-3.4,3.2,blue],[-3.4,0,red]]){const c=box(g,.8,.3,.8,m,x,.15,z);c.rotation.y=.4}
    const mother=P.person('woman_hq',.5,0,-4.2,Math.PI-.15),girl=P.person('girl_hq',-1.6,0,1.2,-1.4);R.cols.push([.5,-4.2,.6],[-1.6,1.2,.55]);
    const a=lines(mother,['بافنده: خوش آمدی سرورم! این قالی سه ماه است روی دار است.','بافنده: هر شب چند گره؛ پس‌انداز هم همین است.','بافنده: خرجِ خانه را که بنویسی، آخرِ ماه غافلگیر نمی‌شوی.']),
      b=lines(girl,['دختر: من سکه‌هایم را در کوزهٔ کوچک جمع می‌کنم!','دختر: مامان می‌گوید اول کنار بگذار، بعد خرج کن.']);
    return{...R,update(dt){P.update(dt);oven.update(dt);lamp.update(dt)},
      action:w=>near(w,.5,-4.2,2.4)?['حرف با بافنده',a]:near(w,-1.6,1.2,2.2)?['حرف بزن',b]:null};
  }

  /* ---------- آتشکده و کاروانسرا، در جهانِ باز ---------- */
  const sites=[];
  { // آتشکدهٔ بلندی
    const g=new THREE.Group();g.position.set(HILL.x,6,HILL.z);scene.add(g);const P=crowd(g);
    add(g,new THREE.PlaneGeometry(3,5),rugA,0,.04,4.2,-Math.PI/2);
    for(const x of[-2.2,2.2]){cyl(g,.3,.45,.25,bronze,x,.12,1.2);cyl(g,.08,.08,1.1,bronze,x,.8,1.2);lathe(g,[[0,0],[.15,.02],[.34,.2],[.3,.22],[0,.12]],bronze,x,1.3,1.2)}
    for(let i=0;i<7;i++)cyl(g,.07,.07,.9,M.wood,2.6+(i%3)*.16,.1+Math.floor(i/3)*.13,-1.4,0,0,Math.PI/2);
    const f=fire(g,0,1.95,0,1.15,40),a=fire(g,-2.2,1.5,1.2,.22,0),b=fire(g,2.2,1.5,1.2,.22,0);
    const mobad=P.person('mobad',-1.9,0,-.4,1.15);
    // پَنام: پارچهٔ سفیدی که دم را از آتشِ پاک دور نگه می‌دارد
    mobad.onload=p=>{p.g.updateWorldMatrix(true,true);const h=p.m.getObjectByName('Bip01_Head');if(!h)return;const at=p.g.worldToLocal(h.getWorldPosition(new THREE.Vector3()));
      const q=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.2,12,1,true,-1,2),std(0xf6f3ea,{side:THREE.DoubleSide}));q.position.set(at.x,at.y+.015,at.z+.03);p.g.add(q);p.g.updateWorldMatrix(true,true);h.attach(q)};
    const talk=lines(mobad,['موبد: اندیشهٔ نیک، گفتارِ نیک، کردارِ نیک. حسابِ درست هم کردارِ نیک است.','موبد: آتش اگر هر روز هیزم نبیند خاموش می‌شود؛ پس‌انداز هم.','موبد: دروغ دیوی است؛ به دفترِ خودت هم دروغ نگو.','موبد: آنچه داری پاک نگه‌دار و آنچه بدهکاری، بده.']);
    let cool=0;
    sites.push({x:HILL.x,z:HILL.z,far:70,group:g,update(dt){cool-=dt;P.update(dt);f.update(dt);a.update(dt);b.update(dt)},
      action:w=>Math.abs(w.y-6)>1?null:near(w,HILL.x-1.9,HILL.z-.4,2.2)?{who:'mobad',label:'حرف با موبد',line:talk}
        :near(w,HILL.x,HILL.z+1,3.4)&&cool<=0?{who:'fire',label:'هیزمِ خوشبو بگذار',line:()=>{f.flare();cool=8;say('بوی صندل و کندر بلند می‌شود و آتش زبانه می‌کشد.')}}:null});
  }
  { // کاروانسرا
    const g=new THREE.Group();scene.add(g);const P=crowd(g),cx=-8,cz=146;
    add(g,new THREE.PlaneGeometry(4,5),rugB,cx,.08,cz,-Math.PI/2);
    for(let i=0;i<9;i++){const a=i*.7;ball(g,.2,M.ashlar,cx+Math.cos(a)*.75,.12,cz+Math.sin(a)*.75)}for(let i=0;i<3;i++)cyl(g,.09,.09,1,M.wood,cx,.2,cz,Math.PI/2,i*1.05);
    const camp=fire(g,cx,.25,cz,.6,18),sit=[['mede',-1.9,0,Math.PI/2],['noble',1.9,.3,-Math.PI/2],['potter',0,-1.9,0]].map(([n,x,z,ry])=>{const b=box(g,.8,.55,.8,M.burlap,cx+x,.28,cz+z);b.rotation.y=ry;return P.person(n,cx+x,0,cz+z,ry,'sit',.55)});
    const host=P.person('clothier',5,0,143,-.6);
    for(const[x,z]of[[12,156],[13.4,155],[12.6,154],[13,160],[-13,160],[-12,161.4],[-14,161]]){box(g,1.1,.8,.9,M.burlap,x,.4,z).rotation.y=x;if(x>0)box(g,.9,.6,.8,M.wood,x,1.1,z).rotation.y=-z}
    for(let i=0;i<6;i++)lathe(g,JAR,M.clay,9+i*.75,0,161.5,1.2);
    for(const x of[-16,16])for(const z of[140,158]){cyl(g,.07,.1,2.6,M.wood,x,1.3,z);ball(g,.18,ember,x,2.75,z)}
    const hostTalk=lines(host,['کاروانسرادار: خوش آمدی! اتاق و آب و علوفه حاضر است.','کاروانسرادار: مسافرِ عاقل خرجِ راه را پیش از حرکت می‌شمارد.','کاروانسرادار: از راهِ شوش تا سارد هزار فرسنگ است و هر منزل یک خرج.']),
      guest=lines(sit[0],['مسافر: از همدان می‌آیم؛ اسبم خسته است و کیسه‌ام سبک.','مسافر: شبی کنارِ آتش، بی‌خرج‌ترین خوشیِ دنیاست.','مسافر: بازرگانی گفت سودِ کم و پیوسته بهتر از قمارِ بزرگ است.']);
    sites.push({x:0,z:149,far:75,group:g,update(dt){P.update(dt);camp.update(dt)},
      action:w=>near(w,5,143,2.4)?{who:'host',label:'حرف با کاروانسرادار',line:hostTalk}:near(w,cx,cz,4)?{who:'guest',label:'کنارِ آتش گپ بزن',line:guest}:null});
  }
  // تابلوی خانهٔ بافنده
  {const g=new THREE.Group();g.position.set(-9.2,0,88);scene.add(g);add(g,new THREE.PlaneGeometry(1.7,2.4),rugA,-.35,3.1,1.9,0,Math.PI/2);cyl(g,.04,.04,2,M.wood,-.3,4.35,1.9,Math.PI/2);lathe(g,JAR,M.clay,0,0,-1.6,1.3)}

  let keep={};
  return{
    // دکمهٔ کنشِ بیرون
    near(w){for(const s of sites)if(s.group.visible){const a=s.action(w);if(a)return a}return null},
    open(name){if(name==='treasury'){if(keep.treasury?.level!==(info().treasure||0))keep.treasury=null;return keep.treasury||(keep.treasury=treasury())}return keep[name]||(keep[name]=house())},
    update(dt,eye){for(const s of sites){const on=Math.hypot(eye.x-s.x,eye.z-s.z)<s.far;s.group.visible=on;if(on)s.update(dt)}}};
}
