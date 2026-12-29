// منظره: کوه‌های صخره‌ای، رودِ شفاف با بسترِ سنگی، آبشار، کاج، علف و قلوه‌سنگ
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,rr=(a,b)=>a+R()*(b-a);
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let fx=x-i,fy=y-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  return(hash(i,j)*(1-fx)+hash(i+1,j)*fx)*(1-fy)+(hash(i,j+1)*(1-fx)+hash(i+1,j+1)*fx)*fy}
const fbm=(x,y,n=5)=>{let s=0,a=.5;for(let o=0;o<n;o++){s+=a*noise(x,y);x*=2.03;y*=2.03;a*=.5}return s};
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export const RIVER={x:83,half:5.2,z0:-168,z1:215};
export function height(x,z){
  const dx=Math.max(-145-x,0,x-145),dz=Math.max(-130-z,0,z-182),d=Math.hypot(dx,dz);
  let h=0;if(d>0){const r1=1-Math.abs(fbm(x*.016+3,z*.016+7)*2-1),r2=fbm(x*.05,z*.05,4);h=ss(4,95,d)*(12+70*r1*r1+22*r2)+ss(2,30,d)*7*r2}
  // دره‌ی رود؛ سرِ شمالی‌اش به دیوارِ آبشار می‌رسد
  const v=Math.abs(x-RIVER.x);
  if(z>RIVER.z0&&z<RIVER.z1){if(v<9)return-2.2;h*=ss(9,48,v)}
  else if(z<=RIVER.z0&&v<30)h=Math.max(h,(34+8*noise(x*.2,z*.2))*(1-ss(16,30,v))*ss(0,7,RIVER.z0-z));
  return h}
