// بازیِ شهر: سکه، خریدِ اسب و ردا و آذین، مأموریت‌های روزانه و اردوی بدهی در مرز
import * as THREE from 'three';

const fa=n=>Math.round(n).toLocaleString('fa-IR');
// قیمت‌ها باید با SHOP در kingdom.js یکی باشند؛ حسابِ سکه آنجاست
const ITEMS=[['h_gold','🐎 اسبِ طلاییِ تندرو',200],['h_grey','🐎 اسبِ سپیدِ شاهی',160],
  ['r_blue','👑 ردای لاجوردی',80],['r_green','👑 ردای زمردی',80],['r_white','👑 ردای سپید',100],['r_gold','👑 ردای زرین',150],
  ['d_flowers','🌷 باغچه‌های گل',60],['d_banners','🚩 درفش‌های راهِ شاهی',50],['d_fountain','⛲ حوض و فواره',120],['d_lanterns','🏮 فانوس‌های شب',90],['d_lions','🦁 شیرهای زرین',200]];
const MISSIONS=[['talk','با سه نفر حرف بزن',3,10],['ride','سواره به بیرونِ شهر برو',1,15],['fire','هیزم بر آتشِ آتشکده بگذار',1,10]];
// رنگِ ردا: ته‌رنگ، ضریبِ اشباع، ضریبِ روشنی
const ROBES={r_blue:[220,.95,1.05],r_green:[150,.85,1],r_white:[40,.12,2.6],r_gold:[42,1,1.75]};

