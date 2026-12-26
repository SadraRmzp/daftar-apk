#!/usr/bin/env node
/**
 * Browser-free runtime smoke test for the procedural city extension.
 * Uses the real installed Three.js package and a minimal canvas mock so
 * createLivingWorld executes end-to-end in both mobile and desktop quality modes.
 */
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createLivingWorld } from '../www/city-world.js';

const noop = () => {};
const gradient = { addColorStop: noop };
const context = new Proxy({}, {
  get(_target, key) {
    if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
    if (key === 'measureText') return () => ({ width: 0 });
    return noop;
  },
  set(target, key, value) { target[key] = value; return true; }
});

globalThis.document = {
  createElement(tag) {
    assert.equal(tag, 'canvas', 'the city generator should only need canvas elements in this smoke test');
    return { width: 0, height: 0, getContext: () => context };
  }
};

for (const width of [390, 1024]) {
  globalThis.innerWidth = width;
  const scene = new THREE.Scene();
  const renderer = { capabilities: { maxTextureSize: 4096, getMaxAnisotropy: () => 4 } };
  const started = Date.now();
  const world = createLivingWorld(scene, renderer);

  assert.ok(world?.root?.isGroup, 'city root should be returned');
  assert.equal(world.root.parent, scene, 'city root should be attached to the live scene');
  assert.ok(world.root.children.length > 100, 'the city should contain its major districts and structures');
  assert.ok(world.root.getObjectByName('Achaemenid Apadana palace'), 'Apadana should be present');
  assert.ok(world.root.getObjectByName('Great Sasanian iwan'), 'Sasanian iwan should be present');
  assert.ok(typeof world.update === 'function', 'city animation update function should be returned');

  let meshCount = 0, instancedCount = 0;
  world.root.traverse(object => {
    if (object.isMesh) meshCount++;
    if (object.isInstancedMesh) instancedCount++;
  });
  assert.ok(meshCount > 1200, 'expected a populated city mesh graph, received ' + meshCount);
  assert.ok(instancedCount >= 10, 'expected instanced architecture/foliage, received ' + instancedCount);

  const camera = new THREE.Vector3(0, 20, 20);
  for (let frame = 0; frame < 90; frame++) {
    world.update(frame / 30, 1 / 30, (frame % 60) / 60, camera);
  }

  let invalid = null;
  world.root.traverse(object => {
    if (![object.position.x, object.position.y, object.position.z].every(Number.isFinite)) invalid = object.name || object.type;
  });
  assert.equal(invalid, null, 'non-finite transform detected: ' + invalid);
  console.log('City runtime smoke passed (' + width + 'px): ' + meshCount + ' meshes, ' + instancedCount + ' instanced meshes, ' + (Date.now()-started) + 'ms');
}
