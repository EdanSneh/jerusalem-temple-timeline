// OSM church way 29268902 and tower viewpoint node 9840842282, © OSM contributors ODbL.
// Registered in viewer metres. The plan is mapped; internal dimensions approximate.
export const redeemerOutline=[[-525.5,-25.9],[-499.7,-26.1],[-499.7,-31.2],[-491.7,-31.1],[-491.4,-23.5],[-487.3,-23.5],[-485.2,-22.1],[-484.2,-19.7],[-484.2,-17.2],[-485,-15.1],[-486.4,-14.2],[-491,-14.1],[-491,-7.1],[-499.6,-7],[-499.7,-12.7],[-518,-12.9],[-525.4,-12.5],[-525.3,-18.1]];
export const redeemer={
 anchor:[-521.85,-15.8],
 baseY:29.9,
 churchFloor:30.84,
 lookoutRise:40,
 towerWidth:6.6,
 entrance:[-523.9,-22.5],
};
export const redeemerLookoutY=redeemer.churchFloor+redeemer.lookoutRise;
const eye=1.7;
export const redeemerViews={
 redeemerEntrance:{title:'Redeemer church entrance · return',position:[redeemer.entrance[0],redeemer.churchFloor+eye,redeemer.entrance[1]],focus:[-515,redeemer.churchFloor+eye,-22.5],fov:68,minDistance:1.8},
 redeemerTower:{title:'Redeemer tower · fast climb',position:[redeemer.anchor[0],redeemerLookoutY+eye,redeemer.anchor[1]],focus:[-511.85,redeemerLookoutY+eye-.83,-16.17],fov:64,minDistance:1.8},
};
