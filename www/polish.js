// روان‌سازی، تنظیمِ کیفیت و صدای محیط
import * as THREE from 'three';

const store={get:(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:+v}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};

/* همهٔ صداهای ساختگی از یک پیچِ اصلی می‌گذرند تا بشود خاموش‌شان کرد */
const contexts=[];let muted=false;
if(window.AudioContext){const Base=window.AudioContext;window.AudioContext=class extends Base{constructor(...a){super(...a);const g=this.createGain();g.connect(super.destination);g.gain.value=muted?0:1;this.master=g;contexts.push(this)}get destination(){return this.master||super.destination}}}

export function makePolish({scene,camera,renderer,composer,bloom,sun,nature,hush}){
  let low=store.get('daftar-city-low',0)===1,sound=store.get('daftar-city-sound',0); // ۰ همه، ۱ بدونِ موسیقی، ۲ خاموش
  const full=renderer.getPixelRatio();

  function quality(){const r=low?Math.min(1,full):full;renderer.setPixelRatio(r);composer.setPixelRatio(r);bloom.enabled=!low;sun.castShadow=!low;nature.detail(low)}
  function volume(){muted=sound===2;for(const c of contexts)c.master.gain.value=muted?0:1;if(muted)hush()}
  quality();volume();

  /* ---------- هرچه دور یا بیرون از دید است رسم نمی‌شود ---------- */
  const v=new THREE.Vector3();
  function cull(walk){const near=low?45:75,small=low?55:90,shade=low?0:28;
    scene.traverseVisible(o=>{if(!o.isMesh||o.isInstancedMesh)return;const u=o.userData,g=o.geometry;
      if(o.isSkinnedMesh){
        // کُرهٔ دربرگیرنده را گشاد می‌گیریم تا دست و پای در حرکت بریده نشود
        if(!u.cull){u.cull=1;u.shadow=o.castShadow;o.computeBoundingSphere();o.boundingSphere.radius*=1.8;o.frustumCulled=true}}
      else{if(u.cull===undefined){if(!g.boundingSphere)g.computeBoundingSphere();const s=o.getWorldScale(v);u.cull=g.boundingSphere.radius*Math.max(Math.abs(s.x),Math.abs(s.y),Math.abs(s.z))<2.2?2:0}if(!u.cull)return}
      const d=walk?v.setFromMatrixPosition(o.matrixWorld).distanceTo(camera.position):0,far=walk&&d>(o.isSkinnedMesh?near:small);
      o.layers.set(far?1:0);if(o.isSkinnedMesh)o.castShadow=u.shadow&&(!walk||d<shade)})}

  /* ---------- صدای محیط: پرنده و جیرجیرک و آب و گام و سُم و موسیقیِ آرام ---------- */
  let ac=null,water=null,music=null,noise=null,bird=2,cricket=0,stride=0,note=0,step=0;
  addEventListener('pointerdown',()=>{if(ac){ac.state==='suspended'&&ac.resume();return}try{ac=new AudioContext()}catch{return}
    noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const src=ac.createBufferSource(),f=ac.createBiquadFilter();src.buffer=noise;src.loop=true;f.type='lowpass';f.frequency.value=900;water=ac.createGain();water.gain.value=0;src.connect(f).connect(water).connect(ac.destination);src.start();
    music=ac.createGain();music.gain.value=0;music.connect(ac.destination)});
  function tone(freq,to,dur,amp,type='sine',out=ac.destination,at=ac.currentTime,attack=.01){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,at);if(to)o.frequency.exponentialRampToValueAtTime(to,at+dur);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+dur);o.connect(g).connect(out);o.start(at);o.stop(at+dur+.05)}
  function thud(amp,freq){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=1.2;g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.001,t+.08);s.connect(f).connect(g).connect(ac.destination);s.start(t,Math.random());s.stop(t+.1)}
  // ملودیِ آرامِ خودمان، با ربع‌پرده
  const hz=n=>146.83*2**([0,150,300,500,700,800,1000,1200,1350,1500][n]/1200),TUNE=[4,3,2,3,4,5,4,2, 1,2,3,2,1,0,1,0, 4,5,7,6,5,4,5,3, 2,3,4,2,1,2,1,0];
  function sounds(dt,walk,night,party){if(!ac||muted||document.hidden||ac.state!=='running')return;const out=walk&&!walk.inside;
    water.gain.value+=((out?.09*Math.max(0,1-Math.abs(walk.x-83)/30):0)-water.gain.value)*Math.min(1,dt*3);
    if(out&&night<.4&&(bird-=dt)<0){bird=2+Math.random()*7;const f=2200+Math.random()*1800,t=ac.currentTime;for(let i=0;i<2+(Math.random()*4|0);i++)tone(f,f*(1.2+Math.random()*.3),.09,.022,'sine',ac.destination,t+i*.13)}
    if(out&&night>.7&&(cricket-=dt)<0){cricket=.9+Math.random()*.5;const t=ac.currentTime;for(let i=0;i<4;i++)tone(4300,0,.035,.012,'sine',ac.destination,t+i*.055)}
    const move=walk?Math.min(1,Math.hypot(walk.mx||0,walk.my||0)):0;
    if(move>.12&&(stride-=dt)<0){if(walk.h){const run=move>.72;stride=run?.36:.52;const hoof=()=>{if(ac.state==='running')thud(.22,420+Math.random()*120)};hoof();setTimeout(hoof,run?80:250);if(run)setTimeout(hoof,170)}else{stride=.48;thud(.09,900+Math.random()*300)}}
    // موسیقی فقط وقتِ قدم زدن؛ هنگامِ جشن کنار می‌رود
    const want=sound===0&&walk&&!party?.5:0;music.gain.value+=(want-music.gain.value)*Math.min(1,dt*2);
    if(want&&(note-=dt)<0){const n=TUNE[step%TUNE.length];note=step%8===7?1.6:.62;tone(hz(n)*2,0,1.3,.07,'triangle',music);if(step%8===0)tone(hz(0),0,4.5,.06,'sine',music,ac.currentTime,.8);step++}}

  let timer=0;
  return{
    get low(){return low},get sound(){return sound},
    toggleQuality(){low=!low;store.set('daftar-city-low',low?1:0);quality()},
    toggleSound(){sound=(sound+1)%3;store.set('daftar-city-sound',sound);volume()},
    update(dt,walk,night,party){if((timer-=dt)<0){timer=.35;cull(walk&&!walk.inside)}sounds(dt,walk,night,party)}}
}
