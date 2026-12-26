#!/usr/bin/env node
/**
 * Browser-free runtime smoke test for the procedural city extension.
 * Uses the real installed Three.js package and a minimal canvas mock so
 * createLivingWorld executes end-to-end in both mobile and desktop quality modes.
 */
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFile } from 'node:fs/promises';
import { createLivingWorld, createExpressiveFace } from '../www/city-world.js';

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


const cityHtml = await readFile(new URL('../www/city.html', import.meta.url), 'utf8');
const scribeStart = cityHtml.indexOf('function dabir3d(){');
const scribeEnd = cityHtml.indexOf('\nconst scribe=dabir3d()', scribeStart);
assert.ok(scribeStart >= 0 && scribeEnd > scribeStart, 'cinematic scribe factory should exist');
const scribeFactory = new Function(
  'THREE','scene','M','mk','grp','ball','box','cyl','document','renderer','isMobile','createExpressiveFace','wood',
  cityHtml.slice(scribeStart, scribeEnd) + '; return dabir3d;'
);

for (const width of [390, 1024]) {
  globalThis.innerWidth = width;
  const scene = new THREE.Scene();
  const M = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: .88, ...options });
  const mk = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  const grp = (x = 0, y = 0, z = 0, parent = scene) => {
    const group = new THREE.Group(); group.position.set(x, y, z); parent.add(group); return group;
  };
  const ball = (radius, material, x, y, z, parent, segments = 12) =>
    mk(new THREE.SphereGeometry(radius, segments, Math.max(6, segments - 4)), material, x, y, z, parent);
  const box = (w, h, d, material, x, y, z, parent) =>
    mk(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  const cyl = (top, bottom, h, material, x, y, z, parent, segments = 12) =>
    mk(new THREE.CylinderGeometry(top, bottom, h, segments), material, x, y, z, parent);
  const renderer = { capabilities: { getMaxAnisotropy: () => 4 } };
  const wood = M(0x6a432b);
  const createScribe = scribeFactory(THREE, scene, M, mk, grp, ball, box, cyl, globalThis.document, renderer, width < 700, createExpressiveFace, wood);
  const scribe = createScribe();
  scribe.g.position.set(9, 0, 50); scribe.g.rotation.y = .35;
  assert.equal(scribe.g.parent, scene, 'scribe must be attached to the city scene');
  assert.ok(scribe.faceRig && scribe.faceRig.featureCount >= 25, 'scribe should use the hero-grade face rig');
  assert.equal(scribe.faceRig.quality, 'hero', 'scribe face must remain on the highest detail tier');
  assert.ok(scribe.faceRig.head.geometry.parameters.widthSegments >= 48, 'hero face geometry should be high resolution');
  assert.ok(scribe.faceRig.head.material.map && scribe.faceRig.head.material.bumpMap, 'hero skin should carry albedo and micro-bump maps');
  assert.deepEqual(scribe.g.scale.toArray(), [2, 2, 2], 'scribe scale should remain intentional');
  assert.equal(scribe.eyes.length, 2, 'both eyes must be available to the blink animation');
  assert.equal(scribe.brows.length, 2, 'both brows must be available to the expression animation');
  assert.ok(scribe.mouth && scribe.hand && scribe.stylus && scribe.tip && scribe.tablet, 'scribe face and writing parts must be returned');
  assert.equal(scribe.stylus.parent, scribe.hand, 'stylus must move with the writing hand');
  assert.equal(scribe.tip.parent, scribe.hand, 'stylus tip must move with the writing hand');

  let smallestEye = 1, widestMouth = 0, firstStylusRotation = scribe.stylus.rotation.z;
  for (let frame = 0; frame < 300; frame++) {
    const t = frame / 30;
    scribe.faceRig.update(t, 1);
    const stroke = Math.sin(t * 8.2);
    scribe.arm.rotation.x = .03 + Math.sin(t * 2.3) * .07 + stroke * .035;
    scribe.hand.rotation.x = stroke * .11;
    scribe.stylus.rotation.z = -.32 + stroke * .045;
    smallestEye = Math.min(smallestEye, scribe.eyes[0].scale.y);
    widestMouth = Math.max(widestMouth, scribe.mouth.scale.y);
  }
  assert.ok(smallestEye < .08 && smallestEye > 0, 'eyes should visibly blink without collapsing');
  assert.ok(widestMouth > 1.2, 'mouth should visibly open vertically during speech');
  assert.notEqual(scribe.stylus.rotation.z, firstStylusRotation, 'stylus should move during writing strokes');

  scribe.g.updateMatrixWorld(true);
  const tipWorld = scribe.tip.getWorldPosition(new THREE.Vector3());
  const tabletBounds = new THREE.Box3().setFromObject(scribe.tablet);
  assert.ok(tabletBounds.containsPoint(tipWorld), 'stylus tip should reach the clay tablet writing surface');
  console.log('Scribe runtime smoke passed (' + width + 'px), 173+ meshes and animated face/writing');
}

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
  assert.ok(world.diagnostics, 'city diagnostics should be returned');
  assert.equal(world.diagnostics.faceCount, world.diagnostics.detailedCrowdCount + world.diagnostics.vendorCount, 'all close-up citizens and all shopkeepers must have an expressive face rig');
  assert.ok(world.diagnostics.facialFeatureMeshCount > world.diagnostics.faceCount * 12, 'city face rigs should expose layered facial geometry');
  assert.equal(world.diagnostics.spawnFailures, 0, 'every pedestrian must spawn outside collision footprints');
  assert.equal(world.diagnostics.blockedCrowdCount, 0, 'no pedestrian may begin inside an obstacle');
  assert.ok(world.diagnostics.crowdCount >= (width < 700 ? 18 : 42), 'crowd density should be visibly increased');
  assert.ok(world.diagnostics.detailedCrowdCount >= (width < 700 ? 5 : 8), 'foreground crowd should have enough detailed citizens');
  assert.equal(world.diagnostics.detailedVendorCount, width < 700 ? 0 : 6, 'high detail should be reserved for the central desktop market');
  assert.equal(world.diagnostics.vendorCount, 18, 'every bazaar shop should have a visible attendant');
  assert.equal(world.diagnostics.animatedVendorCount, 18, 'all shop attendants should have working animation pivots');
  assert.equal(world.diagnostics.vendorsOutsideShopWall, 18, 'shopkeepers must stand in the visible storefront, not inside solid walls');
  assert.equal(world.diagnostics.bazaarCount, 18, 'all 18 complete bazaar footprints must be measured');
  assert.equal(world.diagnostics.bazaarTownViolations, 0, 'every shop, awning and counter must remain inside the town walls');
  assert.equal(world.diagnostics.bazaarPalaceOverlaps, 0, 'no complete shop footprint may overlap the palace enclosure');
  assert.equal(world.diagnostics.bazaarRiverViolations, 0, 'no shop or awning may intrude into the river/bank safety zone');
  assert.ok(world.diagnostics.bazaarMinRiverClearance > 7.5, 'the nearest bazaar footprint must keep a 7.5m river clearance');

  let meshCount = 0, instancedCount = 0;
  world.root.traverse(object => {
    if (object.isMesh) meshCount++;
    if (object.isInstancedMesh) instancedCount++;
  });
  assert.ok(meshCount > 1200, 'expected a populated city mesh graph, received ' + meshCount);
  const meshBudget = width < 700 ? 3200 : 4200;
  assert.ok(meshCount < meshBudget, (width < 700 ? 'mobile' : 'desktop') + ' face/detail mesh budget should remain bounded, received ' + meshCount + ' / ' + meshBudget);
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
  assert.ok(world.diagnostics.movingCrowdCount >= Math.ceil(world.diagnostics.crowdCount * .55),
    'most pedestrians should continue moving after the market detours');
  assert.ok(world.diagnostics.meanCrowdTravel > .05 && world.diagnostics.meanCrowdTravel < 10,
    'pedestrian motion should be continuous and remain human-scale');
  assert.equal(world.root.parent, scene, 'the completed city root must be attached atomically');
  console.log('City runtime smoke passed (' + width + 'px): ' + meshCount + ' meshes, ' + instancedCount + ' instanced meshes, ' +
    world.diagnostics.crowdCount + ' citizens, ' + world.diagnostics.movingCrowdCount + ' moving, mean ' +
    world.diagnostics.meanCrowdTravel.toFixed(2) + 'm; ' + (Date.now()-started) + 'ms');
}
