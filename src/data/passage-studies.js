// Dimensions in metres. Routes are schematic teaching centre-lines constrained
// by documented lengths and the existing map landmarks, not surveyed paths.
export function routeLength(points) {
  return points.slice(1).reduce((total, [x,z], i) => total + Math.hypot(x-points[i][0],z-points[i][1]), 0);
}

function measuredRoute(start, end, length, shape) {
  const dx=end[0]-start[0], dz=end[1]-start[1], straight=Math.hypot(dx,dz);
  if (length < straight) throw new Error('Route shorter than endpoint distance');
  const route = amplitude => Array.from({length:65},(_,i)=>{
    const t=i/64, bend=amplitude*shape(t);
    return [start[0]+dx*t+dz/straight*bend,start[1]+dz*t-dx/straight*bend];
  });
  let low=0,high=length;
  for(let i=0;i<48;i++){
    const middle=(low+high)/2;
    if(routeLength(route(middle))<length)low=middle; else high=middle;
  }
  return route((low+high)/2);
}

const arc=t=>Math.sin(Math.PI*t);
const winding=t=>Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t);
export const passages = {
  'gihon-channel': {
    kind:'covered',width:.55,height:1.5,length:400,modelLength:400,sectionLength:8,
    route:measuredRoute([63,540],[-133,823],400,arc),
    summary:'400 m water channel (schematic path); the earlier northern section ran about 190 m. Cutaway: roughly 0.55 m wide, 1.5 m high; sizes varied.',
  },
  'siloam-tunnel': {
    kind:'rock',width:.65,height:1.9,length:533,modelLength:533,sectionLength:8,
    route:measuredRoute([63,540],[-133,823],533,winding),
    summary:'533 m winding rock-cut water tunnel. Approx. 0.65 m wide × 1.9 m typical height; higher sections occur. Schematic path.',
  },
  'tyropoeon-drain': {
    kind:'drain',width:.8,height:1.5,length:1000,modelLength:600,sectionLength:8,
    route:measuredRoute([-145,230],[-133,823],600,arc),
    summary:'Approx. 1 km historical drainage system; schematic 600 m southern segment. Excavated sections about 0.6–1 m wide and 1.5 m high.',
  },
  'wall-tunnels': {
    kind:'rock',width:.9,height:7,length:500,modelLength:80,sectionLength:8,routeFrom:1996,
    route:measuredRoute([-185,195],[-205,-285],500,arc),
    summary:'Modern linked route about 500 m. Model: 80 m Hasmonean channel segment, under 1 m wide and about 7 m high (not all passages this height).',
  },
  'tzahal-tunnel': {
    kind:'road',width:8,height:4.5,length:null,modelLength:100,sectionLength:18,
    summary:'Underground vehicular tunnel, several hundred metres. Model shows a representative 100 m segment; 8 m width / 4.5 m clearance are illustrative, not verified survey dimensions.',
  },
  'arrub-aqueduct': {
    kind:'trough',width:.5,height:.8,length:39000,modelLength:60,sectionLength:8,
    summary:'Off-map aqueduct system about 39 km long. Representative 60 m channel, 0.5 m wide and 0.7–0.9 m deep. Full regional route lies outside this map.',
  },
};
