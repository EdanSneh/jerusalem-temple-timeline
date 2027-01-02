import * as THREE from 'three';

// 1.75 m neutral measuring figure, standing *inside* the actual passage.
// Roofed passages below standing-height omit the figure instead of clipping it.
export function passageReference(spec, phase='cutaway') {
  if(phase==='section'&&spec.kind!=='trough'&&spec.height<1.8)return null;
  const figure=new THREE.Group();
  figure.name='1.75 m reference figure';
  const ink=new THREE.MeshBasicMaterial({color:0x2d6477});
  function part(geometry,x,y,z) {
    const m=new THREE.Mesh(geometry,ink);m.position.set(x,y,z);figure.add(m);
  }
  part(new THREE.SphereGeometry(.12,12,8),0,1.63,0);
  part(new THREE.CapsuleGeometry(.135,.35,4,10),0,1.12,0);
  for(const side of [-1,1]){
    part(new THREE.CapsuleGeometry(.058,.72,4,8),side*.095,.42,0);
    part(new THREE.CapsuleGeometry(.04,.46,4,8),side*.19,1.03,0);
  }
  // Straight close studies are centred in z; positive z is the opened end.
  // The water surface in wet passages is just above the physical floor.
  const wet=spec.kind==='rock'||spec.kind==='covered'||spec.kind==='trough';
  const z=spec.sectionLength/2-.40;
  const fall=spec.length===533?-.30*(z+spec.sectionLength/2)/spec.length:0;
  figure.position.set(spec.kind==='road'?1.5:0,wet?.043+fall:0,z);
  return figure;
}
