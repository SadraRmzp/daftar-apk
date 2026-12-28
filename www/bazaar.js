// بازار: هشت دکان با صاحب و جنسِ خودش، مشتری‌هایی که چانه می‌زنند، و صدای چکشِ آهنگر
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const SCALE=1.25,TOP=1.22;
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.85,...o});

export function makeBazaar(stageGroup,W){
  const M=W.M,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  const iron=std(0x55565c,{metalness:.7,roughness:.42}),steel=std(0xb9bcc4,{metalness:.85,roughness:.28}),gold=std(0xe2ab3c,{metalness:.85,roughness:.28}),
    brass=std(0xb98a3a,{metalness:.7,roughness:.4}),leather=std(0x6b4020),ember=new THREE.MeshBasicMaterial({color:0xff7a1e});
  const dyes=[0xa5262c,0x22557f,0xd09a2b,0x4c7a3a,0x6c3b7c,0xd8cfb6].map(c=>std(c,{side:THREE.DoubleSide}));
  const add=(g,geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.castShadow=q.receiveShadow=true;g.add(q);return q};
  const box=(g,w,h,d,m,x,y,z,...r)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z,...r);
  const cyl=(g,a,b,h,m,x,y,z,...r)=>add(g,new THREE.CylinderGeometry(a,b,h,10),m,x,y,z,...r);
  const ball=(g,r,m,x,y,z)=>add(g,new THREE.SphereGeometry(r,8,6),m,x,y,z);
  const ring=(g,R,r,m,x,y,z,...q)=>add(g,new THREE.TorusGeometry(R,r,6,18),m,x,y,z,...q);
  const lathe=(g,pts,m,x,y,z,k=1)=>add(g,new THREE.LatheGeometry(pts.map(([r,h])=>new THREE.Vector2(r*k,h*k)),14),m,x,y,z);
  const rod=g=>cyl(g,.04,.04,3.4,M.wood,0,2.72,-.95,0,0,Math.PI/2);
  const basket=(g,x,y,z,k=1)=>lathe(g,[[0,0],[.22,0],[.3,.2],[.27,.22],[.2,.06],[0,.06]],M.burlap,x,y,z,k);
  const pile=(g,m,x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=i*2.4,d=.17*Math.sqrt(i/n);ball(g,r,m,x+Math.cos(a)*d,y+(1-i/n)*.13,z+Math.sin(a)*d)}};

  const rug=(()=>{const c=document.createElement('canvas');c.width=128;c.height=192;const g=c.getContext('2d');
    for(const[i,col]of['#7a1d1d','#d9b45a','#1f3f6b','#d9b45a','#7a1d1d'].entries()){g.fillStyle=col;const p=i*9;g.fillRect(p,p,128-2*p,192-2*p)}
    g.fillStyle='#e8d9ae';for(let y=56;y<150;y+=24)for(let x=46;x<90;x+=20){g.beginPath();g.moveTo(x,y-9);g.lineTo(x+8,y);g.lineTo(x,y+9);g.lineTo(x-8,y);g.fill()}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return std(0xffffff,{map:t,side:THREE.DoubleSide})})();

  const GOODS={
    baker(g){for(let i=0;i<22;i++)lathe(g,[[0,0],[.2,.01],[.23,.05],[.12,.09],[0,.1]],M.bread,-1.45+(i%6)*.56,TOP+Math.floor(i/12)*.09,-.45+(Math.floor(i/6)%2)*.6);basket(g,1.5,TOP,.45,1.2);pile(g,M.bread,1.5,TOP+.15,.45,.11,6)},
    smith(g){ // سندان روی میزِ کار، شمشیر و سپرِ آویخته، کوره
      box(g,.42,.1,.3,iron,0,TOP+.05,-.5);box(g,.2,.14,.18,iron,0,TOP+.17,-.5);box(g,.7,.13,.28,iron,.05,TOP+.3,-.5);cyl(g,.01,.09,.3,iron,.54,TOP+.3,-.5,0,0,-Math.PI/2);
      rod(g);for(let i=0;i<5;i++){const x=-1.4+i*.34;box(g,.08,.95,.025,steel,x,2.02,-.95);box(g,.26,.05,.06,brass,x,2.52,-.95);cyl(g,.03,.03,.18,leather,x,2.63,-.95)}
      for(const x of[.65,1.3]){cyl(g,.3,.3,.06,leather,x,2.25,-.95,Math.PI/2);ball(g,.09,brass,x,2.25,-.9)}
      for(let i=0;i<4;i++){cyl(g,.025,.025,.55,M.wood,-1.3+i*.24,TOP+.03,.35,Math.PI/2);box(g,.18,.09,.09,iron,-1.3+i*.24,TOP+.05,.62)}
      box(g,1,.9,1,M.ashlar,-2.75,.45,-1.5);box(g,.62,.08,.62,ember,-2.75,.93,-1.5);box(g,1,1.1,.3,M.ashlar,-2.75,1.45,-1.95);cyl(g,.18,.28,1.7,M.ashlar,-2.75,2.8,-1.95)},
    clothier(g){for(let i=0;i<10;i++)cyl(g,.13,.13,.95,dyes[i%6],-1.35+(i%5)*.68,TOP+.13+Math.floor(i/5)*.23,-.1+(i>4?-.1:0),Math.PI/2);
      rod(g);for(let i=0;i<5;i++){const p=new THREE.PlaneGeometry(.56,1.35,8,1),q=p.attributes.position;for(let k=0;k<q.count;k++)q.setZ(k,Math.sin(q.getX(k)*26)*.035);p.computeVertexNormals();add(g,p,dyes[(i*2+1)%6],-1.36+i*.68,2.03,-.95)}},
    potter(g){const shapes=[[[0,0],[.2,.02],[.3,.28],[.25,.55],[.11,.68],[.16,.8]],[[0,0],[.16,.02],[.3,.14],[.33,.24],[.27,.26],[0,.1]],[[0,0],[.11,.01],[.2,.2],[.1,.42],[.07,.6],[.11,.66]]];
      for(let i=0;i<12;i++)lathe(g,shapes[i%3],M.clay,-1.4+(i%6)*.56,TOP,i<6?-.45:.3,.8);for(let i=0;i<9;i++)lathe(g,shapes[(i*2)%3],M.clay,-1.6+i*.4,.06,1.25+(i%2)*.25,1+(i%3)*.2)},
    attar(g){const spice=[0xb8341f,0xd9a21b,0x7a4a22,0x6f7f2a,0xc56a1c,0x3b2b20,0xcaa56a,0x8f2440].map(c=>std(c,{roughness:1}));
      for(let i=0;i<10;i++){const x=-1.4+(i%5)*.7,z=i<5?-.4:.38;lathe(g,[[0,0],[.14,0],[.27,.13],[.24,.14],[0,.08]],brass,x,TOP,z);add(g,new THREE.ConeGeometry(.21,.26,12),spice[i%8],x,TOP+.23,z)}
      rod(g);const herb=std(0x66753a,{flatShading:true});for(let i=0;i<9;i++){const x=-1.4+i*.35;add(g,new THREE.ConeGeometry(.13,.5,6),herb,x,2.4,-.95,Math.PI);cyl(g,.015,.015,.1,leather,x,2.69,-.95)}},
    gold(g){box(g,3.2,.06,1.2,dyes[4],0,TOP+.03,0);for(let i=0;i<14;i++)ring(g,.07,.017,gold,-1.4+(i%7)*.22,TOP+.09,.1+Math.floor(i/7)*.22,Math.PI/2);
      for(let i=0;i<5;i++)lathe(g,[[0,0],[.1,0],[.03,.05],[.03,.14],[.12,.22],[.14,.34],[.12,.34],[0,.22]],i%2?gold:steel,.35+i*.27,TOP+.06,-.3);
      for(let i=0;i<3;i++){box(g,.4,.34,.05,leather,-1.25+i*.45,TOP+.22,-.42,-.3);ring(g,.13,.022,gold,-1.25+i*.45,TOP+.25,-.37,-.3)}
      cyl(g,.02,.03,.6,brass,1.45,TOP+.36,.3);box(g,.6,.03,.03,brass,1.45,TOP+.66,.3);for(const s of[-.28,.28]){cyl(g,.004,.004,.26,brass,1.45+s,TOP+.52,.3);cyl(g,.11,.07,.04,brass,1.45+s,TOP+.38,.3)}},
    seller(g){const fr=[0xb3221f,0xdb8a17,0x7a9a2a,0x6a2a5c,0xe0b52a].map(c=>std(c,{roughness:.55}));
      for(let i=0;i<8;i++){const x=-1.3+(i%4)*.86,z=i<4?-.4:.36;basket(g,x,TOP,z,1.15);pile(g,fr[i%5],x,TOP+.17,z,.085,10)}
      for(let i=0;i<4;i++){const x=-1.4+i*.9;basket(g,x,.06,1.35,1.6);pile(g,fr[(i+2)%5],x,.3,1.35,.12,9)}},
    rugs(g){rod(g);for(const x of[-1.05,.15,1.2])add(g,new THREE.PlaneGeometry(1,1.5),rug,x,1.98,-.93);
      for(let i=0;i<5;i++)cyl(g,.15,.15,1.3,rug,-1.3+(i%3)*1.25,TOP+.15+(i>2?.27:0),0,Math.PI/2);add(g,new THREE.PlaneGeometry(1.6,1.1),rug,0,.09,1.55,-Math.PI/2,0,Math.PI/2)},
  };

  // [جنس، صاحب، حرکتِ پایه، مشتری، جمله‌ها]
  const SHOPS=[
    ['baker','baker_hq','work',null,['نانوا: نانِ سنگک داغ است سرورم!','نانوا: خرجِ نان را هر روز بنویس؛ آخرِ ماه عددش تو را شگفت‌زده می‌کند.']],
    ['smith','smith','idle','mede',['آهنگر: آهن را تا داغ است می‌کوبند، بدهی را تا کوچک است.','آهنگر: این شمشیر را سه روز است می‌سازم. کارِ خوب صبر می‌خواهد.']],
    ['clothier','clothier','idle','shopper',['بزاز: ابریشمِ ارغوانی، تازه با کاروان رسیده!','بزاز: قیمتِ آخر را می‌گویی؟ اول بگو چقدر کنار گذاشته‌ای.']],
    ['potter','potter','work',null,['کوزه‌گر: کوزه‌ای که ترک دارد آب نگه نمی‌دارد؛ جیبِ سوراخ هم پول.','کوزه‌گر: این خمره برای پس‌اندازِ سکه جان می‌دهد.']],
    ['attar','attar','idle',null,['عطار: زعفرانِ قائنات و دارچینِ هند دارم.','عطار: درمانِ دلشورهٔ قسط؟ اول تاریخش را جایی بنویس.']],
    ['gold','gold','work','noble_hq',['زرگر: زر را روزِ تنگی می‌فروشند، نه روزِ هوس.','زرگر: ترازوی من دقیق است؛ دفترِ تو هم دقیق باشد.']],
    ['seller','seller','idle','woman_hq',['میوه‌فروش: انارِ ساوه، سیبِ دماوند!','میوه‌فروش: کمتر بخر و تازه بخر؛ چیزی دور نریز.']],
    ['rugs','lady','idle',null,['قالی‌فروش: هر گره‌اش یک روز کار است؛ دارایی هم گره‌گره جمع می‌شود.','قالی‌فروش: قالیِ خوب سال‌ها می‌ماند.']],
  ];

  const root=new THREE.Group();root.userData.dynamic=1;stageGroup.add(root);
  const loader=new GLTFLoader(),cache={},model=n=>cache[n]||(cache[n]=loader.loadAsync('models/'+n+'.glb'));
  const people=[],shops=[];
  function person(name,x,z,ry,base){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;root.add(g);
    const p={g,acts:null,base,cur:base,left:0,say(s=4){p.left=s},ready:null};
    p.ready=model(name).then(src=>{const m=clone(src.scene);m.scale.setScalar(SCALE);m.traverse(o=>{if(!o.isMesh)return;o.castShadow=o.receiveShadow=true;o.frustumCulled=false});g.add(m);
      p.m=m;p.mixer=new THREE.AnimationMixer(m);p.acts={};for(const c of src.animations)p.acts[c.name]=p.mixer.clipAction(c);if(!p.acts[p.base])p.base=p.cur='idle';
      const a=p.acts[p.cur];a.time=Math.random()*a.getClip().duration;a.play()}).catch(e=>console.warn(name,e));
    people.push(p);return p}

  let smith=null;
  SHOPS.forEach(([goods,owner,base,buyer,lines],i)=>{const x=13+(i%4)*8.4,back=i>3,z=back?82:60,dir=back?-1:1;
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=back?Math.PI:0;stageGroup.add(g);GOODS[goods](g);
    const o=person(owner,x,z-dir*(goods==='smith'?1.12:1.35),back?Math.PI:0,base),c=buyer&&person(buyer,x+.7*dir,z+dir*2.3,back?.25:Math.PI-.25,'idle');
    shops.push({x,z,o,c,lines,n:0,t:2+Math.random()*6,turn:0});if(goods==='smith')smith={p:o,x,z:z-.5*dir,dir,t:0}});

  /* ---------- چکش زدنِ آهنگر ---------- */
  const sparkG=new THREE.BufferGeometry(),N=26,sp=new Float32Array(N*3),sv=[];for(let i=0;i<N;i++)sv.push(V());sparkG.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const sparks=new THREE.Points(sparkG,new THREE.PointsMaterial({color:0xffc04a,size:.07,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.visible=false;sparks.frustumCulled=false;root.add(sparks);
  let sparkLife=0;
  const q=new THREE.Quaternion(),qp=new THREE.Quaternion(),axis=V();
  // چرخشِ استخوان دورِ محورِ پهلو به پهلوی خودِ آدم
  const swing=(bone,ang)=>{bone.parent.getWorldQuaternion(qp);q.setFromAxisAngle(axis,ang);bone.quaternion.premultiply(qp.clone().invert().multiply(q).multiply(qp));bone.updateWorldMatrix(false,true)};
  function hammer(dt){const s=smith,p=s.p;if(!p.m||p.cur!=='idle')return;
    if(!s.arm){s.arm=['UpperArm','Forearm','Hand'].map(n=>p.m.getObjectByName('Bip01_R_'+n));if(s.arm.some(b=>!b))return}
    const before=(s.t%1.1)/1.1;s.t+=dt;const u=(s.t%1.1)/1.1,lift=u<.7?Math.sin(u/.7*Math.PI/2):1-Math.pow((u-.7)/.3,2);
    p.g.getWorldQuaternion(q);axis.set(1,0,0).applyQuaternion(q);p.g.updateMatrixWorld(true);
    swing(s.arm[0],-(.35+.3*lift));swing(s.arm[1],-(.75+.85*lift));
    if(!s.tool){const h=new THREE.Group(),at=s.arm[2].getWorldPosition(V()),f=V(0,0,1).applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion()));
      h.position.copy(at).addScaledVector(f,.16);root.worldToLocal(h.position);h.rotation.y=p.g.rotation.y;cyl(h,.025,.025,.42,M.wood,0,0,0,Math.PI/2);box(h,.1,.2,.11,iron,0,0,.2);root.add(h);root.updateMatrixWorld(true);s.arm[2].attach(h);s.tool=h}
    if(before>u){sparkLife=.45;const ax=s.x,az=s.z;for(let i=0;i<N;i++){sp.set([ax,TOP+.4,az],i*3);sv[i].set((Math.random()-.5)*2.6,Math.random()*2.2,(Math.random()-.5)*2.6)}clank()}}

  /* ---------- صدا (ساختگی، بدونِ فایل) ---------- */
  let ac=null,hum=null,vol=0,humVol=0;
  addEventListener('pointerdown',()=>{if(ac){ac.state==='suspended'&&ac.resume();return}try{ac=new AudioContext()}catch(e){return}
    const len=ac.sampleRate*4,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);let l=0,env=0;
    for(let i=0;i<len;i++){if(i%3000===0)env=.3+Math.random()*.7;l+=(Math.random()*2-1-l)*.09;d[i]=l*env}
    const src=ac.createBufferSource(),f=ac.createBiquadFilter();src.buffer=buf;src.loop=true;f.type='bandpass';f.frequency.value=480;f.Q.value=.8;hum=ac.createGain();hum.gain.value=0;src.connect(f).connect(hum).connect(ac.destination);src.start()});
  function clank(){if(!ac||vol<.005||document.hidden)return;const t=ac.currentTime;for(const[f,a,d]of[[1870,.5,.35],[2930,.3,.22],[4410,.18,.12]]){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f*(.98+Math.random()*.04);g.gain.setValueAtTime(a*vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}}

  const pose=(p,dt)=>{if(!p.acts)return;p.left=Math.max(0,p.left-dt);const want=p.left>0&&p.acts.talk?'talk':p.base;if(want!==p.cur){p.acts[want].reset().play();p.acts[p.cur].crossFadeTo(p.acts[want],.4,false);p.cur=want}p.mixer.update(dt)};

  // شب: دکان‌ها تعطیل؛ فقط نانوا بیدار است تا خمیرِ صبح را ور بیاورد
  let closed=false;
  return{shops,
    night(on){if(on===closed)return;closed=on;shops.forEach((s,i)=>{s.o.g.visible=!on||i===0;if(s.c)s.c.g.visible=!on})},
    near(x,z){if(!stageGroup.visible)return null;const s=shops.find(s=>s.o.g.visible&&Math.hypot(s.x-x,s.z-z)<3.6);return s&&{who:'shop',line:()=>{s.o.say(6);return s.lines[s.n++%s.lines.length]}}},
    // ear: جایی که شاه ایستاده (یا دوربین در نمای بالا)
    update(dt,eye){const d=stageGroup.visible?Math.hypot(eye.x-25,eye.z-71):1e9;root.visible=d<95;
      humVol+=((document.hidden?0:Math.max(0,1-d/48)*(closed?.05:.22))-humVol)*Math.min(1,dt*3);if(hum)hum.gain.value=humVol;
      vol=smith&&!closed?Math.max(0,1-(stageGroup.visible?Math.hypot(eye.x-smith.x,eye.z-smith.z):1e9)/34)*.35:0;
      if(!root.visible)return;
      // چانه‌زنی: فروشنده و مشتری نوبتی حرف می‌زنند
      for(const s of shops)if(s.c&&!closed&&(s.t-=dt)<0){const who=s.turn++%2?s.o:s.c;who.say(3.2);s.t=s.turn%6?3.4:9}
      for(const p of people)pose(p,dt);
      if(smith&&smith.p.g.visible)hammer(dt);
      sparks.visible=sparkLife>0;if(sparkLife>0){sparkLife-=dt;for(let i=0;i<N;i++){sv[i].y-=7*dt;sp[i*3]+=sv[i].x*dt;sp[i*3+1]+=sv[i].y*dt;sp[i*3+2]+=sv[i].z*dt}sparkG.attributes.position.needsUpdate=true}}}
}