export function makeNature({renderer,scene,ground,sunDir}){
  const tl=new THREE.TextureLoader(),aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const tex=(f,srgb,rep)=>{const t=tl.load('alley/'+f);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.repeat.set(...rep);return t};
  const root=new THREE.Group();scene.add(root);const time={value:0};
  const rockC=tex('rock_c.jpg',true),rockN=tex('rock_n.jpg');
  /* ---------- کوه: بافتِ سنگ از سه جهت، رنگ بر پایهٔ شیب و بلندی ---------- */
  const geo=new THREE.RingGeometry(120,436,220,58);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=height(x,z);p.setY(i,h<=0&&h>-1?-.3:h)}
  geo.computeVertexNormals();
  const col=[],n=geo.attributes.normal,c=new THREE.Color(),rock=new THREE.Color(0xaaa49c),red=new THREE.Color(0xb59072),grass=new THREE.Color(0x66793a),soil=new THREE.Color(0xa88a62),snow=new THREE.Color(0xf2f4f8);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),flat=n.getY(i);
    c.copy(rock).lerp(red,ss(.4,.65,fbm(x*.02,z*.02,3)));
    c.lerp(grass,ss(.72,.9,flat)*(1-ss(22,40,y)));c.lerp(soil,1-ss(.5,4,y));c.lerp(snow,ss(52,66,y+fbm(x*.1,z*.1,3)*16)*ss(.45,.7,flat));col.push(c.r,c.g,c.b)}
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const rockMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});
  rockMat.onBeforeCompile=s=>{s.uniforms.rockC={value:rockC};s.uniforms.rockN={value:rockN};
    s.vertexShader='varying vec3 wP;varying vec3 wN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;wN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader='uniform sampler2D rockC,rockN;varying vec3 wP;varying vec3 wN;\nvec3 tri(sampler2D t,float k){vec3 b=pow(abs(wN),vec3(4.));b/=b.x+b.y+b.z;return texture2D(t,wP.zy*k).rgb*b.x+texture2D(t,wP.xz*k).rgb*b.y+texture2D(t,wP.xy*k).rgb*b.z;}\n'+s.fragmentShader
      .replace('#include <map_fragment>','vec3 det=tri(rockC,.055)*2.4,far=tri(rockC,.013)*2.4;diffuseColor.rgb*=mix(det,far,.5);')
      .replace('#include <normal_fragment_maps>','vec3 tn=tri(rockN,.055)*2.-1.+tri(rockN,.015)*2.-1.;normal=normalize(normal+mat3(viewMatrix)*vec3(tn.x,0.,-tn.y)*.7);')};
  const mount=new THREE.Mesh(geo,rockMat);mount.receiveShadow=true;root.add(mount);

  /* ---------- رود: زمین در مسیرِ رود بریده می‌شود تا بستر دیده شود ---------- */
  ground.material.onBeforeCompile=s=>{s.vertexShader='varying vec3 gw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngw=(modelMatrix*vec4(position,1.)).xyz;');
    s.uniforms.soilN={value:rockN};s.fragmentShader=`varying vec3 gw;uniform sampler2D soilN;
      float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+1.),f.x),f.y);}\n`+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
      {float out_=smoothstep(0.,8.,max(max(-52.-gw.x,gw.x-52.),max(-58.-gw.z,gw.z-112.)));
       float g=gn(gw.xz*.045)*.62+gn(gw.xz*.17)*.28+gn(gw.xz*1.3)*.1;
       float k=max(smoothstep(.34,.56,g),1.-smoothstep(6.,16.,abs(gw.x-83.)))*out_;
       vec3 grass=mix(vec3(.12,.17,.035),vec3(.27,.29,.07),gn(gw.xz*.6))*(.75+.5*gn(gw.xz*3.1));
       diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.3*gn(gw.xz*.9)),grass,k);}`)
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif(abs(gw.x-${RIVER.x.toFixed(1)})<${RIVER.half.toFixed(1)}&&gw.z>${RIVER.z0.toFixed(1)}&&gw.z<${RIVER.z1.toFixed(1)})discard;`)};
  ground.material.needsUpdate=true;
  const len=RIVER.z1-RIVER.z0,mid=(RIVER.z0+RIVER.z1)/2;
  // بستر و دو شیبِ کناره
  const bed=new THREE.PlaneGeometry(2*RIVER.half+1,len,14,200);bed.rotateX(-Math.PI/2);
  const bp=bed.attributes.position,uv=bed.attributes.uv;for(let i=0;i<bp.count;i++){const x=bp.getX(i),z=bp.getZ(i),k=Math.abs(x)/(RIVER.half+.5);
    bp.setY(i,-1.5+1.47*ss(.55,1,k)+(fbm(x*.7,z*.7,3)-.5)*.35*(1-ss(.85,1,k)));uv.setXY(i,x/3,z/3)}
  bed.computeVertexNormals();
  const bm=new THREE.Mesh(bed,new THREE.MeshStandardMaterial({map:tex('cobble_c.jpg',true),normalMap:tex('cobble_n.jpg'),color:0xd8d0b8,roughness:.9}));bm.position.set(RIVER.x,0,mid);bm.receiveShadow=true;root.add(bm);
  // آب
  const cubeRT=new THREE.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cube=new THREE.CubeCamera(.5,900,cubeRT);cube.position.set(RIVER.x,1.2,10);
  const wu={time,env:{value:cubeRT.texture},sunDir:{value:sunDir.clone()},night:{value:0},deep:{value:new THREE.Color(0x0b4a44)},shallow:{value:new THREE.Color(0x35a58c)},fogColor:{value:new THREE.Color()},fogNear:{value:230},fogFar:{value:520}};
  const waterVS='varying vec3 wP;void main(){wP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wP,1.);}';
  const WN=`uniform float time;float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
    float wave(vec2 p){return vn(p*1.3+vec2(.15,-.9)*time)*.55+vn(p*2.9+vec2(-.35,-1.6)*time)*.3+vn(p*6.5+vec2(.5,-2.3)*time)*.15;}`;
  const water=new THREE.Mesh(new THREE.PlaneGeometry(2*RIVER.half,len).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:wu,vertexShader:waterVS,
    fragmentShader:`${WN}uniform samplerCube env;uniform vec3 sunDir,deep,shallow,fogColor;uniform float night,fogNear,fogFar;varying vec3 wP;
    void main(){vec2 q=wP.xz*vec2(1.,.75);float e=.12,h=wave(q),hx=wave(q+vec2(e,0))-h,hz=wave(q+vec2(0,e))-h;vec3 N=normalize(vec3(-hx*1.5,1.,-hz*1.5));
      vec3 V=normalize(cameraPosition-wP),Rf=reflect(-V,N);Rf.y=abs(Rf.y);float F=.04+.96*pow(1.-max(dot(V,N),0.),4.);
      float edge=smoothstep(${(RIVER.half*.45).toFixed(2)},${RIVER.half.toFixed(2)},abs(wP.x-${RIVER.x.toFixed(1)}));
      vec3 body=mix(deep,shallow,edge)*(1.-.7*night),ref=textureCube(env,vec3(-Rf.x,Rf.yz)).rgb;
      vec3 c=mix(body,ref,clamp(F*1.3,0.,1.));c+=vec3(1.,.85,.6)*pow(max(dot(Rf,normalize(sunDir)),0.),220.)*3.*(1.-night);
      float foam=smoothstep(.86,1.,edge+(h-.5)*.35)*.55+smoothstep(14.,0.,wP.z-(${RIVER.z0.toFixed(1)}))*smoothstep(.45,.75,h);c=mix(c,vec3(.92,.97,1.),clamp(foam,0.,.9));
      float a=clamp(mix(.62,.3,edge)+F*.6+foam,0.,.96);
      c=mix(c,fogColor,smoothstep(fogNear,fogFar,length(cameraPosition-wP)));gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  water.position.set(RIVER.x,-.22,mid);water.renderOrder=2;root.add(water);
  // آبشار
  const fall=new THREE.Mesh(new THREE.PlaneGeometry(13,36,20,30),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{time,night:wu.night},
    vertexShader:'varying vec2 u;void main(){u=uv;vec3 q=position;q.z+=-uv.y*9.+4.5+sin(uv.x*17.)*.35;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
    fragmentShader:`${WN}uniform float night;varying vec2 u;void main(){float s=vn(vec2(u.x*46.,u.y*5.+time*2.6))*.6+vn(vec2(u.x*19.,u.y*9.+time*4.))*.4;
      float side=smoothstep(0.,.18,u.x)*smoothstep(1.,.82,u.x);float a=side*smoothstep(.2,.75,s+.25+(1.-u.y)*.2);gl_FragColor=vec4(mix(vec3(.55,.72,.78),vec3(1.),s)*(1.-.65*night),a*.93);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  fall.position.set(RIVER.x,17,RIVER.z0);fall.renderOrder=3;root.add(fall);
  const puff=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#ffff');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(cv)})();
  const mist=[];for(let i=0;i<16;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,depthWrite:false}));root.add(s);mist.push({s,t:R(),x:rr(-7,7)})}

  /* ---------- جاهای خالی برای گیاه و سنگ ---------- */
  const BUSY=[[-58,58,-62,178],[-86,-54,46,104],[-112,-72,-64,-14],[-96,4,14,30],[92,132,2,58],[40,126,62,80],[72,94,-170,220]];
  const free=(x,z)=>!BUSY.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
  // هر گروه به چند تکه بخش می‌شود تا بیرون از دید، رسم نشود
  function scatter(geo,mat,list,shadow){const cells={};for(const o of list){const k=(o.x>0)+'_'+Math.floor((o.z+200)/110);(cells[k]=cells[k]||[]).push(o)}
    const d=new THREE.Object3D();for(const L of Object.values(cells)){const m=new THREE.InstancedMesh(geo,mat,L.length);L.forEach((o,i)=>{d.position.set(o.x,o.y,o.z);d.rotation.set(o.rx||0,o.ry,0);d.scale.set(o.sx||o.s,o.s,o.sx||o.s);d.updateMatrix();m.setMatrixAt(i,d.matrix);if(o.c)m.setColorAt(i,o.c)});
      m.computeBoundingSphere();m.castShadow=!!shadow;m.receiveShadow=true;m.userData.spin=1;root.add(m)}}
  const wind=mat=>{mat.onBeforeCompile=s=>{s.uniforms.time=time;
    // پشتِ برگ هم مثلِ رویش نور بگیرد
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'));s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;transformed.x+=sin(time*1.6+ph)*position.y*position.y*.06;transformed.z+=cos(time*1.2+ph)*position.y*position.y*.04;\n#endif')};return mat};
  const canvasTex=(w,h,draw)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;return t};
  // کاج: شاخه‌های سوزنیِ خمیده روی چند طبقه
  const needle=new THREE.TextureLoader().load('alley/pine.png');needle.colorSpace=THREE.SRGBColorSpace;needle.anisotropy=aniso;
  const trunk=new THREE.CylinderGeometry(.05,.2,6.4,7);trunk.translate(0,3.2,0);
  const cards=[];
  const shade=(q,f)=>{const p=q.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.fill(f(i),i*3,i*3+3);q.setAttribute('color',new THREE.BufferAttribute(c,3));return q};
  const branch=(y,L,yaw,pitch,roll)=>{const q=new THREE.PlaneGeometry(L,L*.62,2,1);q.translate(L/2,0,0);q.rotateX(-Math.PI/2+roll);const p=q.attributes.position,along=[];
    for(let i=0;i<p.count;i++){const u=p.getX(i)/L;along.push(u);p.setY(i,p.getY(i)-L*.22*u*u)}
    q.rotateZ(pitch);q.rotateY(yaw);q.translate(0,y,0);cards.push(shade(q,i=>.55+.6*along[i]))};
  for(let t=0;t<11;t++){const y=1.5+t*.53,r=2.5*(1-t/13),k=6;for(let i=0;i<k;i++)branch(y+rr(-.15,.15),r*rr(.82,1.12),i/k*6.283+t*2.4+rr(-.25,.25),t/11*.45-.06+rr(-.1,.1),rr(-.75,.75))}
  for(let i=0;i<4;i++){const q=new THREE.PlaneGeometry(1.7,1);q.rotateZ(Math.PI/2);q.translate(0,7.3,0);q.rotateY(i*Math.PI/4);cards.push(shade(q,()=>1))}
  const leaves=mergeGeometries(cards);{const nr=leaves.attributes.normal,q=leaves.attributes.position;for(let i=0;i<q.count;i++){const v=new THREE.Vector3(q.getX(i),1.1,q.getZ(i)).normalize();nr.setXYZ(i,v.x,v.y,v.z)}}
  const leafMat=wind(new THREE.MeshStandardMaterial({map:needle,vertexColors:true,alphaTest:.3,emissive:0x0d1c06,side:THREE.DoubleSide,roughness:.85}));
  const bark=new THREE.MeshStandardMaterial({map:tex('wood_c.jpg',true,[2,3]),roughness:1});
  const trees=[];const pasture=(x,z)=>x>-104&&x<-81&&z>24&&z<104;
  const tree=(x,z,s)=>{if(pasture(x,z))return;const t=R();trees.push({x,y:height(x,z)-.2,z,ry:R()*6.3,s,c:new THREE.Color().setHSL(.27+t*.05,.25,.78+R()*.22)})};
  for(let k=0;k<140&&trees.length<760;k++){const cx=rr(-230,230),cz=rr(-200,250);for(let i=0;i<14;i++){const x=cx+rr(-16,16),z=cz+rr(-16,16);if(free(x,z)&&height(x,z)<30&&height(x,z)>-1)tree(x,z,rr(.75,1.7))}}
  for(let z=-160;z<200;z+=5.5)for(const x of[rr(66,75),rr(91,99)])if(free(x+(x<83?-3:3),z)&&Math.abs(z-71)>9&&R()<.7)tree(x,z,rr(.7,1.35));
  scatter(leaves,leafMat,trees,true);scatter(trunk,bark,trees,false);
  // علف و گل
  const blade=canvasTex(128,128,(g,w,h)=>{for(let i=0;i<70;i++){const x=rr(20,108),len=rr(40,122),bend=rr(-26,26);g.strokeStyle=`rgb(${rr(90,160)|0},${rr(130,175)|0},${rr(45,75)|0})`;g.lineWidth=rr(3,6);g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x,h-len*.6,x+bend,h-len);g.stroke()}});
  const tuftG=mergeGeometries([0,1,2].map(i=>{const q=new THREE.PlaneGeometry(1,.8);q.translate(0,.4,0);q.rotateY(i*Math.PI/3);return q}));{const nr=tuftG.attributes.normal;for(let i=0;i<nr.count;i++)nr.setXYZ(i,0,1,0)}
  const tuftMat=wind(new THREE.MeshStandardMaterial({map:blade,alphaTest:.22,emissive:0x1c2c08,side:THREE.DoubleSide,roughness:1}));
  const tufts=[];const tuft=(x,z)=>tufts.push({x,y:Math.max(0,height(x,z))-.08,z,ry:R()*6.3,s:rr(.55,1.25)});
  for(let k=0;k<1700&&tufts.length<5200;k++){const cx=rr(-145,150),cz=rr(-140,200);if(!free(cx,cz)||fbm(cx*.04,cz*.04,3)<.42)continue;for(let i=0;i<6;i++){const x=cx+rr(-2,2),z=cz+rr(-2,2);if(free(x,z))tuft(x,z)}}
  for(let z=RIVER.z0+4;z<RIVER.z1;z+=.55)for(const s of[-1,1])if(Math.abs(z-71)>4&&R()<.75)tuft(RIVER.x+s*rr(5.5,7.6),z);
  scatter(tuftG,tuftMat,tufts,false);
  // قلوه‌سنگ و تخته‌سنگ
  const stone=new THREE.IcosahedronGeometry(1,2);{const q=stone.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=.72+.55*fbm(x*1.7+z,y*1.7-z,3);q.setXYZ(i,x*k,y*k*.62,z*k)}stone.computeVertexNormals()}
  const stoneMat=new THREE.MeshStandardMaterial({map:rockC,normalMap:rockN,roughness:.82});
  const tint=()=>new THREE.Color().setHSL(rr(.05,.12),rr(.05,.22),rr(.62,1));
  const peb=[],boul=[];
  for(let z=RIVER.z0+2;z<RIVER.z1;z+=.28)for(const s of[-1,1]){if(Math.abs(z-71)<3.6)continue;const v=rr(3.6,6.6),x=RIVER.x+s*v;peb.push({x,y:v<4.6?-rr(.55,.9):-rr(0,.18),z:z+rr(-.3,.3),ry:R()*6,s:rr(.14,.5),c:tint()})}
  for(let i=0;i<700;i++)peb.push({x:RIVER.x+rr(-3.8,3.8),y:-1.45,z:rr(-150,190),ry:R()*6,s:rr(.15,.6),c:tint()});
  for(let i=0;i<70;i++)peb.push({x:RIVER.x+rr(-7,7),y:-.4,z:RIVER.z0+rr(-3,14),ry:R()*6,s:rr(.7,2.6),c:tint()});
  for(let i=0;i<800&&boul.length<170;i++){const x=rr(-170,180),z=rr(-175,220);if(free(x,z))boul.push({x,y:Math.max(0,height(x,z)),z,ry:R()*6,s:R()<.1?rr(1.8,3.6):rr(.3,1.1),c:tint()})}
  scatter(stone,stoneMat,peb,false);scatter(stone,stoneMat,boul,true);

  let shots=0,next=1.5;
  const tints={spring:[0xf4ffe6,0xeaffd8],summer:[0xffffff,0xffffff],autumn:[0xffd9a0,0xe8b070],winter:[0xe6f0ff,0xf4f7ff]};
  // کیفیتِ کم: علف تنک‌تر
  return{root,water:wu,detail(low){for(const m of root.children)if(m.isInstancedMesh&&m.material===tuftMat){m.userData.full??=m.count;m.count=low?Math.round(m.userData.full*.3):m.userData.full}},season(s){const[l,t]=tints[s]||tints.summer;leafMat.color.set(l);tuftMat.color.set(t);tuftMat.emissive.set(s==='winter'?0x6a7280:s==='autumn'?0x241800:0x1c2c08)},
    update(dt,t,fog,night){time.value=t;wu.night.value=night;wu.fogColor.value.copy(fog.color);wu.fogNear.value=fog.near;wu.fogFar.value=fog.far;
      for(const m of mist){m.t=(m.t+dt*.16)%1;m.s.position.set(RIVER.x+m.x*(1+m.t*.5),m.t*7,RIVER.z0+1+m.t*5);m.s.scale.setScalar(3+m.t*8);m.s.material.opacity=Math.sin(m.t*Math.PI)*(.34-.2*night)}
      // بازتابِ آب: چند بار پس از بار شدنِ صحنه عکس گرفته می‌شود
      if(shots<3&&(next-=dt)<0&&renderer.getRenderTarget()===null){shots++;next=5;water.visible=false;cube.update(renderer,scene);water.visible=true}},
    recapture(){shots=2;next=.3}}}
