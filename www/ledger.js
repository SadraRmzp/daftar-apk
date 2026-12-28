// وصلِ شهر به حساب‌ها: پیکِ سوار برای سررسیدها، ستون‌های یادبودِ پس‌انداز و طومارِ دیوان
import * as THREE from 'three';

const fa=n=>Math.round(n).toLocaleString('fa-IR');
const MARKS=[[1e7,'۱۰ میلیون'],[5e7,'۵۰ میلیون'],[1e8,'۱۰۰ میلیون'],[5e8,'۵۰۰ میلیون'],[1e9,'۱ میلیارد']];
const when=n=>n<0?fa(-n)+' روز عقب افتاده':n===0?'امروز':fa(n)+' روز مانده';

export function makeLedger({scene,walls,horse,seat,say,info}){
  const root=new THREE.Group();root.userData.dynamic=1;scene.add(root);
  const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...o});
  const stone=std(0xcdbb95),gold=std(0xe8b84a,{metalness:.75,roughness:.32}),dark=std(0x5a3b22);
  const mesh=(geo,mat,x,y,z,p)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
  function label(text,sub){const c=document.createElement('canvas');c.width=256;c.height=112;const g=c.getContext('2d');g.fillStyle='#2a1c10ee';g.fillRect(0,0,256,112);g.strokeStyle='#e8b84a';g.lineWidth=6;g.strokeRect(3,3,250,106);
    g.direction='rtl';g.textAlign='center';g.fillStyle='#ffe3a0';g.font='bold 38px Vazirmatn,Tahoma,sans-serif';g.fillText(text,128,48);g.font='26px Vazirmatn,Tahoma,sans-serif';g.fillStyle='#fff';g.fillText(sub,128,90);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(2,.875),new THREE.MeshBasicMaterial({map:t}))}

  /* ---------- ستون‌های پس‌انداز: ستونِ بعدی با هر واریز قد می‌کشد ---------- */
  const spots=MARKS.map((_,i)=>[15+i*4.6,51]),marks=new THREE.Group();root.add(marks);
  for(const[x,z]of spots)walls.push([x-.8,x+.8,z-.8,z+.8]);
  let built='';
  function monuments(saved){const key=String(Math.round(saved));if(key===built)return;built=key;
    for(const o of [...marks.children]){marks.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose()})}
    let next=true;
    MARKS.forEach(([v,name],i)=>{const[x,z]=spots[i],g=new THREE.Group();g.position.set(x,0,z);marks.add(g);const done=saved>=v;
      mesh(new THREE.BoxGeometry(1.6,.5,1.6),stone,0,.25,0,g);mesh(new THREE.BoxGeometry(1.2,.35,1.2),stone,0,.67,0,g);
      let h=4.2,sub='برپا شد';
      if(!done){const k=next?Math.max(0,saved/v):0;h=4.2*k;sub=next?fa(Math.floor(k*100))+'٪ ساخته شده':'در انتظار';
        if(next)for(const a of[-.6,.6])for(const b of[-.6,.6])mesh(new THREE.CylinderGeometry(.05,.05,4.8,5),dark,a,3.1,b,g);next=false}
      if(h>.05)mesh(new THREE.CylinderGeometry(.34,.46,h,12),stone,0,.85+h/2,0,g);
      if(done){mesh(new THREE.BoxGeometry(1,.22,1),gold,0,5.16,0,g);mesh(new THREE.ConeGeometry(.42,.85,4),gold,0,5.7,0,g)}
      const l=label(name,sub);l.position.set(0,1.9,.85);g.add(l)})}

  /* ---------- پیکِ شاهی: وقتی سررسیدی نزدیک است، سوار از راه می‌رسد ---------- */
  let courier=null,cz=104,greeted=false;
  const urgent=()=>(info().ledger?.due||[]).filter(d=>d.days<=7);
  function ride(dt){const u=urgent();
    if(!u.length){if(courier)courier.g.visible=false;return}
    if(!courier){const g=new THREE.Group();root.add(g);courier=horse(g,'bay','walk',1.6);seat(courier,'mede',0x9c2f3d);
      const bag=mesh(new THREE.CylinderGeometry(.13,.13,.9,8),std(0xf0e2bd),.55,2.2,-.2,g);bag.rotation.x=Math.PI/2}
    courier.g.visible=true;const stop=58;
    if(cz>stop){cz=Math.max(stop,cz-dt*4.5);courier.play('walk',1.6)}else courier.play('idle');
    courier.g.position.set(-2.4,0,cz);courier.g.rotation.y=Math.PI}

  /* ---------- طومارِ دیوان ---------- */
  const box=document.createElement('div');box.id='scroll';box.hidden=true;document.getElementById('walkui').append(box);
  const row=(a,b,c)=>{const d=document.createElement('div');d.className='srow'+(c?' '+c:'');const s=document.createElement('span'),v=document.createElement('b');s.textContent=a;v.textContent=b;d.append(s,v);return d};
  const head=t=>{const h=document.createElement('h3');h.textContent=t;return h};
  function open(){const I=info(),L=I.ledger;box.replaceChildren(head('📜 دیوانِ پادشاهی'));
    if(!L){box.append(row('دفتر هنوز خالی است','—'))}else{
      box.append(row('درآمدِ این ماه',fa(L.in)+' تومان','ok'),row('خرجِ این ماه',fa(L.out)+' تومان'),row('پس‌انداز',fa(I.saved||0)+' تومان','ok'));
      const m=MARKS.find(m=>(I.saved||0)<m[0]);if(m)box.append(row('تا ستونِ '+m[1],fa(m[0]-(I.saved||0))+' تومان'));
      if(I.next)box.append(row('تا «'+I.next+'»',fa(I.need-I.have)+' سنگ'));
      box.append(head('سررسیدهای پیشِ رو'));
      if(!L.due.length)box.append(row('تا یک ماه چیزی نیست','✓','ok'));
      for(const d of L.due)box.append(row(d.title+' · '+when(d.days),fa(d.amount)+' تومان',d.days<0?'bad':d.days<=7?'warn':''));}
    const x=document.createElement('button');x.textContent='بستن';x.onclick=()=>box.hidden=true;box.append(x);box.hidden=false}

  return{open,close(){box.hidden=true},
    near(w){if(!courier?.g.visible||Math.hypot(courier.g.position.x-w.x,courier.g.position.z-w.z)>4.5)return null;
      return{who:'courier',label:'گرفتنِ نامه از پیک',line:()=>{say(greeted?'پیک: نامه همان است سرورم؛ سررسید را از یاد نبر.':'پیک: سرورم! نامه از دیوان آورده‌ام.');greeted=true;open()}}},
    update(dt){const I=info();root.visible=I.built>0;if(!root.visible)return;monuments(I.saved||0);ride(dt)}}
}
