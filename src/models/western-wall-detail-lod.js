import * as T from 'three';

// The modern wall's fine sprigs (~197k triangles) and relief stones (~63k)
// were one instanced batch each for the full wall, even from an aerial view.
// Preserve all authored instance transforms, but realize detailed batches
// only in nearby 10m × 6m sections. Structural backing masonry is untouched.
export function registerWesternWallDetails(wall,detail){
 const sources=[];
 wall.traverse(o=>{
   if(!o.isInstancedMesh)return;
   const triangles=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
   if((o.material.color?.getHex()===0x6d7750&&triangles===80&&o.count>=28)||(triangles===308&&o.count>=20))sources.push({o,foliage:triangles===80});
 });
 const greenLow=new T.IcosahedronGeometry(1,0), stoneLow=new T.BoxGeometry(1,1,1,2,2,1);
 // A subtle raised centre, while preserving the stone outline.
 const p=stoneLow.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getZ(i)>0&&Math.abs(p.getX(i))<.49&&Math.abs(p.getY(i))<.49)p.setZ(i,.72);
 stoneLow.computeVertexNormals();
 const matrix=new T.Matrix4(),color=new T.Color(),position=new T.Vector3(),scale=new T.Vector3(),rotation=new T.Quaternion();
 const lowTransform=new T.Object3D();
 function record(o,i) {
   o.getMatrixAt(i,matrix);
   return {matrix:matrix.clone(),color:o.instanceColor?(o.getColorAt(i,color),color.clone()):new T.Color(1,1,1)};
 }
 function batch(records,geo,source,foliage) {
   const model=new T.Group();
   model.name=foliage?'Western Wall foliage detail':'Western Wall relief detail';
   model.userData.noCollision=foliage;
   const mesh=new T.InstancedMesh(geo,source.material,records.length);
   records.forEach((r,i)=>{mesh.setMatrixAt(i,r.matrix);mesh.setColorAt(i,r.color);});
   mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;
   model.add(mesh);return model;
 }
 function clump(records) {
   const bounds=new T.Box3(),c=new T.Color(0,0,0);
   for(const r of records){
     r.matrix.decompose(position,rotation,scale);
     bounds.expandByPoint(position.clone().sub(scale));bounds.expandByPoint(position.clone().add(scale));c.add(r.color);
   }
   lowTransform.position.copy(bounds.getCenter(new T.Vector3()));lowTransform.scale.copy(bounds.getSize(new T.Vector3()).multiplyScalar(.5));
   lowTransform.rotation.set(0,0,0);lowTransform.updateMatrix();
   return {matrix:lowTransform.matrix.clone(),color:c.multiplyScalar(1/records.length)};
 }
 for(const {o,foliage} of sources){
   const parent=o.parent,sections=new Map();
   const stride=foliage?28:1;
   for(let i=0;i<o.count;i+=stride){
     const records=Array.from({length:Math.min(stride,o.count-i)},(_,j)=>record(o,i+j));
     const center=new T.Vector3().setFromMatrixPosition(records[0].matrix);
     const key=Math.floor(center.z/10)+','+Math.floor(center.y/6);
     if(!sections.has(key))sections.set(key,{full:[],coarse:[],bounds:new T.Box3()});
     const section=sections.get(key);section.full.push(...records);
     for(const r of records)section.bounds.expandByPoint(new T.Vector3().setFromMatrixPosition(r.matrix));
     if(foliage) {
       // Each authored patch is 28 sprigs. Three low-poly clumps retain its
       // uneven volume and green tint at a fraction of the triangle count.
       for(let k=0;k<records.length;k+=10)section.coarse.push(clump(records.slice(k,k+10)));
     } else section.coarse.push(...records);
   }
   parent.remove(o);
   for(const {full,coarse,bounds} of sections.values()){
     const anchor=parent.localToWorld(bounds.getCenter(new T.Vector3())).toArray();
     detail.add(parent,anchor,[[foliage?17:24,()=>batch(full,o.geometry,o,foliage)],[Infinity,batch(coarse,foliage?greenLow:stoneLow,o,foliage)]]);
   }
 }
 return sources.length;
}
