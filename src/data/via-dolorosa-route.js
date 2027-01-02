// OSM street centerlines © OpenStreetMap contributors (ODbL), existing map projection.
// Traditional devotional itinerary, not a claim about the historical route of Jesus.
const route=(name,osm,halfWidth,points,steps=0)=>({name,osm,halfWidth,points,steps});
export const viaAnchor=[-382,-165];
export const viaSpan=400;
export const viaSegments=[
 route('East street',[44830379,582488415],2.4,[[-184.8,-292.7],[-202.6,-288.6],[-220.5,-285.5],[-241,-281.3],[-268.1,-275.4],[-296.1,-270.3],[-318.6,-266.1],[-338.2,-263.5],[-345.1,-260.8],[-365.2,-252.9]]),
 route('Al-Wad',[362057747],2.1,[[-365.2,-252.9],[-355.9,-239.8],[-345.9,-225.8],[-332.9,-208.1],[-327.2,-203.4]]),
 route('V–VI lower steps',[26506003],1.7,[[-327.2,-203.4],[-386,-189.3]],100),
 route('VI steps',[616344390],1.7,[[-386,-189.3],[-434.9,-179.4],[-439,-178.5]],27),
 route('VII steps',[616344389],1.7,[[-439,-178.5],[-473.2,-171.2]],25),
 route('VIII spur',[26491285],1.5,[[-473.2,-171.2],[-491.4,-166.2]]),
 route('Khan al-Zeit',[362057744],1.8,[[-473.2,-171.2],[-472.2,-142.8],[-470.6,-114.8],[-470.7,-95.6],[-470.4,-92.9]]),
 route('IX staircase',[26612857],1.25,[[-470.4,-92.9],[-472.2,-92.8],[-471.8,-87.7]],28),
 route('IX winding lane',[744696588],1.3,[[-471.8,-87.7],[-508.2,-86],[-510.5,-98.7],[-525.8,-98.4]]),
 route('Lower Khan al-Zeit',[362070010],1.7,[[-470.4,-92.9],[-469.7,-75.7],[-469.6,-71.4],[-469.4,-50]]),
 route('Suq al-Dabbagha and Saint Helena',[256298883,612045234],1.7,[[-469.4,-50],[-472.6,-51.1],[-478.9,-50.1],[-478.7,-32.9],[-490.3,-33.1],[-526.6,-32.2],[-532.7,-34.2],[-565.9,-35.4],[-579.3,-34.3]]),
];
const walkOrder=[0,1,2,3,4,5,-6,6,7,8,-9,-8,9,10];
// Negative entries reverse the preceding numbered segment (1-indexed).
export const viaWalk=walkOrder.flatMap((i,j)=>{
 const pts=i<0?[...viaSegments[-i-1].points].reverse():viaSegments[i].points;
 return j?pts.slice(1):pts;
}).concat([[-579.5,-36.4],[-582.3,-62.5]]);
export const viaStations=[
 ['I',2619678588,[-185.6,-288.6]],['II',2619678592,[-201.4,-298.6]],
 ['III',2619678596,[-352.9,-243.3]],['IV',4191110381,[-351.4,-240.9]],
 ['V',2619678604,[-327.9,-199.2]],['VI',2619678608,[-410.6,-181.4]],
 ['VII',5793822816,[-477.4,-175.3]],['VIII',2619678612,[-491.4,-166.2]],
 ['IX',2619678600,[-522.5,-98.9]],
];
