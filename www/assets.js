// هر مدل فقط یک بار بار می‌شود و همه از همان بافت‌ها نسخه می‌گیرند
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const loader=new GLTFLoader(),cache={};
export const load=url=>cache[url]||(cache[url]=loader.loadAsync(url));
export const model=name=>load('models/'+name+'.glb');
