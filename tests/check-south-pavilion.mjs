import assert from 'node:assert/strict';
import { Box3, Vector3, Raycaster } from 'three';
import { buildSouthPavilion, southPavilionWay } from '../src/models/south-pavilion.js';
import { footprints } from '../src/data/jerusalem-2026.js';
import { modernTerrainHeight } from '../src/core/background.js';
import { pointsFrom, isOnTempleMount } from '../src/models/site-plan.js';

const model=buildSouthPavilion();
model.updateMatrixWorld(true);
const [, , , flat]=footprints.find(([id])=>id===southPavilionWay);
const ring=pointsFrom(flat);
assert.ok(ring.every(([x,z])=>!isOnTempleMount(x,z)));
const bounds=new Box3().setFromObject(model);
assert.ok(bounds.max.y < -28, 'Pavilion roof must be below the Temple Mount deck');
assert.ok(bounds.max.y-bounds.min.y < 9, 'No giant terrain-to-deck building extrusion');
const roof=model.getObjectByName('Shade pavilion canopy');
const posts=model.children.filter(o=>o.name==='Shade pavilion steel post');
assert.ok(posts.length > 30);
for (const post of posts) {
  const {x,y,z}=post.position;
  assert.ok(Math.abs(y-post.scale.y/2-modernTerrainHeight(x,z))<1e-6, 'Post rests on its local terrain');
  assert.ok(post.scale.y>=3.1-1e-6 && post.scale.y<4.5);
  const vertices=roof.geometry.attributes.position;
  assert.ok(Array.from({length:vertices.count},(_,i)=>i).some(i=>Math.abs(vertices.getX(i)-x)<.001&&Math.abs(vertices.getZ(i)-z)<.001&&Math.abs(vertices.getY(i)-(y+post.scale.y/2))<.001), 'Roof meets the post top');
}
// The open courtyard is not paved over by an invented solid enclosure.
assert.equal(new Raycaster(new Vector3(-94,20,250),new Vector3(0,-1,0)).intersectObject(roof).length,0);
