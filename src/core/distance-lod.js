import { Box3, Frustum, Matrix4, Sphere, Vector3 } from 'three';

// One shared policy for expensive named models. Near-camera collision patches
// must never depend on frustum visibility; selected models always qualify.
export const detailDistances = span => ({
  enter: Math.max(105, Math.min(300, span * .9 + 75)),
  exit: Math.max(155, Math.min(410, span * 1.15 + 125)),
});
export function detailDemand(camera, bounds, span, selected, loaded, human=false) {
  if (selected) return true;
  const distance=bounds.distanceToPoint(camera.position);
  const {enter,exit}=detailDistances(span);
  // 70m is well beyond the walker's 22m collision patch; even off-camera
  // buildings nearby remain detailed to preserve collision surfaces.
  if (distance < (human?90:70)) return true;
  if(distance>(loaded?exit:enter))return false;
  // A padded bounding sphere keeps nearby off-screen geometry coarse while
  // allowing preload before a camera pan brings the silhouette into view.
  camera.updateMatrixWorld();
  const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const sphere=bounds.getBoundingSphere(new Sphere());sphere.radius+=30;
  return frustum.intersectsSphere(sphere);
}
export function worldBounds(group) {
  group.updateWorldMatrix(true,true);
  return new Box3().setFromObject(group);
}

// Conservative, inexpensive coarse-visibility proxy. Only mapped opaque
// building polygons are used; a ray must cross the *interior* of a solid
// above its ground-level openings. No attempt is made to cull an actual
// building or its collision state, and any uncertain sample keeps detail.
export function createBuildingOcclusion(blocks) {
  const cells=new Map(), step=32;
  for(const b of blocks) {
    if(!b.points||b.bays?.size||b.passages||b.height<6)continue;
    const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]);
    const box={...b,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
    for(let x=Math.floor(box.minX/step);x<=Math.floor(box.maxX/step);x++)
      for(let z=Math.floor(box.minZ/step);z<=Math.floor(box.maxZ/step);z++){
        const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(box);
      }
  }
  function inside(x,z,p) {
    let hits=0;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const [ax,az]=p[i],[bx,bz]=p[j];
      if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hits++;
    }
    return hits%2===1;
  }
  function blocked(camera,target,ignore){
    const delta=target.clone().sub(camera), length=delta.length();
    if(length<70)return false;
    const n=Math.ceil(length/2.5);let prior;
    for(let i=1;i<n-3;i++){
      const {x,y,z}=camera.clone().addScaledVector(delta,i/n);
      const list=cells.get(Math.floor(x/step)+','+Math.floor(z/step))??[];
      const hit=list.find(b=>!ignore?.has(b.id)&&y>b.top-b.height+4&&y<b.top-1&&x>b.minX&&x<b.maxX&&z>b.minZ&&z<b.maxZ&&inside(x,z,b.points));
      // A single sample may graze a wall edge: require >2.5m of interior.
      if(hit&&prior===hit)return true;
      prior=hit;
    }
    return false;
  }
  return (camera,bounds,ignore)=>{
    if(bounds.distanceToPoint(camera)<70)return false;
    const {min,max}=bounds,center=bounds.getCenter(new Vector3());
    const samples=[center];
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])samples.push(new Vector3(x,y,z));
    return samples.every(target=>blocked(camera,target,ignore));
  };
}
