import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// دنیای بیرونِ دیوارِ کاخ: شهر، بازار، کشتزار، رود، کاروانسرا، آتشکده و پردیس
import * as THREE from 'three';
export function makeWorld({renderer,scene}){
  const tl=new THREE.TextureLoader(),aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const tex=(f,srgb)=>{const t=tl.load('alley/'+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  const PER={cobble:2.4*1.25,ashlar:2*1.25,brick:1.6*1.25,plaster:3*1.25,wood:1.2*1.25,clay:.9,clothred:1.4,clothblue:1.4,burlap:.9,bread:.6,glaze:1.75};
  const M={};
  for(const n in PER){const s=n==='clothblue'?'clothred':n;M[n]=new THREE.MeshStandardMaterial({map:tex(n+'_c.jpg',true),normalMap:tex(s+'_n.jpg'),roughnessMap:tex(s+'_r.jpg'),roughness:1,side:n.startsWith('cloth')?THREE.DoubleSide:THREE.FrontSide})}
  const flat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.9,...o});
  M.dark=flat(0x2b1a12);M.leaf=flat(0x3f6b33,{flatShading:true});M.grass=flat(0x6f8a3a);M.water=flat(0x2b7f93,{roughness:.12,metalness:.45});M.fire=new THREE.MeshBasicMaterial({color:0xffa22e});
  // بافت با اندازهٔ واقعی روی همهٔ وجه‌ها تکرار می‌شود
  function worldUV(geo,m){const k=Object.keys(M).find(n=>M[n]===m),per=PER[k]||2,p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
      const[u,v]=ay>ax&&ay>az?[p.getX(i),p.getZ(i)]:ax>az?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)];uv.setXY(i,u/per,v/per)}return geo}
  const add=(geo,m,x,y,z,p,cast=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=cast;q.receiveShadow=true;p.add(q);return q};
  const box=(w,h,d,m,x,y,z,p,cast=true)=>add(worldUV(new THREE.BoxGeometry(w,h,d),m),m,x,y,z,p,cast);
  const cyl=(a,b,h,m,x,y,z,p,n=14)=>add(new THREE.CylinderGeometry(a,b,h,n),m,x,y,z,p);
  const lathe=(pts,m,x,y,z,p,k=1)=>add(new THREE.LatheGeometry(pts.map(([r,h])=>new THREE.Vector2(r*k,h*k)),18),m,x,y,z,p);
  const grp=(x,z,p,ry=0)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;p.add(g);return g};
  const jar=(x,z,p,k=1)=>lathe([[0,0],[.25,.02],[.42,.35],[.36,.7],[.16,.88],[.22,1.02]],M.clay,x,0,z,p,k);
  // سرو: شاخه‌های سوزنیِ رو به بالا دورِ یک تنهٔ دوکی‌شکل
  let cypG=null,cypIn,cypMat,cypDark;
  const cypressParts=()=>{if(cypG)return;const tex=new THREE.TextureLoader().load('alley/pine.png');tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const prof=t=>.155*Math.pow(Math.sin(Math.PI*Math.min(1,t*.86+.1)),.75)*(t>.8?1-(t-.8)*3.2:1),cards=[];
    for(let i=0;i<170;i++){const t=.03+.9*(i/170),a=i*2.4,r=prof(t),q=new THREE.PlaneGeometry(.17,.085);q.translate(.075,0,0);q.rotateX((i%5-2)*.35);q.rotateZ(1.15+(i%7)*.05);q.rotateY(a);q.translate(Math.cos(a)*r*.62,t-.02,-Math.sin(a)*r*.62);
      const p=q.attributes.position,n=q.attributes.normal;for(let k=0;k<p.count;k++){const v=new THREE.Vector3(p.getX(k),.06,p.getZ(k)).normalize();n.setXYZ(k,v.x,v.y,v.z)}cards.push(q)}
    cypG=mergeGeometries(cards);cypIn=new THREE.LatheGeometry(Array.from({length:12},(_,i)=>new THREE.Vector2(Math.max(.001,prof(i/11)*.66),i/11*.96)),9);
    cypMat=new THREE.MeshStandardMaterial({map:tex,alphaTest:.28,side:THREE.DoubleSide,color:0xb4c6a0,emissive:0x0a1606,roughness:.9});
    cypMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))};
    cypDark=new THREE.MeshStandardMaterial({color:0x1f3318,roughness:1})};
  const cypress=(x,z,h,p)=>{cypressParts();cyl(.14,.2,1,M.wood,x,.5,z,p,6);const g=new THREE.Group();g.position.set(x,.7,z);g.scale.setScalar(h);g.rotation.y=x*1.7+z;
    for(const[geo,mat]of[[cypG,cypMat],[cypIn,cypDark]]){const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;g.add(m)}p.add(g);return g};
  const paving=(x0,x1,z0,z1,p,m=M.cobble,y=.05)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);worldUV(g,m);return add(g,m,(x0+x1)/2,y,(z0+z1)/2,p,false)};

  /* خانه: ازارهٔ سنگی، دیوارِ کاهگلی یا آجری، درِ چوبی، پنجرهٔ مشبک، تیرِ بام و کنگره. درِ خانه رو به +z */
  function house(x,z,ry,p,o={}){const{w=7,d=6,h=4.4,m=M.plaster,awn}=o,g=grp(x,z,p,ry);
    box(w,h,d,m,0,h/2,0,g);box(w+.3,.9,d+.3,M.ashlar,0,.45,0,g);box(w+.35,.22,d+.35,M.ashlar,0,h,0,g);
    for(let i=-w/2+.6;i<w/2-.3;i+=.9){const b=cyl(.11,.11,.6,M.wood,i,h-.45,d/2+.2,g,7);b.rotation.x=Math.PI/2}
    for(let i=-w/2+.5;i<w/2-.2;i+=1.15)for(const k of[d/2-.15,-d/2+.15]){box(.7,.3,.3,m,i,h+.26,k,g);box(.4,.3,.3,m,i,h+.55,k,g)}
    box(1.5,2.75,.12,M.wood,0,1.38,d/2+.04,g);for(const s of[-.85,.85])box(.2,2.9,.22,M.wood,s,1.45,d/2+.06,g);box(2.1,.25,.3,M.wood,0,2.95,d/2+.08,g);box(2,.16,.7,M.ashlar,0,.08,d/2+.45,g);
    for(const s of[-1,1]){const X=s*w*.32;box(1.1,1.2,.08,M.dark,X,2.55,d/2+.02,g);for(let k=-.36;k<=.36;k+=.24)box(.05,1.2,.08,M.wood,X+k,2.55,d/2+.08,g);box(1.1,.06,.08,M.wood,X,2.55,d/2+.09,g);box(1.35,.16,.25,M.ashlar,X,1.9,d/2+.08,g);box(1.35,.18,.2,M.wood,X,3.2,d/2+.06,g)}
    if(awn){const a=box(w*.75,.08,1.8,awn,0,3.55,d/2+.9,g);a.rotation.x=.28;for(const s of[-1,1])cyl(.07,.07,3.3,M.wood,s*w*.36,1.65,d/2+1.65,g,7)}
    jar(w/2-.6,d/2+.55,g,.9);return g}
  function stall(x,z,ry,p,cloth,goods){const g=grp(x,z,p,ry);box(3.6,.14,1.7,M.wood,0,1.15,0,g);for(const a of[-1.65,1.65]){for(const b of[-.7,.7])box(.14,1.1,.14,M.wood,a,.55,b,g);cyl(.07,.07,3.4,M.wood,a,1.7,-.95,g,7)}
    const c=box(4.2,.06,2.8,cloth,0,3.3,.15,g);c.rotation.x=.2;for(let i=-4;i<=4;i++)box(.34,.32,.04,cloth,i*.46,2.9,1.52,g);
    for(let i=0;i<14;i++){const X=-1.5+(i%7)*.5,Z=-.35+Math.floor(i/7)*.65;
      if(goods==='jar')jar(X,Z,g,.45).position.y=1.22;else if(goods==='bread')lathe([[0,0],[.22,.02],[.24,.08],[.14,.13],[0,.14]],M.bread,X,1.22+(i%3)*.05,Z,g);
      else if(goods==='cloth')box(.42,.2,.55,i%2?M.clothred:M.clothblue,X,1.33,Z,g);else{lathe([[0,0],[.2,0],[.26,.22],[.22,.24]],M.burlap,X,1.22,Z,g);const s=add(new THREE.SphereGeometry(.18,10,6),flat([0xc0392b,0xd98a1c,0x6b8e23,0x7a3b69][i%4]),X,1.45,Z,g);s.scale.y=.45}}
    for(const s of[-2.3,2.3]){lathe([[0,0],[.42,0],[.5,.35],[.4,.7],[.18,.86],[.26,.98]],M.burlap,s,0,.1,g)}return g}

  /* ---------- شهر، دو طرفِ راهِ شاهی ---------- */
  const town=g=>{paving(-5,5,92,120,g);
    const H=[[-13,88,Math.PI/2],[-13,98,Math.PI/2,M.brick],[-13,108,Math.PI/2],[13,93,-Math.PI/2,M.brick],[13,103,-Math.PI/2],
      [-25,86,0],[-36,87,0,M.brick],[-25,101,Math.PI],[-36,100,Math.PI],[-50,72,Math.PI/2,M.brick],[-42,61,Math.PI/2],[-30,58,0],[25,100,Math.PI],[36,99,Math.PI,M.brick],[48,90,-Math.PI/2],[48,62,-Math.PI/2,M.brick]];
    H.forEach(([x,z,r,m],i)=>house(x,z,r,g,{m:m||M.plaster,h:4.2+(i%3)*.5,awn:i%3===0?(i%2?M.clothblue:M.clothred):null}));
    paving(-36,-5,90,97,g);for(const[x,z]of[[-8,80],[8,88],[-30,94],[30,93]])cypress(x,z,6,g)};
  const bazaar=g=>{paving(5,44,55,87,g);
    const kinds=['bread','jar','cloth','fruit'];for(let i=0;i<4;i++){stall(13+i*8.4,60,0,g,i%2?M.clothblue:M.clothred,kinds[i]);stall(13+i*8.4,82,Math.PI,g,i%2?M.clothred:M.clothblue,kinds[(i+2)%4])}
    for(const x of[9,42])for(const z of[57,85]){box(.6,3.6,.6,M.ashlar,x,1.8,z,g);add(new THREE.SphereGeometry(.22,8,6),M.fire,x,3.8,z,g,false)}};

  /* ---------- بیرونِ شهر؛ همیشه هست ---------- */
  const land=new THREE.Group();scene.add(land);
  // رود و پل
  
  for(let i=0;i<=8;i++){const x=76+i*1.75,y=.18+Math.sin(i/8*Math.PI)*1.3;box(1.8,.34,6.4,M.wood,x,y,71,land);for(const z of[68,74]){box(.18,1.1,.18,M.wood,x,y+.7,z,land);box(1.8,.14,.16,M.wood,x,y+1.2,z,land)}}
  paving(44,76,68.5,73.5,land);paving(90,120,68.5,73.5,land);
  // کاروانسرا: حیاطِ چهارگوش با ایوان‌های طاق‌دار، سرِ راهِ شاهی
  paving(-5,5,120,132,land);paving(-18,18,132,166,land,M.ashlar,.04);
  const arcade=(x,z,ry,n)=>{const g=grp(x,z,land,ry),L=n*4.4;box(L,5.2,.8,M.brick,0,2.6,-2.4,g);box(L+.4,.5,3.6,M.ashlar,0,5.3,-.9,g);
    for(let i=0;i<=n;i++)box(.8,3.4,.8,M.brick,-L/2+i*4.4,1.7,.4,g);for(let i=0;i<n;i++){const X=-L/2+2.2+i*4.4;const a=add(worldUV(new THREE.TorusGeometry(1.8,.38,8,16,Math.PI),M.brick),M.brick,X,3.1,.4,g);a.scale.y=.95}box(L,.7,.8,M.brick,0,5,.4,g)};
  arcade(-20,149,Math.PI/2,7);arcade(20,149,-Math.PI/2,7);arcade(0,168,Math.PI,8);for(const s of[-1,1]){arcade(s*13,132,0,2)}
  cyl(2.2,2.4,1,M.ashlar,0,.5,149,land,20);cyl(1.9,1.9,.1,M.water,0,1.02,149,land,20);for(let i=0;i<8;i++)jar(-15+i*.9,163,land,.8+(i%3)*.2);
  // آتشکده روی تپهٔ پله‌پله
  const HILL={x:-92,z:-42};const hg=grp(HILL.x,HILL.z,land);
  for(let i=0;i<3;i++)box(34-i*7,2,34-i*7,i===2?M.ashlar:M.brick,0,1+i*2,0,hg);
  for(let i=0;i<20;i++){const h=(i+1)*.3;box(6,h,.75,M.ashlar,0,h/2,24.6-i*.72-.36,hg)}
  for(const a of[-4,4])for(const b of[-4,4])box(1.8,6,1.8,M.ashlar,a,9,b,hg);for(const[x,z,w,d]of[[0,-4,9.8,1.8],[0,4,9.8,1.8],[-4,0,1.8,6.2],[4,0,1.8,6.2]])box(w,1.2,d,M.brick,x,12.6,z,hg);
  const dome=add(worldUV(new THREE.SphereGeometry(5,24,12,0,Math.PI*2,0,Math.PI/2),M.brick),M.brick,0,13.2,0,hg);dome.scale.y=.75;
  lathe([[0,0],[.9,0],[.5,.5],[.45,1.3],[1.1,1.7],[1.1,1.9],[0,1.9]],M.ashlar,0,6,0,hg);const flame=add(new THREE.ConeGeometry(.55,1.6,10),M.fire,0,8.7,0,hg,false);
  paving(-95,-89,-17.4,20,land);paving(-95,-52,20,26,land);
  // پردیس: باغِ دیواردار با جوی آب، آن سوی رود
  const pg=grp(112,30,land);paving(-18,18,-24,24,pg,M.grass,.04);paving(-1.4,1.4,-23,23,pg,M.water,.08);paving(-17,17,-1.4,1.4,pg,M.water,.09);
  for(const[x,z,w,d]of[[0,-24,36,1],[-18,-15,1,18],[-18,15,1,18],[18,0,1,48],[0,24,36,1]]){box(w,2.4,d,M.plaster,x,1.2,z,pg);box(w+.3,.3,d+.3,M.ashlar,x,2.5,z,pg)}
  for(let z=-20;z<=20;z+=5)for(const x of[-5,5])if(Math.abs(z)>2)cypress(x,z,6.5,pg);
  for(let i=0;i<260;i++){const x=(Math.random()<.5?-1:1)*(7+Math.random()*9),z=-22+Math.random()*44;add(new THREE.SphereGeometry(.14,6,4),flat([0xe8566d,0xffc94a,0xf2f0ff,0xa95bd1][i%4]),x,.2,z,pg,false)}
  paving(90,94,30,71,land);
  const rect=(x,z,w,d)=>[x-w/2,x+w/2,z-d/2,z+d/2];
  const walls=[[78,88,-200,67.5],[78,88,74.5,200], // رود
    rect(-92,-59,34,34),rect(-109,-42,0.1,34),[-109,-95,-59,-25],[-89,-75,-59,-25], // تپه جز پلکان
    [-20,-12,133,166],[12,20,133,166],[-18,18,164,170],rect(0,149,5,5),rect(HILL.x,HILL.z,2.8,2.8),
    [93.5,94.5,5.5,24],[93.5,94.5,36,54.5],[129,131,6,54],[94,130,5.5,6.5],[94,130,53.5,54.5]];
  const townWalls=[[-13,88,6,7],[-13,98,6,7],[-13,108,6,7],[13,93,6,7],[13,103,6,7],[-25,86,7,6],[-36,87,7,6],[-25,101,7,6],[-36,100,7,6],[-50,72,6,7],[-42,61,6,7],[-30,58,7,6],[25,100,7,6],[36,99,7,6],[48,90,6,7],[48,62,6,7]].map(a=>rect(a[0],a[1],a[2]+.4,a[3]+.4));
  const stallWalls=[];for(let i=0;i<4;i++)for(const z of[60,82])stallWalls.push(rect(13+i*8.4,z,5.2,2));
  /* ارتفاعِ زمین: پلکان و سکوی آتشکده، و کمانِ پل */
  function floor(x,z){const hx=x-HILL.x,hz=z-HILL.z;
    if(Math.abs(hx)<3&&hz>10&&hz<24.6)return Math.min(6,Math.max(0,(24.6-hz)/.72*.3));
    if(Math.abs(hx)<9.9&&Math.abs(hz)<=10.1)return 6;
    if(x>75&&x<91&&z>68&&z<74)return .35+Math.sin(Math.min(1,Math.max(0,(x-76)/14))*Math.PI)*1.3;return 0}
  const PLACES=[['بازار شهر',25,71,22],['کوچهٔ نانوا',-20,70,15],['شهر',-24,95,20],['کشتزار',-70,68,18],['کاروانسرا',0,149,26],['آتشکدهٔ بلندی',-92,-42,26],['پردیس',112,30,30],['پلِ رود',83,71,12],['کاخ',0,-8,30]];
  return{M,house,stall,jar,cypress,paving,box,town,bazaar,land,flame,walls,townWalls,stallWalls,floor,PLACES,HILL}}