export function makeGame({scene,walls,say,info,post,horse,rideable}){
  const root=new THREE.Group();root.userData.dynamic=1;scene.add(root);
  const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...o});
  const stone=std(0xcdbb95),gold=std(0xe8b84a,{metalness:.75,roughness:.32}),wood=std(0x5a3b22),dark=std(0x2a2530),leaf=std(0x3f7d3a);
  const mesh=(geo,mat,x,y,z,p)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
  const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),C=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n),S=(r,n=8)=>new THREE.SphereGeometry(r,n,n);
  const wall=(x,z,w,d)=>walls.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  const data=()=>info().game;

  /* ---------- آذین‌های خریدنی ---------- */
  const built={},water=[],lanterns=[];
  const DECOR={
    d_flowers(g){const geo=S(.16,6),cols=[0xe8566d,0xffc94a,0xf2f0ff,0xa95bd1].map(c=>std(c));
      for(const x of[-6.6,6.6]){mesh(B(1.4,.3,14),stone,x,.15,79,g);mesh(B(1.1,.32,13.7),std(0x4a3222),x,.18,79,g);for(let i=0;i<46;i++){const px=x+(i%3-1)*.34,pz=72.4+i*.29;mesh(geo,cols[i%4],px,.62,pz,g);mesh(C(.02,.02,.3,4),leaf,px,.45,pz,g)}wall(x,79,1.4,14)}},
    d_banners(g){const cols=[std(0x8e2f34),std(0x233f7a)];for(const[i,z]of[62,80,92,104].entries())for(const x of[-5.6,5.6]){mesh(C(.07,.09,5,6),wood,x,2.5,z,g);mesh(B(1.1,1.7,.05),cols[i%2],x+(x<0?.6:-.6),3.9,z,g);mesh(B(.55,.55,.07),gold,x+(x<0?.6:-.6),4,z,g).rotation.z=Math.PI/4;mesh(S(.16),gold,x,5.1,z,g);wall(x,z,.3,.3)}},
    d_fountain(g){const x=-12,z=74;mesh(C(2.4,2.6,.7,24),stone,x,.35,z,g);mesh(C(2.1,2.1,.1,24),std(0x2f8f9e,{metalness:.3,roughness:.15}),x,.72,z,g);mesh(C(.28,.4,1.6),stone,x,1.4,z,g);mesh(C(.8,.3,.3,16),stone,x,2.3,z,g);
      const drop=std(0xbfefff,{emissive:0x3a7a90,transparent:true,opacity:.8});for(let i=0;i<42;i++){const d=mesh(S(.07,5),drop,x,2.5,z,g);d.castShadow=false;water.push({d,x,z,a:i*2.4,o:i/42})}wall(x,z,4.4,4.4)},
    d_lanterns(g){const m=new THREE.MeshBasicMaterial({color:0xffb050});for(let i=0;i<26;i++){const l=mesh(C(.26,.18,.45),m,-18+(i*37%36),7+(i*13%9),56+(i*29%44),g);l.castShadow=false;lanterns.push({l,y:l.position.y,o:i})}},
    d_lions(g){for(const x of[-6.4,6.4]){const z=52,l=new THREE.Group();l.position.set(x,0,z);g.add(l);mesh(B(1.5,1,2.4),stone,0,.5,0,l);mesh(B(.8,.75,1.6),gold,0,1.45,-.1,l);mesh(S(.55,12),gold,0,2.15,.65,l);mesh(S(.38,10),gold,0,2.15,1.02,l);
      for(const a of[-.28,.28]){mesh(C(.13,.15,.7),gold,a,1.3,.82,l);mesh(C(.09,.11,.22),gold,a,2.6,.7,l)}mesh(C(.07,.07,1.2),gold,.3,1.7,-1,l).rotation.x=.8;wall(x,z,1.6,2.4)}}};

  /* ---------- اسبِ خریدنی، کنارِ دروازه ---------- */
  const mounts={};
  function royal(id,coat,x,z,cloth,speed){const g=new THREE.Group();g.position.set(x,0,z);root.add(g);const h=horse(g,coat);h.fast=speed;mounts[id]=h;rideable.push(h);
    h.loaded.then(()=>{if(!h.spine)return;const c=new THREE.Group();mesh(B(.95,.08,1.05),std(cloth),0,2.05,-.1,c);mesh(B(.98,.1,.12),gold,0,2.05,.44,c);for(const s of[-.47,.47])mesh(B(.05,.7,1),std(cloth),s,1.72,-.1,c);h.g.add(c);h.g.updateMatrixWorld(true);h.spine.attach(c)})}

  /* ---------- اردوی بدهی: هر قسط که بدهی یک خیمه جمع می‌شود ---------- */
  const camp=new THREE.Group();camp.position.set(46,0,128);root.add(camp);let campKey='';
  function debtCamp(){const d=data()?.debt,n=d&&d.left>0?Math.max(1,Math.ceil(8*d.left/Math.max(d.total,d.left))):0,key=n+':'+(n?Math.round(100*d.left/d.total):0);
    if(key===campKey)return;campKey=key;for(const o of [...camp.children]){camp.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose()})}
    if(!n)return;
    for(let i=0;i<n;i++){const x=(i%4)*5.4,z=Math.floor(i/4)*6.5;mesh(new THREE.ConeGeometry(2.1,2.6,8),dark,x,1.3,z,camp);mesh(B(.8,1.3,.1),std(0x0d0a10),x,.65,z-1.85,camp);mesh(C(.04,.04,1.4,5),wood,x,3.1,z,camp);mesh(B(.8,.45,.04),std(0x7a1f26),x+.42,3.55,z,camp);
      for(const s of[-1.7,1.7]){mesh(C(.22,.42,1.5),std(0x3a2a3f),x+s,.95,z-2.8,camp);mesh(S(.26),std(0xb98a68),x+s,1.98,z-2.8,camp);mesh(C(.33,.33,.14),std(0x555a66,{metalness:.7}),x+s,2.2,z-2.8,camp);mesh(C(.035,.035,3,5),wood,x+s+.45,1.5,z-2.8,camp);mesh(new THREE.ConeGeometry(.1,.4,6),std(0xaab0bb,{metalness:.8}),x+s+.45,3.2,z-2.8,camp)}}
    const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.fillStyle='#1b0d10ee';q.fillRect(0,0,512,128);q.strokeStyle='#c2453f';q.lineWidth=8;q.strokeRect(4,4,504,120);q.direction='rtl';q.textAlign='center';q.fillStyle='#fff';q.font='bold 44px Vazirmatn,Tahoma,sans-serif';q.fillText('لشکرِ بدهی: '+fa(100*d.left/d.total)+'٪ مانده',256,80);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const sign=mesh(new THREE.PlaneGeometry(7,1.75),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}),8,4.6,-5,camp);sign.rotation.y=Math.PI}

  /* ---------- رنگِ ردای شاه ---------- */
  const tinted={};
  function recolor(map,id){const key=map.uuid+id;if(tinted[key])return tinted[key];const im=map.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const q=c.getContext('2d');q.drawImage(im,0,0);
    const px=q.getImageData(0,0,c.width,c.height),a=px.data,[H,S_,L]=ROBES[id],col=new THREE.Color(),hsl={};
    for(let i=0;i<a.length;i+=4){col.setRGB(a[i]/255,a[i+1]/255,a[i+2]/255,THREE.LinearSRGBColorSpace).getHSL(hsl,THREE.LinearSRGBColorSpace);const h=hsl.h*360;
      // فقط پارچه‌های سرخ و ارغوانی و سپید؛ زردوزی‌ها همان می‌مانند
      if(h<22||h>285||(hsl.s<.18&&hsl.l>.45)){col.setHSL(H/360,Math.min(1,(hsl.s<.18?.55:hsl.s)*S_),Math.min(.9,hsl.l*L),THREE.LinearSRGBColorSpace);a[i]=col.r*255;a[i+1]=col.g*255;a[i+2]=col.b*255}}
    q.putImageData(px,0,0);const t=map.clone();t.source=new THREE.Source(c);t.needsUpdate=true;return tinted[key]=t}
  function dress(obj,robe){if(!obj)return;let any=false;obj.traverse(m=>{if(m.isMesh&&/^(cloak|skirt|sleeve)$/.test(m.material.name))any=true});if(!any||obj.userData.robe===robe)return;obj.userData.robe=robe;
    obj.traverse(m=>{if(!m.isMesh||!/^(cloak|skirt|sleeve)$/.test(m.material.name))return;m.userData.plain||=m.material;const base=m.userData.plain;
      if(!ROBES[robe]){m.material=base;return}const mat=base.clone();if(base.map?.image)mat.map=recolor(base.map,robe);else mat.color.setHSL(ROBES[robe][0]/360,.6*ROBES[robe][1],Math.min(.85,.25*ROBES[robe][2]));m.material=mat})}

  /* ---------- پنجره‌ها ---------- */
  const box=document.createElement('div');box.id='gamebox';box.className='sheet';box.hidden=true;document.getElementById('walkui').append(box);let page='';
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
  const button=(text,fn,off)=>{const b=el('button',text);b.disabled=!!off;b.onclick=fn;return b};
  const local=()=>info().preview;
  function act(msg){const g=data();
    if(local()){ // نمایشِ آینده: چیزی در دفتر ذخیره نمی‌شود
      if(msg.type==='buy'){const it=ITEMS.find(i=>i[0]===msg.id);g.coins-=it[2];g.owned.push(it[0]);if(it[0][0]==='r')g.robe=it[0]}
      else if(msg.type==='equip')g.robe=msg.id;else{g.done.push(msg.id);g.coins+=MISSIONS.find(m=>m[0]===msg.id)[3]}render()}
    else post(msg)}
  function render(){if(box.hidden)return;const g=data();box.replaceChildren();
    if(!g||(!info().own&&!local())){box.append(el('h3','🪙 خزانهٔ بازی'),el('p','اول یک تراکنش در دفتر ثبت کن تا سکه جمع شود.'),button('بستن',close));return}
    box.append(el('h3',(page==='shop'?'🏪 بازارِ شاهی':'🎯 مأموریت‌ها')+' · 🪙 '+fa(g.coins)));
    if(page==='shop'){for(const[id,name,price]of ITEMS){const own=g.owned.includes(id),row=el('div','','srow'),robe=id[0]==='r';
        row.append(el('span',name),own?(robe?button(g.robe===id?'درآوردن':'پوشیدن',()=>act({type:'equip',id:g.robe===id?'':id})):el('b','خریده شد ✓')):button(fa(price)+' سکه',()=>act({type:'buy',id}),g.coins<price));box.append(row)}}
    else{for(const[id,name,need,pay]of MISSIONS){const done=g.done.includes(id),row=el('div','','srow'+(done?' ok':''));row.append(el('span',name+(need>1&&!done?' ('+fa(Math.min(need,progress[id]||0))+' از '+fa(need)+')':'')),el('b',done?'✓ امروز':fa(pay)+' سکه'));box.append(row)}
      const row=el('div','','srow');row.append(el('span','سه روزِ پشتِ هم خرج‌هایت را بنویس ('+fa(g.streak%3)+' از ۳)'),el('b','۴۰ سکه'));box.append(row,el('p','سکه از روزهای در سهم ماندن، قسطِ پرداخت‌شده و ثبتِ مرتب هم می‌آید.'))}
    box.append(button('بستن',close))}
  const close=()=>{box.hidden=true};

  /* ---------- مأموریت‌ها ---------- */
  const progress={},heard=new Set(),claimed=new Set();
  function step(id,n=1){const g=data();if(!g||g.done.includes(id)||(!info().own&&!local()))return;progress[id]=(progress[id]||0)+n;const m=MISSIONS.find(m=>m[0]===id);
    if(progress[id]>=m[2]&&!claimed.has(id)){claimed.add(id);act({type:'mission',id});setTimeout(()=>say('🎯 مأموریت انجام شد: '+m[1]+' · '+fa(m[3])+' سکه',4500),2500)}render()}

  let time=0,greet=0;
  return{open(p){page=p;box.hidden=false;render()},close,refresh:render,
    // متنی که شنیده شد؛ سه حرفِ متفاوت یعنی سه گفت‌وگو
    heard(who,text){if(who==='fire')return step('fire');if(who==='courier'||who==='herald'||!text)return;const k=who+':'+text.split(':')[0];if(!heard.has(k)){heard.add(k);step('talk')}},
    near(w){if(!camp.children.length||Math.hypot(w.x-54,w.z-122)>8)return null;return{who:'herald',label:'گفت‌وگو با نگهبانِ مرز',line:()=>say('سرباز: تا بدهی هست، این اردو هم هست. هر قسط یک خیمه برمی‌دارد.')}},
    update(dt,walk,hero,night){time+=dt;const I=info();root.visible=I.built>0;if(!root.visible)return;const g=data();
      for(const id of g?.owned||[]){
        if(DECOR[id]&&!built[id]){built[id]=new THREE.Group();root.add(built[id]);DECOR[id](built[id])}
        if(id==='h_gold'&&!mounts[id])royal(id,'gold',7,55,0x8e2f34,1.35);
        if(id==='h_grey'&&!mounts[id])royal(id,'grey',11,54,0x233f7a,1.2)}
      debtCamp();
      for(const w of water){const u=(time*.7+w.o)%1;w.d.position.set(w.x+Math.cos(w.a)*u*1.5,2.4+u*2.2-u*u*4,w.z+Math.sin(w.a)*u*1.5)}
      if(built.d_lanterns){built.d_lanterns.visible=night>.4;for(const l of lanterns){l.l.position.y=l.y+Math.sin(time*.7+l.o)*.6}}
      const robe=g?.robe||'';dress(hero?.g,robe);dress(walk?.h?.rider,robe);
      if(walk&&!walk.inside&&walk.h&&Math.hypot(walk.x,walk.z-48)>65)step('ride')}}
}
