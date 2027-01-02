import { Vector2 } from 'three';

// For authored instanced architecture, per-instance scaling makes ordinary
// unit-box UVs stretch. Sample the embedded original repeating map in metres,
// based on the world-space surface normal; blend projections at corners and
// curved roofs. Geometry and instancing remain unchanged.
export function applyMetricSurface(material) {
  const spec=material.userData.metricSurface;
  if(!spec||!material.map||material.userData.metricShaderInstalled)return;
  material.userData.metricShaderInstalled=true;
  const period=new Vector2(...spec.tileMetres);
  material.customProgramCacheKey=()=> 'metric-surface-v1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.metricTileSize={value:period};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      varying vec3 vMetricSurfacePosition;
      varying vec3 vMetricSurfaceNormal;`)
      .replace('#include <project_vertex>',`#include <project_vertex>
      vec4 metricPosition=vec4(transformed,1.0);
      #ifdef USE_BATCHING
        metricPosition=batchingMatrix*metricPosition;
      #endif
      #ifdef USE_INSTANCING
        metricPosition=instanceMatrix*metricPosition;
      #endif
      vMetricSurfacePosition=(modelMatrix*metricPosition).xyz;
      vMetricSurfaceNormal=inverseTransformDirection(transformedNormal,viewMatrix);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vMetricSurfacePosition;
      varying vec3 vMetricSurfaceNormal;
      uniform vec2 metricTileSize;`)
      .replace('#include <map_fragment>',`
      #ifdef USE_MAP
        vec3 n=abs(normalize(vMetricSurfaceNormal));
        vec3 weights=pow(n,vec3(5.0));
        weights/=max(dot(weights,vec3(1.0)),0.00001);
        vec3 p=vMetricSurfacePosition;
        // Axis-aligned walls and horizontal paving need one sample; blend
        // the projections only on angled/curved surfaces.
        vec2 ux=p.zy/metricTileSize,uy=p.xz/metricTileSize,uz=p.xy/metricTileSize;
        vec2 metricGradDXX=dFdx(ux),metricGradDXY=dFdy(ux),metricGradDYX=dFdx(uy),metricGradDYY=dFdy(uy),metricGradDZX=dFdx(uz),metricGradDZY=dFdy(uz);
        vec4 surfaceColor;
        if(weights.x>.995) surfaceColor=textureGrad(map,ux,metricGradDXX,metricGradDXY);
        else if(weights.y>.995) surfaceColor=textureGrad(map,uy,metricGradDYX,metricGradDYY);
        else if(weights.z>.995) surfaceColor=textureGrad(map,uz,metricGradDZX,metricGradDZY);
        else {
          vec4 sx=textureGrad(map,ux,metricGradDXX,metricGradDXY);
          vec4 sy=textureGrad(map,uy,metricGradDYX,metricGradDYY);
          vec4 sz=textureGrad(map,uz,metricGradDZX,metricGradDZY);
          surfaceColor=sx*weights.x+sy*weights.y+sz*weights.z;
        }
        diffuseColor*=surfaceColor;
      #endif`);
  };
  material.needsUpdate=true;
}
